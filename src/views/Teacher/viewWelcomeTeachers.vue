<template>
  <!-- ═════════ VISTA: BIENVENIDA PROFESORES ═════════ -->
  <main class="vista-welcome-profesores min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 dark:from-gray-900 dark:to-gray-800">
    <!-- mode="out-in": sin él, el estado saliente y el entrante se pintaban a la vez -->
    <Transition name="fade-slide" mode="out-in">
      <!-- Listo -->
      <TeacherDataStats v-if="estado === 'listo'" key="listo" role="teacher" />

      <!-- Cargando perfil -->
      <section v-else-if="estado === 'cargando'" key="cargando" role="status" class="flex items-center justify-center min-h-[70vh]">
        <div class="text-center">
          <div class="animate-spin rounded-full h-14 w-14 border-4 border-blue-200 border-t-blue-600 mx-auto mb-4" aria-hidden="true"></div>
          <p class="text-gray-600 dark:text-gray-300">Cargando tu perfil…</p>
        </div>
      </section>

      <!-- Sin sesión / sin permiso / error: un mismo bloque, mensaje según el caso -->
      <section v-else :key="estado" role="alert" class="flex items-center justify-center min-h-[70vh] px-4">
        <div class="max-w-md w-full bg-white dark:bg-gray-800 rounded-xl shadow-sm border border-gray-200 dark:border-gray-700 p-8 text-center">
          <svg class="w-14 h-14 mx-auto mb-4" :class="aviso.color" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2"
              d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
          </svg>
          <h1 class="text-lg font-semibold text-gray-900 dark:text-gray-100">{{ aviso.titulo }}</h1>
          <p class="mt-2 text-sm text-gray-600 dark:text-gray-300">{{ aviso.detalle }}</p>
          <button
            v-if="estado === 'error'"
            type="button"
            class="mt-5 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
            @click="cargarPerfil(uid_auth)"
          >Reintentar</button>
        </div>
      </section>
    </Transition>
  </main>
</template>

<script setup lang="ts">
import { ref, computed, watch } from 'vue';
import { storeToRefs } from 'pinia';
import { useAuthStore3 } from '@/stores/authStore3';
import { useProfileStore } from '@/stores/profileStore';
import TeacherDataStats from '@/components/main/TeacherDataStats.vue';

// ═════════ STORES ═════════
const authStore3 = useAuthStore3();
const profileStore = useProfileStore();

const { isAuthenticated, uid_auth } = storeToRefs(authStore3);
const { profile } = storeToRefs(profileStore);

// ═════════ ESTADO LOCAL ═════════
type EstadoVista = 'sin-sesion' | 'cargando' | 'no-encontrado' | 'no-profesor' | 'error' | 'listo';

/** UID para el que ya se resolvió la carga (evita mostrar el perfil de otra sesión). */
const cargadoPara = ref<string | null>(null);
const cargando = ref(false);
const errorCarga = ref('');

// ═════════ COMPUTED ═════════
/**
 * Antes: isLoading no tiene `return` (siempre undefined) y nadie cargaba el perfil,
 * así que la vista caía directo al estado de error sin mensaje.
 */
	const estado = computed<EstadoVista>(() => {
	  if (!isAuthenticated.value || !uid_auth.value) return 'sin-sesion';
	  if (errorCarga.value) return 'error';
	  if (cargando.value || cargadoPara.value !== uid_auth.value) return 'cargando';
	  if (!profile.value) return 'no-encontrado';
	  if (profile.value.role !== 'teacher') return 'no-profesor';
	  return 'listo';
	});

	const AVISOS: Record<Exclude<EstadoVista, 'cargando' | 'listo'>, { titulo: string; detalle: string; color: string }> = {
	  'sin-sesion': { titulo: 'Sesión no iniciada', detalle: 'Inicia sesión como profesor para ver el panel de inicio.', color: 'text-amber-500' },
	  'no-encontrado': { titulo: 'Perfil no encontrado', detalle: 'Tu cuenta no tiene un registro en el padrón de profesores. Contacta al administrador.', color: 'text-amber-500' },
	  'no-profesor': { titulo: 'Acceso solo para profesores', detalle: 'Tu cuenta no tiene el rol de profesor.', color: 'text-amber-500' },
	  error: { titulo: 'No se pudo cargar tu perfil', detalle: '', color: 'text-red-500' },
	};

	const aviso = computed(() => {
	  const clave = estado.value as keyof typeof AVISOS;
	  const base = AVISOS[clave] ?? AVISOS.error;
	  return clave === 'error' ? { ...base, detalle: errorCarga.value } : base;
	});

	// ═════════ CARGA ═════════
	async function cargarPerfil(uid: string | null | undefined): Promise<void> {
	  if (!uid) return;
	  cargando.value = true;
	  errorCarga.value = '';
	  try {
	    await profileStore.getTeacherById(uid);
	  } catch (err: any) {
	    errorCarga.value = err?.message || 'Error desconocido';
	  } finally {
	    cargadoPara.value = uid;
	    cargando.value = false;
	  }
	}

	/** Carga (o recarga) el perfil cuando el UID de Auth está disponible o cambia. */
	watch(uid_auth, (uid) => {
	  if (!uid) {
	    cargadoPara.value = null;
	    return;
	  }
	  if (cargadoPara.value !== uid) cargarPerfil(uid);
	}, { immediate: true });
</script>

<style scoped>
	.fade-slide-enter-active,
	.fade-slide-leave-active {
	  transition: opacity 0.4s cubic-bezier(0.4, 0, 0.2, 1), transform 0.4s cubic-bezier(0.4, 0, 0.2, 1);
	}
	/* Antes: .fade-slide-from (clase que Vue nunca aplica) */
	.fade-slide-enter-from { opacity: 0; transform: translateY(-30px); }
	.fade-slide-leave-to { opacity: 0; transform: translateY(20px); }

	@media (prefers-reduced-motion: reduce) {
	  .fade-slide-enter-active, .fade-slide-leave-active { transition: none; }
	}
</style>