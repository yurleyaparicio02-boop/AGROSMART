import { defineStore } from 'pinia';
import { ref, computed } from 'vue';
import { authService } from '../services/authService';

function leerJSON(key, valorPorDefecto) {
  try {
    const raw = localStorage.getItem(key) || sessionStorage.getItem(key);
    return raw ? JSON.parse(raw) : valorPorDefecto;
  } catch {
    return valorPorDefecto;
  }
}

export const useAuthStore = defineStore('auth', () => {
  // Estado reactivo hidratado desde storage si existe sesión previa
  const token = ref(
    localStorage.getItem('agro_token') ||
    sessionStorage.getItem('agro_token') ||
    null
  );

  const usuario = ref(leerJSON('agro_user', null));

  const fincasAsignadas = ref(leerJSON('agro_fincas', []));

  const fincaActivaId = ref(
    localStorage.getItem('agro_finca_activa') ||
    sessionStorage.getItem('agro_finca_activa') ||
    null
  );

  const cargando = ref(false);

  // Getters computados
  const estaAutenticado = computed(() => Boolean(token.value && usuario.value));

  /**
   * Determina el rol efectivo del usuario a partir de la respuesta real del backend:
   * - 'superadmin': usuario.rolGlobal === 'SuperAdmin'
   * - 'admin': tiene al menos una asignación con rol 'AdminFinca'
   * - 'trabajador': rol operativo en finca ('Agronomo', 'Trabajador', etc.)
   */
  const rolEfectivo = computed(() => {
    if (!usuario.value) return null;
    if (usuario.value.rolGlobal === 'SuperAdmin') return 'superadmin';

    const esAdminFinca = fincasAsignadas.value.some(
      (item) => item.rol === 'AdminFinca'
    );
    if (esAdminFinca) return 'admin';

    return 'trabajador';
  });

  const rutaDashboardPorRol = computed(() => {
    switch (rolEfectivo.value) {
      case 'superadmin':
        return '/superadmin/dashboard';
      case 'admin':
        return '/admin/dashboard';
      case 'trabajador':
        return '/trabajador/dashboard';
      default:
        return '/login';
    }
  });

  const fincaActiva = computed(() => {
    if (!fincasAsignadas.value.length) return null;
    return (
      fincasAsignadas.value.find((f) => f.finca?._id === fincaActivaId.value) ||
      fincasAsignadas.value[0]
    );
  });

  // Acciones
  function guardarEnStorage(recordar) {
    // Limpiar ambos storages primero para evitar conflictos
    limpiarStorage();

    const storage = recordar ? localStorage : sessionStorage;
    storage.setItem('agro_token', token.value);
    storage.setItem('agro_user', JSON.stringify(usuario.value));
    storage.setItem('agro_fincas', JSON.stringify(fincasAsignadas.value));
    if (fincaActivaId.value) {
      storage.setItem('agro_finca_activa', fincaActivaId.value);
    }
  }

  function limpiarStorage() {
    ['agro_token', 'agro_user', 'agro_fincas', 'agro_finca_activa'].forEach((key) => {
      localStorage.removeItem(key);
      sessionStorage.removeItem(key);
    });
  }

  async function iniciarSesion({ email, password, recordar }) {
    cargando.value = true;
    try {
      const respuesta = await authService.login({ email, password });

      token.value = respuesta.token;
      usuario.value = respuesta.usuario;
      fincasAsignadas.value = respuesta.fincasAsignadas || [];

      // Seleccionar automáticamente la primera finca asignada si existe
      fincaActivaId.value = fincasAsignadas.value[0]?.finca?._id || null;

      guardarEnStorage(recordar);
      return respuesta;
    } finally {
      cargando.value = false;
    }
  }

  async function verificarSesionActual() {
    if (!token.value) return false;
    try {
      const respuesta = await authService.obtenerPerfil();
      usuario.value = respuesta.usuario;
      fincasAsignadas.value = respuesta.fincasAsignadas || [];
      return true;
    } catch {
      cerrarSesion();
      return false;
    }
  }

  function cerrarSesion() {
    token.value = null;
    usuario.value = null;
    fincasAsignadas.value = [];
    fincaActivaId.value = null;
    limpiarStorage();
  }

  return {
    token,
    usuario,
    fincasAsignadas,
    fincaActivaId,
    fincaActiva,
    cargando,
    estaAutenticado,
    rolEfectivo,
    rutaDashboardPorRol,
    iniciarSesion,
    verificarSesionActual,
    cerrarSesion
  };
});