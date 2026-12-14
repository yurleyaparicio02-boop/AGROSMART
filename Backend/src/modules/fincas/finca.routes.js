const express = require('express');
const { body } = require('express-validator');
const {
  crearFinca,
  listarMisFincas,
  obtenerFincaPorId,
  asignarUsuarioAFinca
} = require('./finca.controller');
const { verificarToken, soloSuperAdmin } = require('../../middleware/auth.middleware');
const { verificarAccesoFinca } = require('../../middleware/finca.middleware');
const { checkPermission } = require('../../routes');

const router = express.Router();

// Todas las rutas de fincas requieren sesión activa (JWT válido)
router.use(verificarToken);

router.post(
  '/',
  soloSuperAdmin,
  [
    body('nombre').trim().notEmpty().withMessage('El nombre de la finca es obligatorio'),
    body('ubicacion').trim().notEmpty().withMessage('La ubicación es obligatoria'),
    body('areaHectareas').isFloat({ gt: 0 }).withMessage('El área debe ser mayor a 0')
  ],
  crearFinca
);

router.get('/', listarMisFincas);

// Consulta de detalle de una finca: valida que el usuario pertenezca a esa finca
router.get('/:fincaId', verificarAccesoFinca(), checkPermission('fincas', 'R'), obtenerFincaPorId);

// Asignación de usuarios a finca: solo SuperAdmin o AdminFinca de esa finca
router.post(
  '/:fincaId/asignaciones',
  verificarAccesoFinca(),
  checkPermission('usuarios-fincas', 'C', 'U'),
  [
    body('emailUsuario').isEmail().withMessage('Debe indicar un correo válido de usuario'),
    body('rol')
      .isIn(['AdminFinca', 'Agronomo', 'Operario', 'Consulta'])
      .withMessage('Rol no válido (AdminFinca, Agronomo, Operario, Consulta)')
  ],
  asignarUsuarioAFinca
);

module.exports = router;