<template>
  <Teleport to="body">
    <Transition name="modal">
      <div v-if="isOpen" class="modal-overlay" @click.self="onCloseModal">
        <div
          class="modal-contenedor"
          role="dialog"
          aria-modal="true"
          aria-labelledby="titulo-modal-password"
        >
          <!-- Encabezado de la vent. Modal -->
          <div class="modal-header">
            <h3 id="titulo-modal-password">Cambiar Contraseña</h3>
            <button class="btn-cerrar" type="button" aria-label="Cerrar" @click="onCloseModal">×</button>
          </div>

          <div class="modal-body">
            <div class="alerta-seguridad">
              <strong>⚠️ Aviso de Seguridad</strong>
              <p>
                Por seguridad, después de cambiar la contraseña se cerrará automáticamente la sesión.
                Por lo que deberás iniciar sesión con tu nueva contraseña.
              </p>
            </div>

            <div v-if="passwordError" class="alerta alerta-error" role="alert">
              {{ passwordError }}
            </div>

            <form class="formulario-password" novalidate @submit.prevent="onSubmitPasswordChange">
              <!-- Contraseña actual -->
              <div class="campo-formulario" :class="`campo-${estadoActual}`">
                <label for="currentPassword">Contraseña Actual*</label>
                <input
                  id="currentPassword"
                  type="password"
                  v-model="passwordForm.currentPassword"
                  placeholder="Ingresa tu contraseña actual"
                  required
                  minlength="8"
                  autocomplete="current-password"
                  :aria-invalid="estadoActual === 'error'"
                >
                <small v-if="estadoActual === 'error'" class="texto-estado">
                  {{ mensajeActual }}
                </small>
              </div>

              <!-- Nueva contraseña -->
              <div class="campo-formulario" :class="`campo-${estadoNueva}`">
                <label for="newPassword">Nueva Contraseña*</label>
                <input
                  id="newPassword"
                  type="password"
                  v-model="passwordForm.newPassword"
                  placeholder="Ingresa la nueva contraseña (mín. 8 caracteres)"
                  required
                  minlength="8"
                  autocomplete="new-password"
                  :aria-invalid="estadoNueva === 'error'"
                >
                <small class="texto-estado">{{ mensajeNueva }}</small>
              </div>

              <!-- Confirmar nueva contraseña -->
              <div class="campo-formulario" :class="`campo-${estadoConfirmacion}`">
                <label for="confirmNewPassword">Confirmar la Nueva Contraseña*</label>
                <input
                  id="confirmNewPassword"
                  type="password"
                  v-model="passwordForm.confirmNewPassword"
                  placeholder="Vuelve a escribir la nueva contraseña"
                  required
                  minlength="8"
                  autocomplete="new-password"
                  :aria-invalid="estadoConfirmacion === 'error'"
                >
                <small v-if="mensajeConfirmacion" class="texto-estado">{{ mensajeConfirmacion }}</small>
              </div>

              <!-- Nivel de Seguridad Password (Fortaleza) -->
              <div
                v-if="passwordForm.newPassword"
                class="validacion-fortaleza"
                :class="`fortaleza-${estadoNueva}`"
              >
                <p class="titulo-validacion">Fortaleza de la Contraseña:</p>
                <div class="criterios-validacion">
                  <div class="criterio" :class="{ valido: cumpleLongitud }">
                    <span class="icono">{{ cumpleLongitud ? '✓' : '○' }}</span>
                    Al menos 8 caracteres
                  </div>
                  <div class="criterio" :class="{ valido: tieneNumeros }">
                    <span class="icono">{{ tieneNumeros ? '✓' : '○' }}</span>
                    Contiene números
                  </div>
                  <div class="criterio" :class="{ valido: tieneMayusculas }">
                    <span class="icono">{{ tieneMayusculas ? '✓' : '○' }}</span>
                    Contiene mayúsculas
                  </div>
                  <div class="criterio" :class="{ valido: esDiferente }">
                    <span class="icono">{{ esDiferente ? '✓' : '○' }}</span>
                    Diferente a la contraseña actual
                  </div>
                </div>
              </div>

              <!-- Botones de acción -->
              <div class="modal-footer">
                <button class="btn-cancelar" type="button" :disabled="enviando" @click="onCloseModal">
                  Cancelar
                </button>
                <button class="btn-confirmar" type="submit" :disabled="!puedeEnviar || enviando">
                  {{ enviando ? 'Guardando…' : 'Cambiar Contraseña' }}
                </button>
              </div>
            </form>
          </div>
        </div>
      </div>
    </Transition>
  </Teleport>
</template>

<script setup lang="ts">
/**
 * ══════════════════════════════════════════════
 *          COMPONENT: ChangePasswordModal
 * ══════════════════════════════════════════════
 * Responsabilidad: Modal para cambiar la contraseña con validación visual en vivo.
 * Control de apertura: el padre decide con `isOpen`; el modal solo emite `close` / `success`.
 */
import { computed, ref, watch, onBeforeUnmount } from 'vue';
import { usePasswordChange } from '@/composables/compStudentProfile.ts';

// ═══════════════════════════════════════
//          PROPS / EMITS
// ═══════════════════════════════════════
interface Props {
  isOpen: boolean;
}
const props = defineProps<Props>();

const emit = defineEmits<{
  close: [];
  success: [];
}>();

const {
  passwordForm,
  passwordError,
  controllerPaswordChange, // ← usa el nombre EXACTO que exporta tu composable
  resetPasswordForm,
} = usePasswordChange();

const enviando = ref(false);

// ════════════════════════════════════════════════
//   COMPUTED: criterios de validación
// ════════════════════════════════════════════════
type EstadoCampo = 'neutro' | 'error' | 'alerta' | 'valido';

const cumpleLongitud = computed(() => passwordForm.newPassword.length >= LONGITUD_MINIMA);
const tieneNumeros = computed(() => /\d/.test(passwordForm.newPassword));
const tieneMayusculas = computed(() => /[A-Z]/.test(passwordForm.newPassword));
const esDiferente = computed(
  () => !!passwordForm.newPassword && passwordForm.newPassword !== passwordForm.currentPassword,
);

// ════════════════════════════════════════════════
//   COMPUTED: estado visual de cada campo
// ════════════════════════════════════════════════
const LONGITUD_MINIMA = 8;

/**
 * Contraseña actual: no se puede verificar aquí (lo hace el servidor).
 * Se marca error si es corta, o si está vacía y el usuario ya escribe la nueva.
 */
const estadoActual = computed<EstadoCampo>(() => {
  const valor = passwordForm.currentPassword;
  if (!valor) return passwordForm.newPassword ? 'error' : 'neutro';
  return valor.length < LONGITUD_MINIMA ? 'error' : 'neutro';
});

const mensajeActual = computed(() =>
  passwordForm.currentPassword
    ? `Mínimo ${LONGITUD_MINIMA} caracteres (${passwordForm.currentPassword.length}/${LONGITUD_MINIMA}).`
    : 'Ingresa tu contraseña actual para continuar.',
);

/** error = no se puede usar · alerta = se puede usar pero es débil · valido = segura */
const estadoNueva = computed<EstadoCampo>(() => {
  if (!passwordForm.newPassword) return 'neutro';
  if (!cumpleLongitud.value || !esDiferente.value) return 'error';
  if (!tieneNumeros.value || !tieneMayusculas.value) return 'alerta';
  return 'valido';
});

const mensajeNueva = computed(() => {
  const faltan = 8 - passwordForm.newPassword.length;
  switch (estadoNueva.value) {
    case 'error':
      return !cumpleLongitud.value
        ? `Faltan ${faltan} caracter${faltan === 1 ? '' : 'es'}.`
        : 'Debe ser diferente a la contraseña actual.';
    case 'alerta':
      return 'Aceptable, pero agrega números y mayúsculas para hacerla más segura.';
    case 'valido':
      return 'Contraseña segura.';
    default:
      return 'Mínimo 8 caracteres. Debe ser diferente a la contraseña actual.';
  }
});

/** Mientras el usuario sigue escribiendo un prefijo correcto, se muestra alerta en vez de error. */
const estadoConfirmacion = computed<EstadoCampo>(() => {
  const confirmacion = passwordForm.confirmNewPassword;
  const nueva = passwordForm.newPassword;
  if (!confirmacion) return 'neutro';
  if (confirmacion === nueva) return estadoNueva.value === 'valido' ? 'valido' : 'alerta';
  if (nueva.startsWith(confirmacion)) return 'alerta';
  return 'error';
});

const mensajeConfirmacion = computed(() => {
  const confirmacion = passwordForm.confirmNewPassword;
  switch (estadoConfirmacion.value) {
    case 'error':
      return 'Las contraseñas no coinciden.';
    case 'alerta':
      return confirmacion === passwordForm.newPassword
        ? 'Coinciden, pero la nueva contraseña aún no cumple todos los criterios.'
        : 'Sigue escribiendo…';
    case 'valido':
      return 'Las contraseñas coinciden.';
    default:
      return '';
  }
});

/** El botón se habilita con los MISMOS criterios que pintan los campos en azul. */
const puedeEnviar = computed(
  () =>
    passwordForm.currentPassword.length >= LONGITUD_MINIMA &&
    estadoNueva.value === 'valido' &&
    estadoConfirmacion.value === 'valido',
);

// ════════════════════════════════════════
//    CONTROL DE APERTURA / CIERRE
// ════════════════════════════════════════
function onKeydown(evento: KeyboardEvent): void {
  if (evento.key === 'Escape') onCloseModal();
}

function activarListeners(): void {
  document.addEventListener('keydown', onKeydown);
  document.body.style.overflow = 'hidden';
}

function quitarListeners(): void {
  document.removeEventListener('keydown', onKeydown);
  document.body.style.overflow = '';
}

watch(
  () => props.isOpen,
  (abierto) => {
    if (abierto) {
      resetPasswordForm(); // siempre abre limpio
      activarListeners();
    } else {
      quitarListeners();
    }
  },
  { immediate: true },
);

onBeforeUnmount(quitarListeners);

/** Cierra el modal (botón ×, Cancelar, clic fuera o Escape) y resetea el formulario. */
function onCloseModal(): void {
  if (enviando.value) return;
  resetPasswordForm();
  emit('close');
}

// ════════════════════════════════════════
//    ENVÍO
// ════════════════════════════════════════
async function onSubmitPasswordChange(): Promise<void> {
  if (!puedeEnviar.value || enviando.value) return;

  enviando.value = true;
  try {
    const success = await controllerPaswordChange();
    console.log('[ChangePasswordModal] exports: ', Object.keys(usePasswordChange()));
    if (success) {
      resetPasswordForm();
      emit('success'); // el padre cierra el modal en openPasswordChangeSuccess()

      // Redirigir al login después de 2 segundos
      setTimeout(() => {
        window.location.href = '/login';
      }, 2000);
    }
  } finally {
    enviando.value = false;
  }
}
</script>

<style>
/* ════════════════════════════════════════════════
    ESTILOS DEL MODAL
   ═════════════════════════════════════════════════ */
.modal-overlay {
  position: fixed;
  inset: 0;
  background: rgba(0, 0, 0, 0.48);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 1000;
  padding: 1rem;
}

.modal-contenedor {
  width: 100%;
  max-width: 480px;
  max-height: calc(100vh - 2rem);
  overflow-y: auto;
  background: var(--color-background-primary, #fff);
  border-radius: 12px;
  box-shadow: 0 20px 40px rgba(0, 0, 0, 0.18);
}

/* Modal de Encabezado */
.modal-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 1rem 1.25rem;
  border-bottom: 1px solid var(--color-border-tertiary, #e5e7eb);
}

.modal-header h3 {
  margin: 0;
  font-size: 1.125rem;
  font-weight: 600;
  color: var(--color-text-primary, #111827);
}

.btn-cerrar {
  width: 32px;
  height: 32px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  border: none;
  border-radius: 6px;
  background: transparent;
  color: var(--color-text-secondary, #6b7280);
  font-size: 1.25rem;
  line-height: 1;
  cursor: pointer;
  transition: background 0.2s ease, color 0.2s ease;
}

.btn-cerrar:hover {
  background: var(--color-background-secondary, #f3f4f6);
  color: var(--color-text-primary, #111827);
}

/* Cuerpo de la ventana */
.modal-body {
  padding: 1.25rem;
}

/* Alerta de Seguridad */
.alerta-seguridad {
  padding: 0.75rem 1rem;
  margin-bottom: 1rem;
  background: #fffbeb;
  border: 1px solid #fcd34d;
  border-left: 4px solid #f59e0b;
  border-radius: 8px;
}

.alerta-seguridad strong {
  display: block;
  margin-bottom: 0.25rem;
  font-size: 0.9rem;
  color: #92400e;
}

.alerta-seguridad p {
  margin: 0;
  font-size: 0.85rem;
  line-height: 1.45;
  color: #78350f;
}

.alerta {
  padding: 0.75rem 1rem;
  margin-bottom: 1rem;
  border-radius: 8px;
  font-size: 0.875rem;
  line-height: 1.4;
}

.alerta-error {
  background: #fef2f2;
  border: 1px solid #fecaca;
  border-left: 4px solid #dc2626;
  color: #b91c1c;
}

/* Formulario */
.formulario-password {
  display: flex;
  flex-direction: column;
  gap: 1rem;
}

.campo-formulario {
  display: flex;
  flex-direction: column;
  gap: 0.35rem;
}

.campo-formulario label {
  font-size: 0.875rem;
  font-weight: 500;
  color: var(--color-text-primary, #374151);
  transition: color 0.2s ease;
}

.campo-formulario input {
  width: 100%;
  padding: 0.6rem 0.75rem;
  font-size: 0.9rem;
  color: var(--color-text-primary, #111827);
  background: var(--color-background-primary, #fff);
  border: 1.5px solid var(--color-border-secondary, #d1d5db);
  border-radius: 8px;
  box-sizing: border-box;
  transition: border-color 0.2s ease, box-shadow 0.2s ease, background 0.2s ease;
}

.campo-formulario input:focus {
  outline: none;
  border-color: #3b82f6;
  box-shadow: 0 0 0 3px rgba(59, 130, 246, 0.2);
}

.texto-estado {
  font-size: 0.75rem;
  color: var(--color-text-secondary, #6b7280);
  transition: color 0.2s ease;
}

/* ── Estados del campo: error (rojo) ── */
.campo-formulario.campo-error label,
.campo-formulario.campo-error .texto-estado {
  color: #dc2626;
}
.campo-formulario.campo-error input,
.campo-formulario.campo-error input:focus {
  border-color: #dc2626;
  background: #fef2f2;
  box-shadow: 0 0 0 3px rgba(220, 38, 38, 0.15);
}

/* ── Estados del campo: alerta (ámbar) ── */
.campo-formulario.campo-alerta label,
.campo-formulario.campo-alerta .texto-estado {
  color: #b45309;
}
.campo-formulario.campo-alerta input,
.campo-formulario.campo-alerta input:focus {
  border-color: #f59e0b;
  background: #fffbeb;
  box-shadow: 0 0 0 3px rgba(245, 158, 11, 0.18);
}

/* ── Estados del campo: válido (azul) ── */
.campo-formulario.campo-valido label,
.campo-formulario.campo-valido .texto-estado {
  color: #1d4ed8;
}
.campo-formulario.campo-valido input,
.campo-formulario.campo-valido input:focus {
  border-color: #2563eb;
  background: #eff6ff;
  box-shadow: 0 0 0 3px rgba(37, 99, 235, 0.18);
}

/* Fortaleza */
.validacion-fortaleza {
  margin-top: 0.25rem;
  padding: 0.75rem 1rem;
  background: var(--color-background-secondary, #f9fafb);
  border: 1px solid var(--color-border-tertiary, #e5e7eb);
  border-left-width: 4px;
  border-radius: 8px;
  transition: border-color 0.2s ease, background 0.2s ease;
}

.validacion-fortaleza.fortaleza-error {
  border-color: #fecaca;
  border-left-color: #dc2626;
}

.validacion-fortaleza.fortaleza-alerta {
  border-color: #fde68a;
  border-left-color: #f59e0b;
}

.validacion-fortaleza.fortaleza-valido {
  border-color: #bfdbfe;
  border-left-color: #2563eb;
  background: #eff6ff;
}

.titulo-validacion {
  margin: 0 0 0.5rem;
  font-size: 0.8rem;
  font-weight: 600;
  color: var(--color-text-primary, #374151);
}

.criterios-validacion {
  display: flex;
  flex-direction: column;
  gap: 0.35rem;
}

.criterio {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  font-size: 0.8rem;
  color: var(--color-text-secondary, #9ca3af);
  transition: color 0.2s ease;
}

.criterio .icono {
  width: 1rem;
  text-align: center;
  font-weight: 700;
}

.validacion-fortaleza .criterio.valido,
.validacion-fortaleza .criterio.valido .icono {
  color: #2563eb;
}

.modal-footer {
  display: flex;
  justify-content: flex-end;
  gap: 0.75rem;
  padding-top: 1rem;
  margin-top: 0.5rem;
  border-top: 1px solid var(--color-border-tertiary, #e5e7eb);
}

.btn-cancelar,
.btn-confirmar {
  padding: 0.6rem 1.1rem;
  font-size: 0.875rem;
  font-weight: 500;
  border-radius: 8px;
  cursor: pointer;
  transition: background 0.2s ease, border-color 0.2s ease, opacity 0.2s ease;
}

.btn-cancelar {
  background: transparent;
  color: var(--color-text-primary, #374151);
  border: 1px solid var(--color-border-secondary, #d1d5db);
}

.btn-cancelar:hover:not(:disabled) {
  background: var(--color-background-secondary, #f3f4f6);
}

.btn-confirmar {
  background: #2563eb;
  color: #fff;
  border: 1px solid #2563eb;
}

.btn-cancelar:disabled,
.btn-confirmar:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

.btn-confirmar:hover:not(:disabled) {
  background: #1d4ed8;
  border-color: #1d4ed8;
}

/* Animaciones del Modal > Transition y Teleport */
.modal-enter-active,
.modal-leave-active {
  transition: opacity 0.25s ease;
}

.modal-enter-from,
.modal-leave-to {
  opacity: 0;
}

.modal-enter-active .modal-contenedor,
.modal-leave-active .modal-contenedor {
  transition: transform 0.25s ease, opacity 0.25s ease;
}

.modal-enter-from .modal-contenedor,
.modal-leave-to .modal-contenedor {
  transform: translateY(-16px) scale(0.97);
  opacity: 0;
}

/* ── Texto en negro (evita que variables globales lo dejen en blanco) ── */
.modal-header h3,
.campo-formulario label,
.titulo-validacion,
.btn-cancelar {
  color: #000;
}

.campo-formulario input,
.campo-formulario input:focus,
.campo-formulario.campo-error input,
.campo-formulario.campo-alerta input,
.campo-formulario.campo-valido input,
.campo-formulario input:-webkit-autofill {
  color: #000;
  -webkit-text-fill-color: #000;
  caret-color: #000;
}

.texto-estado {
  color: #4b5563;
}

/* Los estados vuelven a colorear label y mensaje (más específicos que lo anterior) */
.campo-formulario.campo-error label,
.campo-formulario.campo-error .texto-estado {
  color: #dc2626;
}
.campo-formulario.campo-alerta label,
.campo-formulario.campo-alerta .texto-estado {
  color: #b45309;
}
.campo-formulario.campo-valido label,
.campo-formulario.campo-valido .texto-estado {
  color: #1d4ed8;
}

/* Responsivo */
@media (max-width: 576px) {
  .modal-footer {
    flex-direction: column-reverse;
  }

  .modal-footer button {
    width: 100%;
  }

  .modal-header h3 {
    font-size: 1rem;
  }
}
</style>

<style>
/* ════════════════════════════════════════════════
    ESTILOS DEL MODAL
   ═════════════════════════════════════════════════ */
  .modal-overlay {
    position: fixed;
    inset: 0;
    background: rgba(0, 0, 0, 0.48);
    display: flex;
    align-items: center;
    justify-content: center;
    z-index: 1000;
    padding: 1rem;
  }

  .modal-contenedor {
    width: 100%;
    max-width: 480px;
    max-height: calc(100vh - 2rem);
    overflow-y: auto;
    background: var(--color-background-primary, #fff);
    border-radius: 12px;
    box-shadow: 0 20px 40px rgba(0, 0, 0, 0.18);
  }

/* Modal de Encabezado */
.modal-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 1rem 1.25rem;
  border-bottom: 1px solid var(--color-border-tertiary, #e5e7eb);
}

.modal-header h3 {
  margin: 0;
  font-size: 1.125rem;
  font-weight: 600;
  color: var(--color-text-primary, #111827);
}

  .btn-cerrar {
    width: 32px;
    height: 32px;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    border: none;
    border-radius: 6px;
    background: transparent;
    color: var(--color-text-secondary, #6b7280);
    font-size: 1.25rem;
    line-height: 1;
    cursor: pointer;
    transition: background 0.2s ease, color 0.2s ease;
  }

  .btn-cerrar:hover {
    background: var(--color-background-secondary, #f3f4f6);
    color: var(--color-text-primary, #111827);
  }

  /* Cuerpo de la ventana */
  .modal-body {
    padding: 1.25rem;
  }

  /* Alerta de Seguridad */
  .alerta-seguridad {
    padding: 0.75rem 1rem;
    margin-bottom: 1rem;
    background: #fffbeb;
    border: 1px solid #fcd34d;
    border-left: 4px solid #f59e0b;
    border-radius: 8px;
  }

  .alerta-seguridad strong {
    display: block;
    margin-bottom: 0.25rem;
    font-size: 0.9rem;
    color: #92400e;
  }

  .alerta-seguridad p {
    margin: 0;
    font-size: 0.85rem;
    line-height: 1.45;
    color: #78350f;
  }

  .alerta {
    padding: 0.75rem 1rem;
    margin-bottom: 1rem;
    border-radius: 8px;
    font-size: 0.875rem;
    line-height: 1.4;
  }

  .alerta-error {
    background: #fef2f2;
    border: 1px solid #fecaca;
    border-left: 4px solid #dc2626;
    color: #b91c1c;
  }

  /* Formulario */
  .formulario-password {
    display: flex;
    flex-direction: column;
    gap: 1rem;
  }

  .campo-formulario {
    display: flex;
    flex-direction: column;
    gap: 0.35rem;
  }

  .campo-formulario label {
    font-size: 0.875rem;
    font-weight: 500;
    color: var(--color-text-primary, #374151);
    transition: color 0.2s ease;
  }

  .campo-formulario input {
    width: 100%;
    padding: 0.6rem 0.75rem;
    font-size: 0.9rem;
    color: var(--color-text-primary, #111827);
    background: var(--color-background-primary, #fff);
    border: 1.5px solid var(--color-border-secondary, #d1d5db);
    border-radius: 8px;
    box-sizing: border-box;
    transition: border-color 0.2s ease, box-shadow 0.2s ease, background 0.2s ease;
  }

  .campo-formulario input:focus {
    outline: none;
    border-color: #3b82f6;
    box-shadow: 0 0 0 3px rgba(59, 130, 246, 0.2);
  }

  .texto-estado {
    font-size: 0.75rem;
    color: var(--color-text-secondary, #6b7280);
    transition: color 0.2s ease;
  }

  .campo-formulario.campo-error input,
  .campo-formulario.campo-error input:focus {
    color: #b91c1c;
    -webkit-text-fill-color: #b91c1c;
    caret-color: #dc2626;
    border-color: #dc2626;
    background: #fef2f2;
    box-shadow: 0 0 0 3px rgba(220, 38, 38, 0.15);
  }

  /* Alerta (ámbar) */
  .campo-formulario.campo-alerta input,
  .campo-formulario.campo-alerta input:focus {
    color: #b45309;
    -webkit-text-fill-color: #b45309;
    caret-color: #d97706;
    border-color: #f59e0b;
    background: #fffbeb;
    box-shadow: 0 0 0 3px rgba(245, 158, 11, 0.18);
  }

  /* Válido (azul) */
  .campo-formulario.campo-valido input,
  .campo-formulario.campo-valido input:focus {
    color: #1d4ed8;
    -webkit-text-fill-color: #1d4ed8;
    caret-color: #2563eb;
    border-color: #2563eb;
    background: #eff6ff;
    box-shadow: 0 0 0 3px rgba(37, 99, 235, 0.18);
  }

  /* Autocompletado del navegador (Chrome/Edge pinta el fondo blanco o amarillo) */
  .campo-formulario.campo-error input:-webkit-autofill {
    -webkit-box-shadow: 0 0 0 1000px #fef2f2 inset;
    -webkit-text-fill-color: #b91c1c;
  }
  .campo-formulario.campo-alerta input:-webkit-autofill {
    -webkit-box-shadow: 0 0 0 1000px #fffbeb inset;
    -webkit-text-fill-color: #b45309;
  }
  .campo-formulario.campo-valido input:-webkit-autofill {
    -webkit-box-shadow: 0 0 0 1000px #eff6ff inset;
    -webkit-text-fill-color: #1d4ed8;
  }


  /* Fortaleza */
  .validacion-fortaleza {
    margin-top: 0.25rem;
    padding: 0.75rem 1rem;
    background: var(--color-background-secondary, #f9fafb);
    border: 1px solid var(--color-border-tertiary, #e5e7eb);
    border-left-width: 4px;
    border-radius: 8px;
    transition: border-color 0.2s ease, background 0.2s ease;
  }

  .validacion-fortaleza.fortaleza-error {
    border-color: #fecaca;
    border-left-color: #dc2626;
  }

  .validacion-fortaleza.fortaleza-alerta {
    border-color: #fde68a;
    border-left-color: #f59e0b;
  }

  .validacion-fortaleza.fortaleza-valido {
    border-color: #bfdbfe;
    border-left-color: #2563eb;
    background: #eff6ff;
  }

  .titulo-validacion {
    margin: 0 0 0.5rem;
    font-size: 0.8rem;
    font-weight: 600;
    color: var(--color-text-primary, #374151);
  }

  .criterios-validacion {
    display: flex;
    flex-direction: column;
    gap: 0.35rem;
  }

  .criterio {
    display: flex;
    align-items: center;
    gap: 0.5rem;
    font-size: 0.8rem;
    color: var(--color-text-secondary, #9ca3af);
    transition: color 0.2s ease;
  }

  .criterio .icono {
    width: 1rem;
    text-align: center;
    font-weight: 700;
  }

  .validacion-fortaleza .criterio.valido,
  .validacion-fortaleza .criterio.valido .icono {
    color: #2563eb;
  }

  .modal-footer {
    display: flex;
    justify-content: flex-end;
    gap: 0.75rem;
    padding-top: 1rem;
    margin-top: 0.5rem;
    border-top: 1px solid var(--color-border-tertiary, #e5e7eb);
  }

  .btn-cancelar,
  .btn-confirmar {
    padding: 0.6rem 1.1rem;
    font-size: 0.875rem;
    font-weight: 500;
    border-radius: 8px;
    cursor: pointer;
    transition: background 0.2s ease, border-color 0.2s ease, opacity 0.2s ease;
  }

  .btn-cancelar {
    background: transparent;
    color: var(--color-text-primary, #374151);
    border: 1px solid var(--color-border-secondary, #d1d5db);
  }

  .btn-cancelar:hover:not(:disabled) {
    background: var(--color-background-secondary, #f3f4f6);
  }

  .btn-confirmar {
    background: #2563eb;
    color: #fff;
    border: 1px solid #2563eb;
  }

  .btn-cancelar:disabled,
  .btn-confirmar:disabled {
    opacity: 0.5;
    cursor: not-allowed;
  }

  .btn-confirmar:hover:not(:disabled) {
    background: #1d4ed8;
    border-color: #1d4ed8;
  }

/* Animaciones del Modal > Transition y Teleport */
.modal-enter-active,
.modal-leave-active {
  transition: opacity 0.25s ease;
}

.modal-enter-from,
.modal-leave-to {
  opacity: 0;
}

.modal-enter-active .modal-contenedor,
.modal-leave-active .modal-contenedor {
  transition: transform 0.25s ease, opacity 0.25s ease;
}

.modal-enter-from .modal-contenedor,
.modal-leave-to .modal-contenedor {
  transform: translateY(-16px) scale(0.97);
  opacity: 0;
}

/* Responsivo */
@media (max-width: 576px) {
  .modal-footer {
    flex-direction: column-reverse;
  }

  .modal-footer button {
    width: 100%;
  }

  .modal-header h3 {
    font-size: 1rem;
  }
}
</style>