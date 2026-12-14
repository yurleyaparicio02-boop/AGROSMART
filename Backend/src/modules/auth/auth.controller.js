const { validationResult } = require('express-validator');
require('../fincas/finca.model');
const Usuario = require('../usuarios/usuario.model');
const UsuarioFinca = require('../fincas/usuarioFinca.model');

// POST /api/auth/register (RF-001 - Creación controlada por SuperAdmin)
const registrarUsuario = async (req, res, next) => {
  try {
    const errores = validationResult(req);
    if (!errores.isEmpty()) {
      return res.status(400).json({ ok: false, errores: errores.array() });
    }

    const { nombre, email, password, rolGlobal } = req.body;

    const existe = await Usuario.findOne({ email: email.toLowerCase().trim() });
    if (existe) {
      return res.status(409).json({
        ok: false,
        message: 'Ya existe un usuario registrado con ese correo electrónico'
      });
    }

    const nuevoUsuario = await Usuario.create({
      nombre,
      email,
      password,
      rolGlobal: rolGlobal === 'SuperAdmin' ? 'SuperAdmin' : 'Usuario'
    });

    return res.status(201).json({
      ok: true,
      message: 'Usuario creado de forma controlada',
      usuario: {
        id: nuevoUsuario._id,
        nombre: nuevoUsuario.nombre,
        email: nuevoUsuario.email,
        rolGlobal: nuevoUsuario.rolGlobal
      }
    });
  } catch (error) {
    next(error);
  }
};

// GET /api/auth/me
const perfil = async (req, res, next) => {
  try {
    const asignaciones = await UsuarioFinca.find({ usuario: req.usuario._id, activo: true })
      .populate('finca', 'nombre ubicacion areaHectareas');

    return res.status(200).json({
      ok: true,
      usuario: {
        id: req.usuario._id,
        nombre: req.usuario.nombre,
        email: req.usuario.email,
        rolGlobal: req.usuario.rolGlobal
      },
      fincasAsignadas: asignaciones.map((a) => ({
        finca: a.finca,
        rol: a.rol
      }))
    });
  } catch (error) {
    next(error);
  }
};

module.exports = { registrarUsuario, perfil };