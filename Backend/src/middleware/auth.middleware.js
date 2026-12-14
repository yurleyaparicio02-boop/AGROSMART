const { authenticate } = require('../routes');

const soloSuperAdmin = (req, res, next) => {
  if (!req.usuario || req.usuario.rolGlobal !== 'SuperAdmin') {
    return res.status(403).json({ ok: false, message: 'Esta acción requiere rol SuperAdmin' });
  }
  next();
};

module.exports = { verificarToken: authenticate, soloSuperAdmin };
