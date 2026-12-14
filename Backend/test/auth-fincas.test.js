const path = require('path');
require('dotenv').config({ path: path.resolve(__dirname, '../.env') });

const { describe, it, before, after } = require('node:test');
const assert = require('node:assert/strict');
const mongoose = require('mongoose');
const app = require('../src/app');
const connectDB = require('../src/config/db');
const Usuario = require('../src/modules/usuarios/usuario.model');
const Finca = require('../src/modules/fincas/finca.model');
const UsuarioFinca = require('../src/modules/fincas/usuarioFinca.model');

let server;
let baseUrl;
let tokenCarlos;
let tokenSuperAdmin;
let fincaMiradorId;
let fincaEsperanzaId;

describe('AgroSmart API - Pruebas de Autenticación y Aislamiento Multi-Finca', () => {
  before(async () => {
    const conectado = await connectDB();
    assert.equal(conectado, true, 'La base de datos de prueba debe conectarse');

    // Preparar datos limpios para la suite de pruebas
    await UsuarioFinca.deleteMany({});
    await Finca.deleteMany({});
    await Usuario.deleteMany({});

    const adminSuper = await Usuario.create({
      nombre: 'Admin General Test',
      email: 'admin@agrosmart.test',
      password: 'Password123*',
      rolGlobal: 'SuperAdmin'
    });

    const carlos = await Usuario.create({
      nombre: 'Carlos Productor',
      email: 'carlos@agrosmart.test',
      password: 'Password123*',
      rolGlobal: 'Usuario'
    });

    const ana = await Usuario.create({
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

    fincaMiradorId = fincaMirador._id.toString();
    fincaEsperanzaId = fincaEsperanza._id.toString();

    await UsuarioFinca.create([
      { usuario: carlos._id, finca: fincaMirador._id, rol: 'AdminFinca' },
      { usuario: ana._id, finca: fincaEsperanza._id, rol: 'Agronomo' }
    ]);

    await new Promise((resolve) => {
      server = app.listen(0, () => {
        const { port } = server.address();
        baseUrl = `http://localhost:${port}`;
        resolve();
      });
    });
  });

  after(async () => {
    if (server) {
      await new Promise((resolve) => server.close(resolve));
    }
    await mongoose.connection.close();
  });

  it('1. GET /api/health debe responder 200 y db connected', async () => {
    const res = await fetch(`${baseUrl}/api/health`);
    const data = await res.json();
    assert.equal(res.status, 200);
    assert.equal(data.ok, true);
    assert.equal(data.db, 'connected');
  });

  it('2. POST /api/auth/login debe rechazar credenciales incorrectas con 401', async () => {
    const res = await fetch(`${baseUrl}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'carlos@agrosmart.test', password: 'ClaveIncorrecta' })
    });
    const data = await res.json();
    assert.equal(res.status, 401);
    assert.equal(data.ok, false);
  });

  it('3. POST /api/auth/login debe autenticar usuario válido y devolver JWT', async () => {
    const res = await fetch(`${baseUrl}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'carlos@agrosmart.test', password: 'Password123*' })
    });
    const data = await res.json();
    assert.equal(res.status, 200);
    assert.equal(data.ok, true);
    assert.ok(data.token);
    tokenCarlos = data.token;
  });

  it('4. GET /api/fincas debe bloquear acceso sin sesión con 401', async () => {
    const res = await fetch(`${baseUrl}/api/fincas`);
    const data = await res.json();
    assert.equal(res.status, 401);
    assert.equal(data.ok, false);
  });

  it('5. GET /api/fincas/:fincaId debe permitir consultar la finca asignada (200)', async () => {
    const res = await fetch(`${baseUrl}/api/fincas/${fincaMiradorId}`, {
      headers: { Authorization: `Bearer ${tokenCarlos}` }
    });
    const data = await res.json();
    assert.equal(res.status, 200);
    assert.equal(data.ok, true);
    assert.equal(data.finca.nombre, 'Finca El Mirador');
  });

  it('6. GET /api/fincas/:fincaId debe rechazar con 403 una finca no asignada', async () => {
    const res = await fetch(`${baseUrl}/api/fincas/${fincaEsperanzaId}`, {
      headers: { Authorization: `Bearer ${tokenCarlos}` }
    });
    const data = await res.json();
    assert.equal(res.status, 403);
    assert.equal(data.ok, false);
  });

  it('7. POST /api/auth/register permite creación controlada por SuperAdmin (201)', async () => {
    const loginAdmin = await fetch(`${baseUrl}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'admin@agrosmart.test', password: 'Password123*' })
    });
    const adminData = await loginAdmin.json();
    tokenSuperAdmin = adminData.token;

    const res = await fetch(`${baseUrl}/api/auth/register`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${tokenSuperAdmin}`
      },
      body: JSON.stringify({
        nombre: 'Operario Prueba',
        email: 'operario@agrosmart.test',
        password: 'Password123*'
      })
    });
    const data = await res.json();
    assert.equal(res.status, 201);
    assert.equal(data.ok, true);
  });
});