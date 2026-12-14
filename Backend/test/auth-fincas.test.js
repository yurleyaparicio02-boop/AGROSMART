const { before, after, test } = require('node:test');
const assert = require('node:assert/strict');
const { createHash, randomUUID } = require('node:crypto');
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');

process.env.JWT_SECRET = 'test-secret-not-used-outside-this-process';
process.env.NODE_ENV = 'test';
const app = require('../src/app');
const { Usuario, Finca, Asignacion, Rol, Sesion } = require('../src/models');

let server;
let baseUrl;
let user;
let farm;
let otherFarm;
let assignment;
let role;
let initialToken;
let farmToken;
let refreshCookie;
let databaseCreated = false;

async function request(path, { method = 'GET', token, body, cookie, csrf = false } = {}) {
  const headers = {};
  if (token) headers.Authorization = `Bearer ${token}`;
  if (body) headers['Content-Type'] = 'application/json';
  if (cookie) headers.Cookie = cookie;
  if (csrf) headers['X-AgroSmart-Request'] = '1';
  const response = await fetch(`${baseUrl}${path}`, {
    method,
    headers,
    body: body && JSON.stringify(body)
  });
  return {
    status: response.status,
    body: await response.json(),
    setCookie: response.headers.get('set-cookie')
  };
}

before(async () => {
  const dbName = `agrosmart_test_${randomUUID().replace(/-/g, '')}`;
  await mongoose.connect(process.env.TEST_MONGODB_URI || 'mongodb://127.0.0.1:27017', {
    dbName,
    serverSelectionTimeoutMS: 5000
  });
  await mongoose.connection.db.createCollection('test_setup');
  databaseCreated = true;
  await Promise.all([Usuario.init(), Asignacion.init(), Rol.init(), Sesion.init()]);
  user = await Usuario.create({
    nombre: 'Usuario de prueba',
    email: 'prueba@example.invalid',
    password: await bcrypt.hash('clave-de-prueba', 10)
  });
  farm = await Finca.create({ nombre: 'Finca asignada', ubicacion: 'Prueba' });
  otherFarm = await Finca.create({ nombre: 'Finca no asignada' });
  role = await Rol.create({ nombre: 'lector', permisos: [{ modulo: 'fincas', accion: 'R' }] });
  assignment = await Asignacion.create({
    usuarioId: user._id,
    fincaId: farm._id,
    rolId: role._id
  });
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

test('ingreso correcto devuelve token y solo fincas asignadas', async () => {
  const result = await request('/auth/login', {
    method: 'POST',
    body: { email: 'PRUEBA@example.invalid', password: 'clave-de-prueba' }
  });
  assert.equal(result.status, 200);
  assert.deepEqual(result.body.fincas, [{ id: String(farm._id), nombre: farm.nombre }]);
  assert.equal(jwt.verify(result.body.accessToken, process.env.JWT_SECRET).sub, String(user._id));
  assert.match(result.setCookie, /HttpOnly/i);
  assert.match(result.setCookie, /SameSite=Strict/i);
  refreshCookie = result.setCookie.split(';')[0];
  const session = await Sesion.findOne({ usuarioId: user._id }).select('+refreshHash');
  assert.notEqual(session.refreshHash, refreshCookie.split('=')[1]);
  initialToken = result.body.accessToken;
});

test('ingreso incorrecto es rechazado', async () => {
  for (const email of ['prueba@example.invalid', 'ausente@example.invalid']) {
    const result = await request('/auth/login', {
      method: 'POST', body: { email, password: 'incorrecta' }
    });
    assert.equal(result.status, 401);
    assert.equal(result.body.message, 'Credenciales incorrectas');
  }
});

test('acceso sin sesión o con token vencido es rechazado', async () => {
  assert.equal((await request(`/fincas/${farm._id}`)).status, 401);
  const { sid } = jwt.decode(initialToken);
  const expired = jwt.sign({ sub: String(user._id), sid, exp: Math.floor(Date.now() / 1000) - 1 }, process.env.JWT_SECRET);
  assert.equal((await request(`/fincas/${farm._id}`, { token: expired })).status, 401);
});

test('una sesión vencida no permite usar ni renovar tokens', async () => {
  const refresh = 'a'.repeat(64);
  const session = await Sesion.create({
    usuarioId: user._id,
    refreshHash: createHash('sha256').update(refresh).digest('hex'),
    expiraEn: new Date(Date.now() - 1000)
  });
  const token = jwt.sign({ sub: String(user._id), sid: String(session._id) }, process.env.JWT_SECRET, { expiresIn: '15m' });
  assert.equal((await request(`/fincas/${farm._id}`, { token })).status, 401);
  assert.equal((await request('/auth/refresh', {
    method: 'POST', cookie: `agrosmart_refresh=${refresh}`, csrf: true
  })).status, 401);
});

test('selección y consulta de finca asignada', async () => {
  const selected = await request('/auth/seleccionar-finca', {
    method: 'POST', token: initialToken, body: { fincaId: String(farm._id) }
  });
  assert.equal(selected.status, 200);
  farmToken = selected.body.accessToken;
  const result = await request(`/fincas/${farm._id}`, { token: farmToken });
  assert.equal(result.status, 200);
  assert.deepEqual(result.body.finca, { id: String(farm._id), nombre: farm.nombre, ubicacion: 'Prueba' });
});

test('finca no asignada no puede seleccionarse ni consultarse', async () => {
  const selected = await request('/auth/seleccionar-finca', {
    method: 'POST', token: initialToken, body: { fincaId: String(otherFarm._id) }
  });
  assert.equal(selected.status, 403);
  assert.equal((await request(`/fincas/${otherFarm._id}`, { token: farmToken })).status, 403);
  assert.equal((await request(`/fincas/${farm._id}`, { token: initialToken })).status, 403);
});

test('renovación requiere cabecera CSRF y rota la cookie una sola vez', async () => {
  const denied = await request('/auth/refresh', { method: 'POST', cookie: refreshCookie });
  assert.equal(denied.status, 403);
  const originalCookie = refreshCookie;
  const results = await Promise.all([
    request('/auth/refresh', { method: 'POST', cookie: originalCookie, csrf: true }),
    request('/auth/refresh', { method: 'POST', cookie: originalCookie, csrf: true })
  ]);
  assert.deepEqual(results.map(result => result.status).sort(), [200, 401]);
  const renewed = results.find(result => result.status === 200);
  assert.equal(renewed.body.fincaId, String(farm._id));
  refreshCookie = renewed.setCookie.split(';')[0];
  assert.notEqual(refreshCookie, originalCookie);
  farmToken = renewed.body.accessToken;
  assert.equal((await request(`/fincas/${farm._id}`, { token: farmToken })).status, 200);
  assert.equal((await request('/auth/refresh', { method: 'POST', cookie: originalCookie, csrf: true })).status, 401);
});

test('se comprueban los permisos vigentes y el estado del rol', async () => {
  await Rol.updateOne({ _id: role._id }, { permisos: [] });
  const forbidden = await request(`/fincas/${farm._id}`, { token: farmToken });
  assert.equal(forbidden.status, 403);
  assert.equal(forbidden.body.error.code, 'FORBIDDEN_ACTION');
  await Rol.updateOne({ _id: role._id }, { permisos: [{ modulo: 'fincas', accion: 'R' }], activo: false });
  assert.equal((await request(`/fincas/${farm._id}`, { token: farmToken })).status, 403);
  await Rol.updateOne({ _id: role._id }, { activo: true });
  assert.equal((await request(`/fincas/${farm._id}`, { token: farmToken })).status, 200);
});

test('cambiar el rol o desactivar la finca invalida su contexto anterior', async () => {
  await Asignacion.updateOne({ _id: assignment._id }, { rolId: new mongoose.Types.ObjectId() });
  assert.equal((await request(`/fincas/${farm._id}`, { token: farmToken })).status, 403);
  await Asignacion.updateOne({ _id: assignment._id }, { rolId: assignment.rolId });
  await Finca.updateOne({ _id: farm._id }, { activo: false });
  assert.equal((await request(`/fincas/${farm._id}`, { token: farmToken })).status, 403);
  await Finca.updateOne({ _id: farm._id }, { activo: true });
});

test('una asignación revocada deja de autorizar un token existente', async () => {
  await Asignacion.updateOne({ _id: assignment._id }, { activo: false });
  assert.equal((await request(`/fincas/${farm._id}`, { token: farmToken })).status, 403);
  const login = await request('/auth/login', {
    method: 'POST', body: { email: user.email, password: 'clave-de-prueba' }
  });
  assert.deepEqual(login.body.fincas, []);
});

test('la renovación elimina un contexto cuya asignación fue revocada', async () => {
  const renewed = await request('/auth/refresh', { method: 'POST', cookie: refreshCookie, csrf: true });
  assert.equal(renewed.status, 200);
  assert.equal(renewed.body.fincaId, null);
  assert.equal((await request(`/fincas/${farm._id}`, { token: renewed.body.accessToken })).status, 403);
  refreshCookie = renewed.setCookie.split(';')[0];
  initialToken = renewed.body.accessToken;
});

test('cerrar sesión revoca inmediatamente el token y la cookie', async () => {
  assert.equal((await request('/auth/logout', { method: 'POST', cookie: refreshCookie })).status, 403);
  const logout = await request('/auth/logout', { method: 'POST', cookie: refreshCookie, csrf: true });
  assert.equal(logout.status, 200);
  assert.match(logout.setCookie, /Expires=Thu, 01 Jan 1970/i);
  assert.equal((await request(`/fincas/${farm._id}`, { token: initialToken })).status, 401);
  assert.equal((await request('/auth/refresh', { method: 'POST', cookie: refreshCookie, csrf: true })).status, 401);
});

test('un usuario desactivado no puede usar un token existente', async () => {
  const login = await request('/auth/login', {
    method: 'POST', body: { email: user.email, password: 'clave-de-prueba' }
  });
  assert.equal(login.status, 200);
  const cookie = login.setCookie.split(';')[0];
  await Usuario.updateOne({ _id: user._id }, { activo: false });
  assert.equal((await request(`/fincas/${farm._id}`, { token: login.body.accessToken })).status, 401);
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
