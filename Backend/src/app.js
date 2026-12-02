const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');

const app = express();

// Middlewares globales de seguridad, CORS y registro de peticiones
app.use(helmet());
app.use(cors());
app.use(express.json());
if (process.env.NODE_ENV !== 'test') {
  app.use(morgan('dev'));
}

// Ruta raíz ("Hola mundo")
app.get('/', (req, res) => {
  res.json({ message: 'Hola mundo - API AgroSmart activa', ok: true });
});

// Ruta pública de salud exigida por la guía y el instructor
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

// Endpoint de prueba existente para verificar API + MongoDB
app.get('/api/test', async (req, res) => {
  try {
    const isConnected = mongoose.connection.readyState === 1;
    let dbPing = null;
    if (isConnected && mongoose.connection.db) {
      dbPing = await mongoose.connection.db.admin().ping();
    }
    res.json({
      ok: true,
      mensaje: 'Endpoint de prueba funcionando correctamente ',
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

// Manejador global de errores no controlados
app.use((err, req, res, next) => {
  console.error(' Error no controlado:', err.stack);
  res.status(err.status || 500).json({
    ok: false,
    message: err.message || 'Error interno del servidor'
  });
});

module.exports = app;