const express = require('express');
const mongoose = require('mongoose');
const cookieParser = require('cookie-parser');
const app = express();

app.use(express.json());
app.use(cookieParser());

// Ruta raíz ("Hola mundo")
app.get('/', (req, res) => {
  res.json({ message: 'Hola mundo - API AgroSmart activa', ok: true });
});

// Ruta pública de salud exigida por la guía
app.get('/api/health', (req, res) => {
  res.json({
    ok: true,
    db: mongoose.connection.readyState === 1 ? 'connected' : 'disconnected',
    ts: new Date().toISOString()
  });
});

app.use('/api', require('./routes'));

app.use((error, req, res, next) => {
  if (error.type === 'entity.parse.failed') {
    return res.status(400).json({ ok: false, message: 'JSON inválido' });
  }
  console.error('Error al procesar solicitud:', error);
  return res.status(500).json({ ok: false, message: 'Error interno del servidor' });
});

module.exports = app;