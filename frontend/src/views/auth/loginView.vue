<script setup>
import { reactive, ref } from 'vue';
import { useRouter } from 'vue-router';
import { useAuthStore } from '../../stores/authStore';

const router = useRouter();
const authStore = useAuthStore();

const formulario = reactive({
  email: '',
  password: '',
  recordar: false
});

const erroresCampo = reactive({
  email: '',
  password: ''
});

const mostrarPassword = ref(false);
const errorGeneral = ref('');

// Estado para modal de recuperación de contraseña
const mostrarModalRecuperar = ref(false);
const emailRecuperacion = ref('');
const mensajeRecuperacion = ref('');

function validarFormulario() {
  let esValido = true;
  erroresCampo.email = '';
  erroresCampo.password = '';
  errorGeneral.value = '';

  const emailLimpio = formulario.email.trim();
  const regexEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

  if (!emailLimpio) {
    erroresCampo.email = 'El correo electrónico es obligatorio.';
    esValido = false;
  } else if (!regexEmail.test(emailLimpio)) {
    erroresCampo.email = 'Ingresa un formato de correo electrónico válido.';
    esValido = false;
  }

  if (!formulario.password) {
    erroresCampo.password = 'La contraseña es obligatoria.';
    esValido = false;
  } else if (formulario.password.length < 6) {
    erroresCampo.password = 'La contraseña debe tener al menos 6 caracteres.';
    esValido = false;
  }

  return esValido;
}

async function manejarLogin() {
  if (!validarFormulario()) return;

  try {
    await authStore.iniciarSesion({
      email: formulario.email,
      password: formulario.password,
      recordar: formulario.recordar
    });

    // Redirección automática según el rol devuelto por el backend
    router.push(authStore.rutaDashboardPorRol);
  } catch (error) {
    if (!error.response) {
      errorGeneral.value =
        'No fue posible conectar con el servidor de Agro Activas. Verifica que el backend esté encendido.';
    } else if (error.response.status === 401) {
      errorGeneral.value =
        error.response.data?.message || 'Correo o contraseña incorrectos.';
    } else if (error.response.status === 400) {
      const primerError = error.response.data?.errores?.[0]?.msg;
      errorGeneral.value = primerError || 'Verifica los datos ingresados.';
    } else {
      errorGeneral.value =
        'Ocurrió un error inesperado al iniciar sesión. Intenta nuevamente.';
    }
  }
}

function abrirRecuperar() {
  emailRecuperacion.value = formulario.email;
  mensajeRecuperacion.value = '';
  mostrarModalRecuperar.value = true;
}

function enviarSolicitudRecuperacion() {
  if (!emailRecuperacion.value.trim()) {
    mensajeRecuperacion.value = 'Por favor escribe tu correo electrónico registrado.';
    return;
  }
  mensajeRecuperacion.value =
    'Si el correo existe en Agro Activas, recibirás instrucciones o puedes contactar al Superadministrador de tu finca para restablecer el acceso.';
}
</script>

<template>
  <main class="login-page">
    <section class="login-card">
      <!-- Panel Izquierdo: Identidad Agrícola y Buenas Prácticas -->
      <aside class="brand-panel">
        <div class="brand-badge">
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <path d="M11 20A7 7 0 0 1 9.8 6.1C15.5 5 17 4.48 19 2c1 2 2 4.18 2 8 0 5.5-4.78 10-10 10Z" />
            <path d="M2 21c0-3 1.85-5.36 5.08-6C9.5 14.52 12 13 13 12" />
          </svg>
          <span>Buenas Prácticas Agrícolas</span>
        </div>

        <div class="brand-content">
          <h1>Agro Activas</h1>
          <p class="brand-subtitle">
            Gestión integral, trazabilidad de cultivos y control eficiente del riego para explotaciones agrícolas modernas.
          </p>

          <ul class="brand-features">
            <li>
              <span class="dot"></span>
              Monitoreo centralizado de fincas, parcelas y recursos hídricos
            </li>
            <li>
              <span class="dot"></span>
              Control de acceso seguro por roles operativos y administrativos
            </li>
            <li>
              <span class="dot"></span>
              Trazabilidad confiable en cada labor del campo
            </li>
          </ul>
        </div>

        <footer class="brand-footer">
          Plataforma de Gestión Agrícola &bull; Versión 1.0
        </footer>
      </aside>

      <!-- Panel Derecho: Formulario de Acceso -->
      <div class="form-panel">
        <header class="form-header">
          <h2>Bienvenido de nuevo</h2>
          <p>Ingresa tus credenciales para acceder a tu espacio de trabajo.</p>
        </header>

        <!-- Alerta de error general -->
        <div v-if="errorGeneral" class="alert-error" role="alert">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <circle cx="12" cy="12" r="10" />
            <line x1="12" y1="8" x2="12" y2="12" />
            <line x1="12" y1="16" x2="12.01" y2="16" />
          </svg>
          <span>{{ errorGeneral }}</span>
        </div>

        <form @submit.prevent="manejarLogin" novalidate class="login-form">
          <!-- Correo electrónico -->
          <div class="form-group">
            <label for="email">Correo electrónico</label>
            <div class="input-wrapper" :class="{ 'has-error': erroresCampo.email }">
              <input
                id="email"
                v-model="formulario.email"
                type="email"
                autocomplete="email"
                placeholder="ejemplo@agrosmart.test"
                :disabled="authStore.cargando"
                @input="erroresCampo.email = ''"
              />
            </div>
            <span v-if="erroresCampo.email" class="field-error">{{ erroresCampo.email }}</span>
          </div>

          <!-- Contraseña con botón mostrar/ocultar -->
          <div class="form-group">
            <label for="password">Contraseña</label>
            <div class="input-wrapper" :class="{ 'has-error': erroresCampo.password }">
              <input
                id="password"
                v-model="formulario.password"
                :type="mostrarPassword ? 'text' : 'password'"
                autocomplete="current-password"
                placeholder="Ingresa tu contraseña"
                :disabled="authStore.cargando"
                @input="erroresCampo.password = ''"
              />
              <button
                type="button"
                class="toggle-password"
                :aria-label="mostrarPassword ? 'Ocultar contraseña' : 'Mostrar contraseña'"
                @click="mostrarPassword = !mostrarPassword"
              >
                <!-- Ojo abierto -->
                <svg v-if="!mostrarPassword" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                  <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
                  <circle cx="12" cy="12" r="3" />
                </svg>
                <!-- Ojo tachado -->
                <svg v-else width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                  <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94" />
                  <path d="M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19" />
                  <line x1="1" y1="1" x2="23" y2="23" />
                </svg>
              </button>
            </div>
            <span v-if="erroresCampo.password" class="field-error">{{ erroresCampo.password }}</span>
          </div>

          <!-- Recordar sesión y recuperar contraseña -->
          <div class="form-options">
            <label class="checkbox-label">
              <input
                v-model="formulario.recordar"
                type="checkbox"
                :disabled="authStore.cargando"
              />
              <span>Recordar sesión</span>
            </label>

            <button
              type="button"
              class="link-button"
              @click="abrirRecuperar"
            >
              ¿Olvidaste tu contraseña?
            </button>
          </div>

          <!-- Botón de envío -->
          <button
            type="submit"
            class="btn-submit"
            :disabled="authStore.cargando"
          >
            <span v-if="authStore.cargando" class="spinner"></span>
            <span>{{ authStore.cargando ? 'Verificando acceso...' : 'Iniciar sesión' }}</span>
          </button>
        </form>
      </div>
    </section>

    <!-- Modal de Recuperación de Contraseña -->
    <div
      v-if="mostrarModalRecuperar"
      class="modal-backdrop"
      @click.self="mostrarModalRecuperar = false"
    >
      <div class="modal-card">
        <h3>Recuperar acceso</h3>
        <p>
          Ingresa el correo electrónico asociado a tu cuenta de <strong>Agro Activas</strong>.
        </p>

        <div class="form-group">
          <label for="recover-email">Correo electrónico</label>
          <div class="input-wrapper">
            <input
              id="recover-email"
              v-model="emailRecuperacion"
              type="email"
              placeholder="usuario@finca.com"
            />
          </div>
        </div>

        <p v-if="mensajeRecuperacion" class="recover-info">
          {{ mensajeRecuperacion }}
        </p>

        <div class="modal-actions">
          <button
            type="button"
            class="btn-secondary"
            @click="mostrarModalRecuperar = false"
          >
            Cerrar
          </button>
          <button
            type="button"
            class="btn-primary-sm"
            @click="enviarSolicitudRecuperacion"
          >
            Solicitar ayuda
          </button>
        </div>
      </div>
    </div>
  </main>
</template>

<style scoped>
.login-page {
  min-height: 100vh;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 1.5rem;
  background:
    radial-gradient(circle at top left, rgba(64, 145, 108, 0.14), transparent 45%),
    radial-gradient(circle at bottom right, rgba(27, 67, 50, 0.12), transparent 50%),
    var(--beige-fondo);
}

.login-card {
  width: 100%;
  max-width: 980px;
  display: grid;
  grid-template-columns: 1.05fr 1fr;
  background: var(--blanco-puro);
  border-radius: var(--radio-lg);
  overflow: hidden;
  box-shadow: var(--sombra-tarjeta);
  border: 1px solid var(--beige-borde);
}

/* Panel izquierdo */
.brand-panel {
  background: linear-gradient(155deg, var(--verde-bosque) 0%, var(--verde-principal) 100%);
  color: var(--blanco-puro);
  padding: 2.75rem;
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  gap: 2rem;
}

.brand-badge {
  display: inline-flex;
  align-items: center;
  gap: 0.5rem;
  align-self: flex-start;
  background: rgba(255, 255, 255, 0.14);
  border: 1px solid rgba(255, 255, 255, 0.24);
  padding: 0.45rem 0.9rem;
  border-radius: 999px;
  font-size: 0.85rem;
  font-weight: 500;
}

.brand-content h1 {
  font-size: 2.3rem;
  font-weight: 700;
  letter-spacing: -0.02em;
  margin-bottom: 0.85rem;
}

.brand-subtitle {
  color: var(--verde-suave);
  font-size: 1.02rem;
  margin-bottom: 2rem;
}

.brand-features {
  list-style: none;
  display: flex;
  flex-direction: column;
  gap: 0.95rem;
  font-size: 0.93rem;
  color: #edf7f1;
}

.brand-features li {
  display: flex;
  align-items: flex-start;
  gap: 0.65rem;
}

.brand-features .dot {
  width: 8px;
  height: 8px;
  border-radius: 50%;
  background-color: #95d5b2;
  margin-top: 0.45rem;
  flex-shrink: 0;
}

.brand-footer {
  font-size: 0.82rem;
  color: rgba(216, 243, 220, 0.78);
  border-top: 1px solid rgba(255, 255, 255, 0.15);
  padding-top: 1rem;
}

/* Panel derecho */
.form-panel {
  padding: 2.75rem;
  display: flex;
  flex-direction: column;
  justify-content: center;
}

.form-header {
  margin-bottom: 1.75rem;
}

.form-header h2 {
  font-size: 1.7rem;
  color: var(--verde-bosque);
  margin-bottom: 0.35rem;
}

.form-header p {
  color: var(--texto-secundario);
  font-size: 0.95rem;
}

.alert-error {
  display: flex;
  align-items: center;
  gap: 0.65rem;
  background-color: var(--error-fondo);
  border: 1px solid var(--error-borde);
  color: var(--error-texto);
  padding: 0.85rem 1rem;
  border-radius: var(--radio-md);
  font-size: 0.9rem;
  margin-bottom: 1.25rem;
}

.login-form {
  display: flex;
  flex-direction: column;
  gap: 1.2rem;
}

.form-group {
  display: flex;
  flex-direction: column;
  gap: 0.4rem;
}

.form-group label {
  font-size: 0.9rem;
  font-weight: 600;
  color: var(--texto-oscuro);
}

.input-wrapper {
  display: flex;
  align-items: center;
  border: 1.5px solid var(--beige-borde);
  border-radius: var(--radio-md);
  background-color: #fcfbf8;
  transition: border-color 0.2s, box-shadow 0.2s, background-color 0.2s;
}

.input-wrapper:focus-within {
  border-color: var(--verde-principal);
  background-color: var(--blanco-puro);
  box-shadow: 0 0 0 3px rgba(45, 106, 79, 0.15);
}

.input-wrapper.has-error {
  border-color: var(--error-texto);
}

.input-wrapper input {
  width: 100%;
  border: none;
  background: transparent;
  padding: 0.8rem 0.95rem;
  font-size: 0.96rem;
  color: var(--texto-oscuro);
  outline: none;
}

.toggle-password {
  background: none;
  border: none;
  color: var(--texto-secundario);
  padding: 0 0.85rem;
  cursor: pointer;
  display: flex;
  align-items: center;
}

.toggle-password:hover {
  color: var(--verde-principal);
}

.field-error {
  color: var(--error-texto);
  font-size: 0.82rem;
}

.form-options {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 0.5rem;
  flex-wrap: wrap;
  font-size: 0.88rem;
}

.checkbox-label {
  display: inline-flex;
  align-items: center;
  gap: 0.45rem;
  color: var(--texto-secundario);
  cursor: pointer;
}

.checkbox-label input[type='checkbox'] {
  accent-color: var(--verde-principal);
  width: 16px;
  height: 16px;
}

.link-button {
  background: none;
  border: none;
  color: var(--verde-principal);
  font-weight: 600;
  font-size: 0.88rem;
  cursor: pointer;
  text-decoration: underline;
  text-underline-offset: 3px;
}

.link-button:hover {
  color: var(--verde-bosque);
}

.btn-submit {
  margin-top: 0.4rem;
  width: 100%;
  padding: 0.9rem 1.2rem;
  border: none;
  border-radius: var(--radio-md);
  background-color: var(--verde-principal);
  color: var(--blanco-puro);
  font-size: 1rem;
  font-weight: 600;
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 0.6rem;
  transition: background-color 0.2s, transform 0.1s;
}

.btn-submit:hover:not(:disabled) {
  background-color: var(--verde-bosque);
}

.btn-submit:active:not(:disabled) {
  transform: scale(0.99);
}

.btn-submit:disabled {
  opacity: 0.72;
  cursor: not-allowed;
}

/* Spinner de carga */
.spinner {
  width: 18px;
  height: 18px;
  border: 2.5px solid rgba(255, 255, 255, 0.35);
  border-top-color: var(--blanco-puro);
  border-radius: 50%;
  animation: girar 0.75s linear infinite;
}

@keyframes girar {
  to {
    transform: rotate(360deg);
  }
}

/* Modal */
.modal-backdrop {
  position: fixed;
  inset: 0;
  background: rgba(27, 67, 50, 0.45);
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 1rem;
  z-index: 50;
}

.modal-card {
  width: 100%;
  max-width: 430px;
  background: var(--blanco-puro);
  border-radius: var(--radio-lg);
  padding: 1.75rem;
  box-shadow: var(--sombra-tarjeta);
  display: flex;
  flex-direction: column;
  gap: 1rem;
}

.modal-card h3 {
  color: var(--verde-bosque);
  font-size: 1.25rem;
}

.modal-card p {
  font-size: 0.92rem;
  color: var(--texto-secundario);
}

.recover-info {
  background: var(--verde-menta-claro);
  color: var(--verde-bosque);
  padding: 0.75rem;
  border-radius: var(--radio-md);
  font-size: 0.86rem;
}

.modal-actions {
  display: flex;
  justify-content: flex-end;
  gap: 0.75rem;
  margin-top: 0.5rem;
}

.btn-secondary {
  padding: 0.6rem 1rem;
  border-radius: var(--radio-md);
  border: 1px solid var(--beige-borde);
  background: var(--beige-fondo);
  color: var(--texto-oscuro);
  cursor: pointer;
  font-weight: 500;
}

.btn-primary-sm {
  padding: 0.6rem 1.1rem;
  border-radius: var(--radio-md);
  border: none;
  background: var(--verde-principal);
  color: var(--blanco-puro);
  cursor: pointer;
  font-weight: 600;
}

/* Responsive Tablets y Celulares */
@media (max-width: 820px) {
  .login-card {
    grid-template-columns: 1fr;
    max-width: 480px;
  }

  .brand-panel {
    padding: 1.75rem;
  }

  .brand-features,
  .brand-footer {
    display: none;
  }

  .brand-subtitle {
    margin-bottom: 0;
    font-size: 0.94rem;
  }

  .form-panel {
    padding: 2rem 1.75rem;
  }
}
</style>