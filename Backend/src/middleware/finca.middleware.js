const mongoose = require('mongoose');
const UsuarioFinca = require('../modules/fincas/usuarioFinca.model');

const verificarAccesoFinca = (rolesPermitidos = []) => {
  return async (req, res, next) => {
    try {
      const { fincaId } = req.params;

      if (!mongoose.Types.ObjectId.isValid(fincaId)) {
        return res.status(400).json({
          ok: false,
          message: 'El identificador de la finca no es válido'
        });
      }

      // SuperAdmin global tiene acceso de supervisión a cualquier finca
      if (req.usuario.rolGlobal === 'SuperAdmin') {
        req.rolEnFinca = 'SuperAdmin';
        return next();
      }

      const asignacion = await UsuarioFinca.findOne({
        usuario: req.usuario._id,
        finca: fincaId,
        activo: true
      });

      if (!asignacion) {
        return res.status(403).json({
          ok: false,
          message: 'Acceso denegado: no perteneces a esta finca'
        });
      }

      if (rolesPermitidos.length > 0 && !rolesPermitidos.includes(asignacion.rol)) {
        return res.status(403).json({
          ok: false,
          message: `Acceso denegado: se requiere rol [${rolesPermitidos.join(', ')}] en esta finca`
        });
      }

      req.rolEnFinca = asignacion.rol;
      next();
    } catch (error) {
      next(error);
    }
  };
};

module.exports = { verificarAccesoFinca };