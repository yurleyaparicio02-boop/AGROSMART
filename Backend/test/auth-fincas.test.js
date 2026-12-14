const { before, after, test } = require('node:test');
const assert = require('node:assert/strict');
const { createHash, randomUUID } = require('node:crypto');
const mongoose = require('mongoose');
const jwt = require('jsonwebtoken');

process.env.JWT_SECRET = 'test-secret-not-used-outside-this-process';
process.env.NODE_ENV = 'test';
const app = require('../src/app');
const Usuario = require('../src/modules/usuarios/usuario.model');
const Finca = require('../src/modules/fincas/finca.model');
const Asignacion = require('../src/modules/fincas/usuarioFinca.model');
const { Rol, Sesion } = require('../src/models');
const { initRoles } = require('../scripts/init-roles');

let server;
let baseUrl;
let user;
let admin;
let farm;
let otherFarm;
let assignment;
let role;
let initialToken;
let farmToken;
let adminToken;
let refreshCookie;
let databaseCreated = false;

async function request(path, { method = 'GET', token, body, cookie, csrf = false } = {}) {
  const headers = {};
  if (token) headers.Authorization = `Bearer ${token}`;
  if (body) headers['Content-Type'] = 'application/json';
  if (cookie) headers.Cookie = cookie;
  if (csrf) headers['X-AgroSmart-Request'] = '1';
  const response = await fetch(`${baseUrl}${path}`, {
    method, headers, body: body && JSON.stringify(body)
  });
  return { status: response.status, body: await response.json(), setCookie: response.headers.get('set-cookie') };
}

before(async () => {
  const dbName = `agrosmart_test_${randomUUID().replace(/-/g, '')}`;
  await mongoose.connect(process.env.TEST_MONGODB_URI || 'mongodb://127.0.0.1:27017', {
    dbName, serverSelectionTimeoutMS: 5000
  });
  await mongoose.connection.db.createCollection('test_setup');
  databaseCreated = true;
  await Promise.all([Usuario.init(), Asignacion.init(), Rol.init(), Sesion.init()]);
  admin = await Usuario.create({
    nombre: 'Admin', email: 'admin@example.invalid', password: 'clave-de-prueba', rolGlobal: 'SuperAdmin'
  });
  user = await Usuario.create({
    nombre: 'Usuario', email: 'prueba@example.invalid', password: 'clave-de-prueba'
  });
  farm = await Finca.create({ nombre: 'Finca asignada', ubicacion: 'Prueba', areaHectareas: 1, creadoPor: admin._id });
  otherFarm = await Finca.create({ nombre: 'Otra finca', ubicacion: 'Prueba', areaHectareas: 1, creadoPor: admin._id });
  role = await Rol.create({
    nombre: 'AdminFinca',
    permisos: [{ modulo: 'fincas', accion: 'R' }, { modulo: 'usuarios-fincas', accion: 'C' }, { modulo: 'usuarios-fincas', accion: 'U' }]
  });
  await Rol.create({
    nombre: 'SuperAdmin',
    permisos: [{ modulo: 'fincas', accion: 'R' }, { modulo: 'usuarios-fincas', accion: 'C' }, { modulo: 'usuarios-fincas', accion: 'U' }]
  });
  assignment = await Asignacion.create({ usuario: user._id, finca: farm._id, rol: 'AdminFinca' });
  server = await new Promise(resolve => {
    const listener = app.listen(0, '127.0.0.1', () => resolve(listener));
  });
  baseUrl = `http://127.0.0.1:${server.address().port}/api`;
});

after(async () => {
  if (server) await new Promise((resolve, reject) => server.close(error => error ? reject(error) : resolve()));
  if (databaseCreated) await mongoose.connection.dropDatabase();
  await mongoose.disconnect();
});

test('salud e ingreso válido con asignación existente de Backend', async () => {
  assert.equal((await request('/health')).body.db, 'connected');
  const result = await request('/auth/login', {
    method: 'POST', body: { email: 'PRUEBA@example.invalid', password: 'clave-de-prueba' }
  });
  assert.equal(result.status, 200);
  assert.equal(result.body.token, result.body.accessToken);
  assert.deepEqual(result.body.fincas, [{ id: String(farm._id), nombre: farm.nombre }]);
  assert.equal(result.body.fincasAsignadas[0].rol, 'AdminFinca');
  assert.match(result.setCookie, /HttpOnly/i);
  assert.match(result.setCookie, /SameSite=Strict/i);
  refreshCookie = result.setCookie.split(';')[0];
  const session = await Sesion.findOne({ usuarioId: user._id }).select('+refreshHash');
  assert.notEqual(session.refreshHash, refreshCookie.split('=')[1]);
  initialToken = result.body.accessToken;
});

test('inicialización de roles es repetible y conserva permisos existentes', async () => {
  await initRoles();
  await initRoles();
  assert.equal(await Rol.countDocuments({ nombre: 'Agronomo' }), 1);
  const existing = await Rol.findById(role._id);
  assert.deepEqual(existing.permisos.map(item => item.accion), ['R', 'C', 'U']);
});

test('rechaza credenciales incorrectas o usuario inexistente', async () => {
  for (const email of ['prueba@example.invalid', 'ausente@example.invalid']) {
    const result = await request('/auth/login', { method: 'POST', body: { email, password: 'incorrecta' } });
    assert.equal(result.status, 401);
  }
});

test('requiere sesión vigente y finca seleccionada', async () => {
  assert.equal((await request('/fincas')).status, 401);
  assert.equal((await request(`/fincas/${farm._id}`)).status, 401);
  assert.equal((await request(`/fincas/${farm._id}`, { token: initialToken })).status, 403);
  const { sid } = jwt.decode(initialToken);
  const expired = jwt.sign({ sub: String(user._id), sid, exp: Math.floor(Date.now() / 1000) - 1 }, process.env.JWT_SECRET);
  assert.equal((await request(`/fincas/${farm._id}`, { token: expired })).status, 401);
});

test('una sesión vencida no permite usar ni renovar tokens', async () => {
  const refresh = 'a'.repeat(64);
  const session = await Sesion.create({
    usuarioId: user._id, refreshHash: createHash('sha256').update(refresh).digest('hex'),
    expiraEn: new Date(Date.now() - 1000)
  });
  const token = jwt.sign({ sub: String(user._id), sid: String(session._id) }, process.env.JWT_SECRET, { expiresIn: '15m' });
  assert.equal((await request(`/fincas/${farm._id}`, { token })).status, 401);
  assert.equal((await request('/auth/refresh', { method: 'POST', cookie: `agrosmart_refresh=${refresh}`, csrf: true })).status, 401);
});

test('selección permite consultar la finca asignada y rechaza otra', async () => {
  assert.equal((await request('/auth/seleccionar-finca', {
    method: 'POST', token: initialToken, body: { fincaId: String(otherFarm._id) }
  })).status, 403);
  const selected = await request('/auth/seleccionar-finca', {
    method: 'POST', token: initialToken, body: { fincaId: String(farm._id) }
  });
  assert.equal(selected.status, 200);
  farmToken = selected.body.accessToken;
  const result = await request(`/fincas/${farm._id}`, { token: farmToken });
  assert.equal(result.status, 200);
  assert.equal(result.body.finca.nombre, farm.nombre);
  assert.equal(result.body.miRolEnFinca, 'AdminFinca');
  assert.equal((await request(`/fincas/${otherFarm._id}`, { token: farmToken })).status, 403);
});

test('conserva listado, perfil y registro exclusivo del SuperAdmin', async () => {
  assert.equal((await request('/fincas', { token: initialToken })).body.total, 1);
  assert.equal((await request('/auth/me', { token: initialToken })).body.usuario.email, user.email);
  const body = { nombre: 'Nuevo', email: 'nuevo@example.invalid', password: 'clave-de-prueba' };
  assert.equal((await request('/auth/register', { method: 'POST', token: initialToken, body })).status, 403);
  assert.equal((await request('/fincas', {
    method: 'POST', token: initialToken, body: { nombre: 'Nueva', ubicacion: 'Local', areaHectareas: 1 }
  })).status, 403);
  const login = await request('/auth/login', {
    method: 'POST', body: { email: admin.email, password: 'clave-de-prueba' }
  });
  assert.equal(login.status, 200);
  adminToken = login.body.accessToken;
  assert.equal((await request('/auth/register', { method: 'POST', token: login.body.accessToken, body })).status, 201);
  const selected = await request('/auth/seleccionar-finca', {
    method: 'POST', token: login.body.accessToken, body: { fincaId: String(farm._id) }
  });
  assert.equal(selected.status, 200);
  assert.equal((await request(`/fincas/${farm._id}`, { token: selected.body.accessToken })).status, 200);
  assert.equal((await request(`/fincas/${farm._id}/asignaciones`, {
    method: 'POST', token: selected.body.accessToken, body: { emailUsuario: body.email, rol: 'Consulta' }
  })).status, 201);
  assert.equal((await request(`/fincas/${farm._id}/asignaciones`, {
    method: 'POST', token: selected.body.accessToken, body: { emailUsuario: body.email, rol: 'Operario' }
  })).status, 200);
  const switched = await request('/auth/seleccionar-finca', {
    method: 'POST', token: selected.body.accessToken, body: { fincaId: String(otherFarm._id) }
  });
  assert.equal(switched.status, 200);
  assert.equal((await request(`/fincas/${farm._id}`, { token: selected.body.accessToken })).status, 403);
  assert.equal((await request(`/fincas/${otherFarm._id}`, { token: switched.body.accessToken })).status, 200);
});

test('el registro aplica los límites de ingreso en correo y contraseña', async () => {
  const body = { nombre: 'Limite', email: 'limite@example.invalid', password: 'clave-de-prueba' };
  for (const invalid of [
    { ...body, email: `${'a'.repeat(39)}@example.com` },
    { ...body, email: ['limite@example.invalid'] },
    { ...body, password: 'é'.repeat(37) }
  ]) {
    assert.equal((await request('/auth/register', { method: 'POST', token: adminToken, body: invalid })).status, 400);
  }
  body.password = 'é'.repeat(36);
  assert.equal((await request('/auth/register', { method: 'POST', token: adminToken, body })).status, 201);
  assert.equal((await request('/auth/login', {
    method: 'POST', body: { email: body.email, password: body.password }
  })).status, 200);
});

test('renovación exige cabecera CSRF y rota la cookie una sola vez', async () => {
  assert.equal((await request('/auth/refresh', { method: 'POST', cookie: refreshCookie })).status, 403);
  const original = refreshCookie;
  const results = await Promise.all([
    request('/auth/refresh', { method: 'POST', cookie: original, csrf: true }),
    request('/auth/refresh', { method: 'POST', cookie: original, csrf: true })
  ]);
  assert.deepEqual(results.map(result => result.status).sort(), [200, 401]);
  const renewed = results.find(result => result.status === 200);
  assert.equal(renewed.body.fincaId, String(farm._id));
  refreshCookie = renewed.setCookie.split(';')[0];
  assert.notEqual(refreshCookie, original);
  farmToken = renewed.body.accessToken;
  assert.equal((await request(`/fincas/${farm._id}`, { token: farmToken })).status, 200);
  assert.equal((await request('/auth/refresh', { method: 'POST', cookie: original, csrf: true })).status, 401);
});

test('se comprueban permisos dinámicos y estado del rol', async () => {
  await Rol.updateOne({ _id: role._id }, { permisos: [] });
  const forbidden = await request(`/fincas/${farm._id}`, { token: farmToken });
  assert.equal(forbidden.status, 403);
  assert.equal(forbidden.body.error.code, 'FORBIDDEN_ACTION');
  await Rol.updateOne({ _id: role._id }, {
    permisos: [{ modulo: 'fincas', accion: 'R' }, { modulo: 'usuarios-fincas', accion: 'C' }],
    activo: false
  });
  assert.equal((await request(`/fincas/${farm._id}`, { token: farmToken })).status, 403);
  await Rol.updateOne({ _id: role._id }, { activo: true });
  assert.equal((await request(`/fincas/${farm._id}`, { token: farmToken })).status, 200);
  const update = await request(`/fincas/${farm._id}/asignaciones`, {
    method: 'POST', token: farmToken, body: { emailUsuario: user.email, rol: 'Consulta' }
  });
  assert.equal(update.status, 403);
  await Rol.updateOne({ _id: role._id }, {
    permisos: [{ modulo: 'fincas', accion: 'R' }, { modulo: 'usuarios-fincas', accion: 'U' }]
  });
  assert.equal((await request(`/fincas/${farm._id}/asignaciones`, {
    method: 'POST', token: farmToken, body: { emailUsuario: 'nuevo@example.invalid', rol: 'Consulta' }
  })).status, 200);
  assert.equal((await request(`/fincas/${farm._id}/asignaciones`, {
    method: 'POST', token: farmToken, body: { emailUsuario: admin.email, rol: 'Consulta' }
  })).status, 403);
});

test('cambio de rol o desactivación de finca invalida el contexto', async () => {
  await Asignacion.updateOne({ _id: assignment._id }, { rol: 'Agronomo' });
  assert.equal((await request(`/fincas/${farm._id}`, { token: farmToken })).status, 403);
  await Asignacion.updateOne({ _id: assignment._id }, { rol: 'AdminFinca' });
  await Finca.updateOne({ _id: farm._id }, { activa: false });
  assert.equal((await request(`/fincas/${farm._id}`, { token: farmToken })).status, 403);
  await Finca.updateOne({ _id: farm._id }, { activa: true });
});

test('revocación de asignación invalida el acceso y el contexto renovado', async () => {
  await Asignacion.updateOne({ _id: assignment._id }, { activo: false });
  assert.equal((await request(`/fincas/${farm._id}`, { token: farmToken })).status, 403);
  const renewed = await request('/auth/refresh', { method: 'POST', cookie: refreshCookie, csrf: true });
  assert.equal(renewed.status, 200);
  assert.equal(renewed.body.fincaId, null);
  assert.equal((await request(`/fincas/${farm._id}`, { token: renewed.body.accessToken })).status, 403);
  refreshCookie = renewed.setCookie.split(';')[0];
  initialToken = renewed.body.accessToken;
});

test('logout revoca inmediatamente el token y la cookie', async () => {
  assert.equal((await request('/auth/logout', { method: 'POST', cookie: refreshCookie })).status, 403);
  assert.equal((await request('/auth/logout', { method: 'POST', csrf: true })).status, 401);
  const logout = await request('/auth/logout', { method: 'POST', cookie: refreshCookie, csrf: true });
  assert.equal(logout.status, 200);
  assert.match(logout.setCookie, /Expires=Thu, 01 Jan 1970/i);
  assert.equal((await request('/auth/me', { token: initialToken })).status, 401);
  assert.equal((await request('/auth/refresh', { method: 'POST', cookie: refreshCookie, csrf: true })).status, 401);
  assert.equal((await request('/auth/logout', { method: 'POST', cookie: refreshCookie, csrf: true })).status, 401);
});

test('un usuario desactivado no puede usar o renovar su sesión', async () => {
  const login = await request('/auth/login', {
    method: 'POST', body: { email: user.email, password: 'clave-de-prueba' }
  });
  assert.equal(login.status, 200);
  const cookie = login.setCookie.split(';')[0];
  await Usuario.updateOne({ _id: user._id }, { activo: false });
  assert.equal((await request('/auth/me', { token: login.body.accessToken })).status, 401);
  assert.equal((await request('/auth/refresh', { method: 'POST', cookie, csrf: true })).status, 401);
});

test('se limita la cantidad de intentos de ingreso', async () => {
  let result;
  for (let attempt = 0; attempt < 11; attempt++) {
    result = await request('/auth/login', {
      method: 'POST', body: { email: 'ausente@example.invalid', password: 'incorrecta' }
    });
    if (result.status === 429) break;
  }
  assert.equal(result.status, 429);
});
