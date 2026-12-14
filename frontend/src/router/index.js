import { createRouter, createWebHistory } from 'vue-router';
import { useAuthStore } from '../stores/authStore';

import LoginView from '../views/auth/loginView.vue';
import SuperAdminView from '../views/dashboard/superAdminView.vue';
import AdminView from '../views/dashboard/adminView.vue';
import TrabajadorView from '../views/dashboard/trabajadorView.vue';

const routes = [
  {
    path: '/',
    redirect: '/login'
  },
  {
    path: '/login',
    name: 'login',
    component: LoginView,
    meta: { publica: true }
  },
  {
    path: '/superadmin/dashboard',
    name: 'superadmin-dashboard',
    component: SuperAdminView,
    meta: { requiereAuth: true, rolesPermitidos: ['superadmin'] }
  },
  {
    path: '/admin/dashboard',
    name: 'admin-dashboard',
    component: AdminView,
    meta: { requiereAuth: true, rolesPermitidos: ['admin'] }
  },
  {
    path: '/trabajador/dashboard',
    name: 'trabajador-dashboard',
    component: TrabajadorView,
    meta: { requiereAuth: true, rolesPermitidos: ['trabajador'] }
  },
  {
    path: '/:pathMatch(.*)*',
    redirect: '/login'
  }
];

const router = createRouter({
  history: createWebHistory(),
  routes
});

// Guardia global de navegación y autorización por rol
router.beforeEach((to) => {
  const authStore = useAuthStore();

  // 1. Si el usuario ya inició sesión e intenta volver a /login, enviarlo a su panel
  if (to.path === '/login' && authStore.estaAutenticado) {
    return authStore.rutaDashboardPorRol;
  }

  // 2. Si la ruta requiere autenticación y no hay sesión activa
  if (to.meta.requiereAuth && !authStore.estaAutenticado) {
    return '/login';
  }

  // 3. Si la ruta exige un rol específico y el usuario tiene otro rol
  if (
    to.meta.rolesPermitidos &&
    !to.meta.rolesPermitidos.includes(authStore.rolEfectivo)
  ) {
    return authStore.rutaDashboardPorRol;
  }

  return true;
});

export default router;