const path = require('path');
require('dotenv').config({ path: path.resolve(__dirname, '../.env') });
const mongoose = require('mongoose');
const connectDB = require('../src/config/db');
const Usuario = require('../src/modules/usuarios/usuario.model');
const Finca = require('../src/modules/fincas/finca.model');
const UsuarioFinca = require('../src/modules/fincas/usuarioFinca.model');

const runSeed = async () => {
  const conectado = await connectDB();
  if (!conectado) {
    console.error(' No se pudo ejecutar el seed porque MongoDB no está conectado.');
    process.exit(1);
  }

  try {
    console.log(' Iniciando carga controlada de datos de prueba (AgroSmart)...');

    await UsuarioFinca.deleteMany({});
    await Finca.deleteMany({});
    await Usuario.deleteMany({});

    const adminSuper = await Usuario.create({
      nombre: 'Admin General AgroSmart',
      email: 'admin@agrosmart.test',
      password: 'Password123*',
      rolGlobal: 'SuperAdmin'
    });

    const usuarioCarlos = await Usuario.create({
      nombre: 'Carlos Productor',
      email: 'carlos@agrosmart.test',
      password: 'Password123*',
      rolGlobal: 'Usuario'
    });

    const usuarioAna = await Usuario.create({
      nombre: 'Ana Agronoma',
      email: 'ana@agrosmart.test',
      password: 'Password123*',
      rolGlobal: 'Usuario'
    });

    const fincaMirador = await Finca.create({
      nombre: 'Finca El Mirador',
      ubicacion: 'Curití, Santander',
      areaHectareas: 12.5,
      creadoPor: adminSuper._id
    });

    const fincaEsperanza = await Finca.create({
      nombre: 'Finca La Esperanza',
      ubicacion: 'San Gil, Santander',
      areaHectareas: 8.0,
      creadoPor: adminSuper._id
    });

    await UsuarioFinca.create([
      {
        usuario: usuarioCarlos._id,
        finca: fincaMirador._id,
        rol: 'AdminFinca'
      },
      {
        usuario: usuarioAna._id,
        finca: fincaEsperanza._id,
        rol: 'Agronomo'
      }
    ]);

    console.log(' Datos iniciales cargados con éxito:');
    console.log(`   - SuperAdmin: ${adminSuper.email} / Password123*`);
    console.log(`   - Usuario A:  ${usuarioCarlos.email} / Password123* -> ${fincaMirador.nombre} (${fincaMirador._id}) [AdminFinca]`);
    console.log(`   - Usuario B:  ${usuarioAna.email} / Password123* -> ${fincaEsperanza.nombre} (${fincaEsperanza._id}) [Agronomo]`);
  } catch (error) {
    console.error(' Error ejecutando seed:', error);
  } finally {
    await mongoose.connection.close();
    process.exit(0);
  }
};

runSeed();