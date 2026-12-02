const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');

const authRoutes = require('./modules/auth/auth.routes');
const fincaRoutes = require('./modules/fincas/finca.routes');

const app = express();

// 1. Primero van los middlewares globales (ANTES de cualquier ruta)
app.use(helmet());
app.use(cors());
app.use(express.json());
if (process.env.NODE_ENV !== 'test') {
  app.use(morgan('dev'));
}

// 2. Rutas de diagnóstico
app.get('/', (req, res) => {
  res.json({ message: 'Hola mundo - API AgroSmart activa', ok: true });
});

app.get('/api/health', (req, res) => {
  const isConnected = mongoose.connection.readyState === 1;
  const statusCode = isConnected ? 200 : 503;

  res.status(statusCode).json({
    ok: isConnected,
    service: 'AgroSmart API',
    db: isConnected ? 'connected' : 'disconnected',
    ts: new Date().toISOString()
  });
});

app.get('/api/test', async (req, res) => {
  try {
    const isConnected = mongoose.connection.readyState === 1;
    let dbPing = null;
    if (isConnected && mongoose.connection.db) {
      dbPing = await mongoose.connection.db.admin().ping();
    }
    res.json({
      ok: true,
      mensaje: 'Endpoint de prueba funcionando correctamente 🚀',
      proyecto: 'AgroSmart',
      baseDeDatos: {
        estado: isConnected ? 'conectado' : 'desconectado',
        nombre: mongoose.connection.name || null,
        host: mongoose.connection.host || null,
        ping: dbPing
      },
      fecha: new Date().toISOString()
    });
  } catch (error) {
    res.status(500).json({ ok: false, error: error.message });
  }
});

// 3. Rutas de módulos funcionales (DESPUÉS de express.json())
app.use('/api/auth', authRoutes);
app.use('/api/fincas', fincaRoutes);

// 4. Manejador global de errores no controlados
app.use((err, req, res, next) => {
  console.error('Error no controlado:', err.stack);
  res.status(err.status || 500).json({
    ok: false,
    message: err.message || 'Error interno del servidor'
  });
});

module.exports = app;