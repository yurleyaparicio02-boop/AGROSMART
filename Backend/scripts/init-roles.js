const mongoose = require('mongoose');
const connectDB = require('../src/config/db');
const { Rol } = require('../src/models');

const readFarms = { modulo: 'fincas', accion: 'R' };
const manageAssignments = ['C', 'U'].map(accion => ({ modulo: 'usuarios-fincas', accion }));
const roles = [
  { nombre: 'SuperAdmin', permisos: [readFarms, ...manageAssignments] },
  { nombre: 'AdminFinca', permisos: [readFarms, ...manageAssignments] },
  ...['Agronomo', 'Operario', 'Consulta'].map(nombre => ({ nombre, permisos: [readFarms] }))
];

async function initRoles() {
  for (const role of roles) {
    const result = await Rol.updateOne(
      { nombre: role.nombre },
      { $setOnInsert: { ...role, activo: true } },
      { upsert: true }
    );
    console.log(`${role.nombre}: ${result.upsertedCount ? 'creado' : 'ya existente, sin cambios'}`);
  }
}

async function main() {
  require('dotenv').config({ path: require('path').resolve(__dirname, '../.env') });
  if (!await connectDB()) {
    process.exitCode = 1;
    return;
  }
  try {
    await initRoles();
  } finally {
    await mongoose.disconnect();
  }
}

if (require.main === module) {
  main().catch(error => {
    console.error('Error inicializando roles:', error);
    process.exitCode = 1;
  });
}

module.exports = { initRoles };
