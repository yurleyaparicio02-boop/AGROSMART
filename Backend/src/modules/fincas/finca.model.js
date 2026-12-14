const mongoose = require('mongoose');

const fincaSchema = new mongoose.Schema(
  {
    nombre: {
      type: String,
      required: [true, 'El nombre de la finca es obligatorio'],
      trim: true
    },
    ubicacion: {
      type: String,
      required: [true, 'La ubicación de la finca es obligatoria'],
      trim: true
    },
    areaHectareas: {
      type: Number,
      required: [true, 'El área en hectáreas es obligatoria'],
      min: [0.1, 'El área debe ser mayor a 0']
    },
    creadoPor: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Usuario',
      required: true
    },
    activa: {
      type: Boolean,
      default: true
    }
  },
  { timestamps: true }
);

module.exports = mongoose.model('Finca', fincaSchema);