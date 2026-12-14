<script setup>
import { useRouter } from 'vue-router';
import { useAuthStore } from '../../stores/authStore';

const router = useRouter();
const authStore = useAuthStore();

function salir() {
  authStore.cerrarSesion();
  router.push('/login');
}
</script>

<template>
  <div style="padding: 2rem; max-width: 900px; margin: 0 auto;">
    <header style="display: flex; justify-content: space-between; align-items: center; background: #40916c; color: white; padding: 1.25rem 1.75rem; border-radius: 14px;">
      <div>
        <h2>Panel Operativo (Trabajador / Agrónomo) &bull; Agro Activas</h2>
        <p style="font-size: 0.9rem; color: #eef7f1;">
          {{ authStore.usuario?.nombre }} &mdash; Finca: {{ authStore.fincaActiva?.finca?.nombre || 'Sin finca asignada' }}
        </p>
      </div>
      <button @click="salir" style="background: #ffffff; color: #1b4332; border: none; padding: 0.6rem 1rem; border-radius: 8px; font-weight: 600; cursor: pointer;">
        Cerrar sesión
      </button>
    </header>
  </div>
</template>