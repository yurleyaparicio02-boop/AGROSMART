import api from './api';

export const authService = {
  /**
   * Inicia sesión contra POST /api/auth/login
   * @param {{ email: string, password: string }} credenciales
   */
  async login(credenciales) {
    const { data } = await api.post('/auth/login', {
      email: credenciales.email.trim().toLowerCase(),
      password: credenciales.password
    });
    return data;
  },

  /**
   * Obtiene el perfil actualizado y fincas asignadas desde GET /api/auth/me
   */
  async obtenerPerfil() {
    const { data } = await api.get('/auth/me');
    return data;
  }
};