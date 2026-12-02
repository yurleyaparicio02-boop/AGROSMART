const jwt = require('jsonwebtoken');
const { validationResult } = require('express-validator');
require('../fincas/finca.model');
const Usuario = require('../usuarios/usuario.model');
const UsuarioFinca = require('../fincas/usuarioFinca.model');

const generarToken = (usuario) => {
  return jwt.sign(
    {
      id: usuario._id,
      email: usuario.email,
      rolGlobal: usuario.rolGlobal
    },
    process.env.JWT_SECRET,
    { expiresIn: '8h' }
  );
};

// POST /api/auth/login (RF-002)
const login = async (req, res, next) => {
  try {
    const errores = validationResult(req);
    if (!errores.isEmpty()) {
      return res.status(400).json({ ok: false, errores: errores.array() });
    }

    const { email, password } = req.body;

    // Se incluye +password explícitamente porque en el modelo tiene select: false
    const usuario = await Usuario.findOne({ email: email.toLowerCase().trim() }).select('+password');

    if (!usuario || !usuario.activo) {
      return res.status(401).json({
        ok: false,
        message: 'Credenciales inválidas'
      });
    }

    const passwordValida = await usuario.compararPassword(password);
    if (!passwordValida) {
      return res.status(401).json({
        ok: false,
        message: 'Credenciales inválidas'
      });
    }

    const asignaciones = await UsuarioFinca.find({ usuario: usuario._id, activo: true })
      .populate('finca', 'nombre ubicacion areaHectareas');

    const token = generarToken(usuario);

    return res.status(200).json({
      ok: true,
      message: 'Inicio de sesión exitoso',
      token,
      usuario: {
        id: usuario._id,
        nombre: usuario.nombre,
        email: usuario.email,
        rolGlobal: usuario.rolGlobal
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

module.exports = { login, registrarUsuario, perfil };