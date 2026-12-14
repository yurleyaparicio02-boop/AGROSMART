const mongoose = require('mongoose');

const connectDB = async () => {
  const uri = process.env.MONGODB_URI || process.env.DATA_MONGODB_URI;
  if (!uri) {
    console.error('Error: No se encontró MONGODB_URI en las variables de entorno.');
    return false;
  }
  try {
    await mongoose.connect(uri, { serverSelectionTimeoutMS: 5000 });
    console.log(`Conectado a MongoDB exitosamente (${mongoose.connection.name})`);
    return true;
  } catch (error) {
    console.error('Error conectando a MongoDB:', error.message);
    console.warn('El servidor continuará en modo degradado.');
    return false;
  }
};

module.exports = connectDB;
