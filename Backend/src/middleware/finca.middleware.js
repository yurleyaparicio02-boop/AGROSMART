const mongoose = require('mongoose');
const { findContext } = require('../routes');

const verificarAccesoFinca = () => async (req, res, next) => {
  const { fincaId } = req.params;
  if (!/^[a-f\d]{24}$/i.test(fincaId)) {
    return res.status(400).json({ ok: false, message: 'El identificador de la finca no es válido' });
  }
  const { fincaId: selected, rolId } = req.auth;
  if (typeof selected !== 'string' || typeof rolId !== 'string' ||
      !mongoose.isValidObjectId(selected) || !mongoose.isValidObjectId(rolId) ||
      selected.toLowerCase() !== fincaId.toLowerCase() ||
      String(req.session.fincaId) !== selected || String(req.session.rolId) !== rolId) {
    return res.status(403).json({ ok: false, message: 'Seleccione una finca autorizada' });
  }
  const context = await findContext(req.auth.sub, selected, rolId);
  if (!context) return res.status(403).json({ ok: false, message: 'No tiene acceso a esta finca' });
  req.farmContext = context;
  req.rolEnFinca = context.role.nombre;
  next();
};

module.exports = { verificarAccesoFinca };
