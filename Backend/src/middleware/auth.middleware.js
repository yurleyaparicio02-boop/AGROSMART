const jwt = require('jsonwebtoken');
const Usuario = require('../modules/usuarios/usuario.model');

const verificarToken = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return res.status(401).json({
        ok: false,
        message: 'Acceso denegado: token de sesión no proporcionado'
      });
    }

    const token = authHeader.split(' ')[1];
    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    const usuario = await Usuario.findById(decoded.id);
    if (!usuario || !usuario.activo) {
      return res.status(401).json({
        ok: false,
        message: 'Token inválido o usuario inactivo'
      });
    }

    req.usuario = usuario;
    next();
  } catch (error) {
    return res.status(401).json({
      ok: false,
      message: 'Token inválido o expirado'
    });
  }
};

const soloSuperAdmin = (req, res, next) => {
  if (!req.usuario || req.usuario.rolGlobal !== 'SuperAdmin') {
    return res.status(403).json({
      ok: false,
      message: 'Acceso denegado: esta acción requiere rol SuperAdmin'
    });
  }
  next();
};

module.exports = { verificarToken, soloSuperAdmin };