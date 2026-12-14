const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
const cookieParser = require('cookie-parser');

const app = express();
app.use(helmet());
app.use(cors());
app.use(express.json());
app.use(cookieParser());
if (process.env.NODE_ENV !== 'test') app.use(morgan('dev'));

app.get('/', (req, res) => {
  res.json({ message: 'Hola mundo - API AgroSmart activa', ok: true });
});

app.get('/api/health', (req, res) => {
  const connected = mongoose.connection.readyState === 1;
  res.status(connected ? 200 : 503).json({
    ok: connected,
    service: 'AgroSmart API',
    db: connected ? 'connected' : 'disconnected',
    ts: new Date().toISOString()
  });
});

app.get('/api/test', async (req, res) => {
  const connected = mongoose.connection.readyState === 1;
  const ping = connected && mongoose.connection.db ? await mongoose.connection.db.admin().ping() : null;
  res.json({
    ok: true,
    mensaje: 'Endpoint de prueba funcionando correctamente',
    proyecto: 'AgroSmart',
    baseDeDatos: {
      estado: connected ? 'conectado' : 'desconectado',
      nombre: mongoose.connection.name || null,
      host: mongoose.connection.host || null,
      ping
    },
    fecha: new Date().toISOString()
  });
});

app.use('/api', require('./routes').router);
app.use('/api/auth', require('./modules/auth/auth.routes'));
app.use('/api/fincas', require('./modules/fincas/finca.routes'));

app.use((error, req, res, next) => {
  if (error.type === 'entity.parse.failed') {
    return res.status(400).json({ ok: false, message: 'JSON inválido' });
  }
  console.error('Error al procesar solicitud:', error);
  return res.status(500).json({ ok: false, message: 'Error interno del servidor' });
});

module.exports = app;
