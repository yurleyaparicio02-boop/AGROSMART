const express = require('express');
const { body } = require('express-validator');
const { registrarUsuario, perfil } = require('./auth.controller');
const { verificarToken, soloSuperAdmin } = require('../../middleware/auth.middleware');

const router = express.Router();

// Creación controlada de usuarios: solo un SuperAdmin autenticado puede crear cuentas
router.post(
  '/register',
  verificarToken,
  soloSuperAdmin,
  [
    body('nombre').trim().notEmpty().withMessage('El nombre es obligatorio'),
    body('email')
      .isString().bail()
      .trim()
      .custom(value => value.length <= 50).withMessage('El correo admite un máximo de 50 caracteres')
      .bail()
      .isEmail().withMessage('Debe proporcionar un correo válido'),
    body('password')
      .isString().bail()
      .isLength({ min: 6 })
      .withMessage('La contraseña debe tener mínimo 6 caracteres')
      .bail()
      .custom(value => Buffer.byteLength(value, 'utf8') <= 72)
      .withMessage('La contraseña admite un máximo de 72 bytes UTF-8')
  ],
  registrarUsuario
);

router.get('/me', verificarToken, perfil);

module.exports = router;