const mongoose = require('mongoose');

const rolSchema = new mongoose.Schema({
  nombre: { type: String, required: true, unique: true },
  activo: { type: Boolean, default: true },
  permisos: [{
    _id: false,
    modulo: { type: String, required: true },
    accion: { type: String, required: true, enum: ['C', 'R', 'U', 'D', 'E'] }
  }]
}, { collection: 'roles' });

const sesionSchema = new mongoose.Schema({
  usuarioId: { type: mongoose.Schema.Types.ObjectId, ref: 'Usuario', required: true },
  refreshHash: { type: String, required: true, unique: true, select: false },
  expiraEn: { type: Date, required: true },
  fincaId: { type: mongoose.Schema.Types.ObjectId, ref: 'Finca' },
  rolId: { type: mongoose.Schema.Types.ObjectId, ref: 'Rol' }
}, { collection: 'sesiones' });

sesionSchema.index({ expiraEn: 1 }, { expireAfterSeconds: 0 });

module.exports = {
  Rol: mongoose.model('Rol', rolSchema),
  Sesion: mongoose.model('Sesion', sesionSchema)
};
