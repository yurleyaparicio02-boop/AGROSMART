const mongoose = require('mongoose');

const usuarioSchema = new mongoose.Schema({
  nombre: { type: String, required: true },
  email: { type: String, required: true, unique: true, lowercase: true, trim: true, maxlength: 50 },
  password: { type: String, required: true, select: false },
  activo: { type: Boolean, default: true }
}, { collection: 'usuarios' });

const fincaSchema = new mongoose.Schema({
  nombre: { type: String, required: true },
  ubicacion: String,
  activo: { type: Boolean, default: true }
}, { collection: 'fincas' });

const asignacionSchema = new mongoose.Schema({
  usuarioId: { type: mongoose.Schema.Types.ObjectId, ref: 'Usuario', required: true },
  fincaId: { type: mongoose.Schema.Types.ObjectId, ref: 'Finca', required: true },
  rolId: { type: mongoose.Schema.Types.ObjectId, required: true },
  activo: { type: Boolean, default: true }
}, { collection: 'usuariosfincas' });

asignacionSchema.index({ usuarioId: 1, fincaId: 1 }, { unique: true });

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
  Usuario: mongoose.model('Usuario', usuarioSchema),
  Finca: mongoose.model('Finca', fincaSchema),
  Asignacion: mongoose.model('UsuarioFinca', asignacionSchema),
  Rol: mongoose.model('Rol', rolSchema),
  Sesion: mongoose.model('Sesion', sesionSchema)
};
