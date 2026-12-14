const { validationResult } = require('express-validator');
const Finca = require('./finca.model');
const UsuarioFinca = require('./usuarioFinca.model');
const Usuario = require('../usuarios/usuario.model');
const { hasPermission, forbiddenAction } = require('../../routes');

// POST /api/fincas (RF-108 - Crear finca de prueba; asigna automáticamente al creador como AdminFinca)
const crearFinca = async (req, res, next) => {
  try {
    const errores = validationResult(req);
    if (!errores.isEmpty()) {
      return res.status(400).json({ ok: false, errores: errores.array() });
    }

    const { nombre, ubicacion, areaHectareas } = req.body;

    const finca = await Finca.create({
      nombre,
      ubicacion,
      areaHectareas,
      creadoPor: req.usuario._id
    });

    // Vincular al creador como AdminFinca automáticamente
    await UsuarioFinca.create({
      usuario: req.usuario._id,
      finca: finca._id,
      rol: 'AdminFinca'
    });

    return res.status(201).json({
      ok: true,
      message: 'Finca creada y asignada como AdminFinca exitosamente',
      finca
    });
  } catch (error) {
    next(error);
  }
};

// GET /api/fincas (Lista únicamente las fincas a las que pertenece el usuario autenticado)
const listarMisFincas = async (req, res, next) => {
  try {
    if (req.usuario.rolGlobal === 'SuperAdmin') {
      const todas = await Finca.find({ activa: true });
      return res.status(200).json({
        ok: true,
        total: todas.length,
        fincas: todas
      });
    }

    const asignaciones = await UsuarioFinca.find({
      usuario: req.usuario._id,
      activo: true
    }).populate('finca');

    const fincas = asignaciones
      .filter((a) => a.finca && a.finca.activa)
      .map((a) => ({
        ...a.finca.toObject(),
        miRol: a.rol
      }));

    return res.status(200).json({
      ok: true,
      total: fincas.length,
      fincas
    });
  } catch (error) {
    next(error);
  }
};

// GET /api/fincas/:fincaId (Protegida por verificarAccesoFinca: demuestra aislamiento multi-finca)
const obtenerFincaPorId = async (req, res, next) => {
  try {
    const finca = await Finca.findById(req.params.fincaId).populate('creadoPor', 'nombre email');
    if (!finca || !finca.activa) {
      return res.status(404).json({
        ok: false,
        message: 'Finca no encontrada'
      });
    }

    const equipo = await UsuarioFinca.find({ finca: finca._id, activo: true })
      .populate('usuario', 'nombre email');

    return res.status(200).json({
      ok: true,
      miRolEnFinca: req.rolEnFinca,
      finca,
      usuariosAsignados: equipo.map((item) => ({
        usuario: item.usuario,
        rol: item.rol
      }))
    });
  } catch (error) {
    next(error);
  }
};

// POST /api/fincas/:fincaId/asignaciones (RF-109 - Solo SuperAdmin o AdminFinca de esa finca)
const asignarUsuarioAFinca = async (req, res, next) => {
  try {
    const errores = validationResult(req);
    if (!errores.isEmpty()) {
      return res.status(400).json({ ok: false, errores: errores.array() });
    }

    const { fincaId } = req.params;
    const { emailUsuario, rol } = req.body;

    const finca = await Finca.findById(fincaId);
    if (!finca || !finca.activa) {
      return res.status(404).json({ ok: false, message: 'Finca no encontrada' });
    }

    const usuarioDestino = await Usuario.findOne({ email: emailUsuario.toLowerCase().trim() });
    if (!usuarioDestino || !usuarioDestino.activo) {
      return res.status(404).json({
        ok: false,
        message: 'No se encontró un usuario activo con ese correo'
      });
    }

    const asignacionExistente = await UsuarioFinca.findOne({
      usuario: usuarioDestino._id,
      finca: fincaId
    });

    if (asignacionExistente) {
      if (!hasPermission(req.farmContext.role, 'usuarios-fincas', 'U')) return forbiddenAction(res);
      asignacionExistente.rol = rol;
      asignacionExistente.activo = true;
      await asignacionExistente.save();

      return res.status(200).json({
        ok: true,
        message: 'Rol de usuario actualizado en la finca',
        asignacion: {
          usuario: { id: usuarioDestino._id, nombre: usuarioDestino.nombre, email: usuarioDestino.email },
          finca: { id: finca._id, nombre: finca.nombre },
          rol: asignacionExistente.rol
        }
      });
    }

    if (!hasPermission(req.farmContext.role, 'usuarios-fincas', 'C')) return forbiddenAction(res);
    const nuevaAsignacion = await UsuarioFinca.create({
      usuario: usuarioDestino._id,
      finca: fincaId,
      rol
    });

    return res.status(201).json({
      ok: true,
      message: 'Usuario asignado a la finca exitosamente',
      asignacion: {
        id: nuevaAsignacion._id,
        usuario: { id: usuarioDestino._id, nombre: usuarioDestino.nombre, email: usuarioDestino.email },
        finca: { id: finca._id, nombre: finca.nombre },
        rol: nuevaAsignacion.rol
      }
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  crearFinca,
  listarMisFincas,
  obtenerFincaPorId,
  asignarUsuarioAFinca
};