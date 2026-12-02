const mongoose = require('mongoose');

const usuarioFincaSchema = new mongoose.Schema(
  {
    usuario: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Usuario',
      required: true
    },
    finca: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Finca',
      required: true
    },
    rol: {
      type: String,
      enum: ['AdminFinca', 'Agronomo', 'Operario', 'Consulta'],
      required: [true, 'El rol dentro de la finca es obligatorio']
    },
    activo: {
      type: Boolean,
      default: true
    }
  },
  { timestamps: true }
);

usuarioFincaSchema.index({ usuario: 1, finca: 1 }, { unique: true });

module.exports = mongoose.model('UsuarioFinca', usuarioFincaSchema);