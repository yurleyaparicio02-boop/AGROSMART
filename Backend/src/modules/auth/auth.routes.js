const express = require('express');
const { body } = require('express-validator');
const { login, registrarUsuario, perfil } = require('./auth.controller');
const { verificarToken, soloSuperAdmin } = require('../../middleware/auth.middleware');

const router = express.Router();

router.post(
  '/login',
  [
    body('email').isEmail().withMessage('Debe proporcionar un correo válido'),
    body('password').notEmpty().withMessage('La contraseña es requerida')
  ],
  login
);

// Creación controlada de usuarios: solo un SuperAdmin autenticado puede crear cuentas
router.post(
  '/register',
  verificarToken,
  soloSuperAdmin,
  [
    body('nombre').trim().notEmpty().withMessage('El nombre es obligatorio'),
    body('email').isEmail().withMessage('Debe proporcionar un correo válido'),
    body('password')
      .isLength({ min: 6 })
      .withMessage('La contraseña debe tener mínimo 6 caracteres')
  ],
  registrarUsuario
);

router.get('/me', verificarToken, perfil);

module.exports = router;