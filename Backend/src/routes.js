const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { createHash, randomBytes } = require('node:crypto');
const { rateLimit } = require('express-rate-limit');
const { Usuario, Finca, Asignacion, Rol, Sesion } = require('./models');

const router = express.Router();
const dummyHash = bcrypt.hashSync('agrosmart-dummy-password', 10);
const objectIdPattern = /^[a-f\d]{24}$/i;
const refreshPattern = /^[a-f\d]{64}$/;
const sessionDurationMs = 7 * 24 * 60 * 60 * 1000;
const cookieName = 'agrosmart_refresh';
const cookieOptions = {
  httpOnly: true,
  secure: !['development', 'test'].includes(process.env.NODE_ENV),
  sameSite: 'strict',
  path: '/api/auth'
};
const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  standardHeaders: true,
  legacyHeaders: false,
  message: { ok: false, message: 'Demasiados intentos; inténtelo más tarde' }
});

function secret() {
  if (!process.env.JWT_SECRET) throw new Error('JWT_SECRET no está configurado');
  return process.env.JWT_SECRET;
}

function signToken(userId, sessionId, context = {}) {
  return jwt.sign({ sid: String(sessionId), ...context }, secret(), {
    algorithm: 'HS256',
    subject: String(userId),
    expiresIn: '15m'
  });
}

function failure(res, status, message) {
  return res.status(status).json({ ok: false, message });
}

function hashRefresh(token) {
  return createHash('sha256').update(token).digest('hex');
}

function newRefresh() {
  return randomBytes(32).toString('hex');
}

function setRefreshCookie(res, token, expiresAt) {
  res.cookie(cookieName, token, { ...cookieOptions, expires: expiresAt });
}

function checkCookieRequest(req, res, next) {
  if (req.get('X-AgroSmart-Request') !== '1') {
    return failure(res, 403, 'Solicitud no autorizada');
  }
  next();
}

async function authenticate(req, res, next) {
  const header = req.get('authorization') || '';
  const match = /^Bearer ([^\s]+)$/i.exec(header);
  if (!match) return failure(res, 401, 'Sesión inválida o expirada');

  const jwtSecret = secret();
  let payload;
  try {
    payload = jwt.verify(match[1], jwtSecret, { algorithms: ['HS256'] });
  } catch (error) {
    if (error instanceof jwt.JsonWebTokenError) {
      return failure(res, 401, 'Sesión inválida o expirada');
    }
    throw error;
  }
  if (!payload || typeof payload !== 'object' ||
      typeof payload.sub !== 'string' || !objectIdPattern.test(payload.sub) ||
      typeof payload.sid !== 'string' || !objectIdPattern.test(payload.sid)) {
    return failure(res, 401, 'Sesión inválida o expirada');
  }
  const [user, session] = await Promise.all([
    Usuario.findOne({ _id: payload.sub, activo: true }),
    Sesion.findOne({ _id: payload.sid, usuarioId: payload.sub, expiraEn: { $gt: new Date() } })
  ]);
  if (!user || !session) return failure(res, 401, 'Sesión inválida o expirada');
  req.auth = payload;
  req.session = session;
  next();
}

async function findContext(userId, fincaId, rolId) {
  if (!fincaId || !rolId) return null;
  const [assignment, farm, role] = await Promise.all([
    Asignacion.findOne({ usuarioId: userId, fincaId, rolId, activo: true }),
    Finca.findOne({ _id: fincaId, activo: true }),
    Rol.findOne({ _id: rolId, activo: true })
  ]);
  return assignment && farm && role ? { farm, role } : null;
}

function checkPermission(modulo, accion) {
  return (req, res, next) => {
    if (!req.farmContext.role.permisos.some(permission =>
      permission.modulo === modulo && permission.accion === accion)) {
      return res.status(403).json({
        ok: false,
        error: {
          code: 'FORBIDDEN_ACTION',
          message: 'No tiene permisos suficientes para realizar esta acción en este módulo.'
        }
      });
    }
    next();
  };
}

router.use('/auth', (req, res, next) => {
  res.set('Cache-Control', 'no-store');
  next();
});

router.post('/auth/login', loginLimiter, async (req, res) => {
  const { email, password } = req.body || {};
  if (typeof email !== 'string' || email.trim().length === 0 || email.trim().length > 50 ||
      typeof password !== 'string' || password.length === 0 || Buffer.byteLength(password, 'utf8') > 72) {
    return failure(res, 400, 'Correo o contraseña inválidos');
  }

  const user = await Usuario.findOne({ email: email.trim().toLowerCase(), activo: true }).select('+password');
  const valid = await bcrypt.compare(password, user ? user.password : dummyHash);
  if (!user || !valid) return failure(res, 401, 'Credenciales incorrectas');

  secret();
  const assignments = await Asignacion.find({ usuarioId: user._id, activo: true });
  const roles = await Rol.find({ _id: { $in: assignments.map(item => item.rolId) }, activo: true });
  const roleIds = new Set(roles.map(role => String(role._id)));
  const farms = await Finca.find({
    _id: { $in: assignments.filter(item => roleIds.has(String(item.rolId))).map(item => item.fincaId) },
    activo: true
  });
  const refresh = newRefresh();
  const session = await Sesion.create({
    usuarioId: user._id,
    refreshHash: hashRefresh(refresh),
    expiraEn: new Date(Date.now() + sessionDurationMs)
  });
  setRefreshCookie(res, refresh, session.expiraEn);
  return res.json({
    ok: true,
    accessToken: signToken(user._id, session._id),
    fincas: farms.map(farm => ({ id: farm.id, nombre: farm.nombre }))
  });
});

router.post('/auth/refresh', checkCookieRequest, async (req, res) => {
  const refresh = req.cookies[cookieName];
  if (typeof refresh !== 'string' || !refreshPattern.test(refresh)) {
    return failure(res, 401, 'Sesión inválida o expirada');
  }
  secret();
  const now = new Date();
  const session = await Sesion.findOne({ refreshHash: hashRefresh(refresh), expiraEn: { $gt: now } });
  if (!session) return failure(res, 401, 'Sesión inválida o expirada');
  const user = await Usuario.findOne({ _id: session.usuarioId, activo: true });
  if (!user) {
    await Sesion.deleteOne({ _id: session._id });
    res.clearCookie(cookieName, cookieOptions);
    return failure(res, 401, 'Sesión inválida o expirada');
  }
  const context = await findContext(user._id, session.fincaId, session.rolId);
  const nextRefresh = newRefresh();
  const update = { $set: { refreshHash: hashRefresh(nextRefresh) } };
  if (!context) update.$unset = { fincaId: 1, rolId: 1 };
  const rotated = await Sesion.findOneAndUpdate({
    _id: session._id,
    refreshHash: hashRefresh(refresh),
    expiraEn: { $gt: new Date() },
    fincaId: session.fincaId || null,
    rolId: session.rolId || null
  }, update, { returnDocument: 'after' });
  if (!rotated) return failure(res, 401, 'Sesión inválida o expirada');
  setRefreshCookie(res, nextRefresh, rotated.expiraEn);
  return res.json({
    ok: true,
    accessToken: signToken(user._id, rotated._id, context ?
      { fincaId: String(rotated.fincaId), rolId: String(rotated.rolId) } : {}),
    fincaId: context ? String(rotated.fincaId) : null
  });
});

router.post('/auth/logout', checkCookieRequest, async (req, res) => {
  const refresh = req.cookies[cookieName];
  if (typeof refresh === 'string' && refreshPattern.test(refresh)) {
    await Sesion.deleteOne({ refreshHash: hashRefresh(refresh) });
  }
  res.clearCookie(cookieName, cookieOptions);
  return res.json({ ok: true });
});

router.post('/auth/seleccionar-finca', authenticate, async (req, res) => {
  const { fincaId } = req.body || {};
  if (typeof fincaId !== 'string' || !objectIdPattern.test(fincaId)) {
    return failure(res, 400, 'Identificador de finca inválido');
  }
  const assignment = await Asignacion.findOne({ usuarioId: req.auth.sub, fincaId, activo: true });
  const context = assignment && await findContext(req.auth.sub, fincaId, assignment.rolId);
  if (!context) return failure(res, 403, 'No tiene acceso a esta finca');

  const session = await Sesion.findOneAndUpdate({
    _id: req.session._id, usuarioId: req.auth.sub, expiraEn: { $gt: new Date() }
  }, { $set: { fincaId: context.farm._id, rolId: assignment.rolId } }, { returnDocument: 'after' });
  if (!session) return failure(res, 401, 'Sesión inválida o expirada');
  return res.json({
    ok: true,
    accessToken: signToken(req.auth.sub, session._id, {
      fincaId: context.farm.id, rolId: String(assignment.rolId)
    })
  });
});

router.get('/fincas/:id', authenticate, async (req, res, next) => {
  if (!objectIdPattern.test(req.params.id)) return failure(res, 400, 'Identificador de finca inválido');
  const { fincaId, rolId } = req.auth;
  if (typeof fincaId !== 'string' || typeof rolId !== 'string' ||
      !objectIdPattern.test(fincaId) || !objectIdPattern.test(rolId) ||
      fincaId.toLowerCase() !== req.params.id.toLowerCase() ||
      String(req.session.fincaId) !== fincaId || String(req.session.rolId) !== rolId) {
    return failure(res, 403, 'No tiene acceso a esta finca');
  }
  req.farmContext = await findContext(req.auth.sub, fincaId, rolId);
  if (!req.farmContext) return failure(res, 403, 'No tiene acceso a esta finca');
  next();
}, checkPermission('fincas', 'R'), (req, res) => {
  const farm = req.farmContext.farm;
  return res.json({ ok: true, finca: { id: farm.id, nombre: farm.nombre, ubicacion: farm.ubicacion } });
});

module.exports = router;
