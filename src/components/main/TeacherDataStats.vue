<!-- Resumen general del portal para el profesor:
     quién es, cuánto se ha subido, qué falta por moderar y quién participa más. -->
<template>
  <div class="teacher-stats-wrapper max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
    <!-- ═════════ Saludo ═════════ -->
    <header class="bg-white dark:bg-gray-800 rounded-2xl shadow-sm border border-gray-200 dark:border-gray-700 p-6 sm:p-8 overflow-hidden">
      <p class="text-sm font-medium text-blue-600 dark:text-blue-400">Bienvenido(a) de nuevo</p>
      <h1 class="mt-1 text-3xl sm:text-4xl font-bold text-gray-900 dark:text-gray-100">
        <span class="teacher-name-anim">{{ nombreProfesor }}</span>
      </h1>
      <div class="mt-3 flex flex-wrap items-center gap-3 text-sm text-gray-600 dark:text-gray-300">
        <span v-if="profile?.area" class="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-indigo-50 text-indigo-700 dark:bg-indigo-900/40 dark:text-indigo-200">
          <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M21 13.255A23.931 23.931 0 0112 15c-3.183 0-6.22-.62-9-1.745M16 6V4a2 2 0 00-2-2h-4a2 2 0 00-2 2v2m4 6h.01M5 20h14a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
          </svg>
          {{ profile.area }}
        </span>
        <span>{{ hoy }}</span>
      </div>
    </header>

    <!-- ═════════ Error ═════════ -->
    <div v-if="moderationErrorMessage && !dashboardLoading" role="alert"
      class="flex items-start gap-3 bg-red-50 dark:bg-red-900/30 border border-red-200 dark:border-red-800 rounded-lg p-4">
      <svg class="w-6 h-6 text-red-600 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
      </svg>
      <div class="flex-1">
        <p class="font-semibold text-red-800 dark:text-red-200">No se pudo cargar el resumen del portal</p>
        <p class="mt-1 text-sm text-red-700 dark:text-red-300">{{ moderationErrorMessage }}</p>
      </div>
      <button type="button" class="px-3 py-1.5 text-sm bg-red-600 text-white rounded-lg hover:bg-red-700" @click="cargar">Reintentar</button>
    </div>

    <template v-if="!moderationErrorMessage || dashboardLoading">
    <!-- ═════════ Métricas ═════════ -->
    <section aria-labelledby="titulo-metricas">
      <h2 id="titulo-metricas" class="sr-only">Métricas generales</h2>
      <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <template v-if="dashboardLoading">
          <div v-for="n in 4" :key="n" class="h-28 rounded-xl bg-white/70 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 animate-pulse" aria-hidden="true"></div>
        </template>
        <article v-for="kpi in kpis" v-else :key="kpi.key"
          class="rounded-xl border p-5 bg-white dark:bg-gray-800 border-gray-200 dark:border-gray-700 shadow-sm">
          <div class="flex items-center justify-between">
            <p class="text-sm font-medium text-gray-600 dark:text-gray-300">{{ kpi.titulo }}</p>
            <span class="p-2 rounded-lg" :class="kpi.iconBg">
              <svg class="w-5 h-5" :class="kpi.icon" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" :d="kpi.path" />
              </svg>
            </span>
          </div>
          <p class="mt-2 text-3xl font-bold text-gray-900 dark:text-gray-100">{{ kpi.valor }}</p>
          <RouterLink v-if="kpi.enlace" :to="kpi.enlace"
            class="mt-1 inline-block text-sm font-medium text-amber-700 dark:text-amber-300 hover:underline">
            Ir a moderar →
          </RouterLink>
          <p v-else class="mt-1 text-xs text-gray-500 dark:text-gray-400">{{ kpi.nota }}</p>
        </article>
      </div>
    </section>

    <!-- ═════════ Detalle ═════════ -->
    <div v-if="!dashboardLoading && !hasDashboardData"
      class="text-center py-12 bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700">
      <p class="text-gray-600 dark:text-gray-300">Aún no hay materiales subidos en el portal.</p>
    </div>

    <div v-else class="grid grid-cols-1 lg:grid-cols-5 gap-6">
      <!-- Materiales por materia -->
      <section class="lg:col-span-3 bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 shadow-sm p-6" aria-labelledby="titulo-materias">
        <h2 id="titulo-materias" class="text-lg font-semibold text-gray-900 dark:text-gray-100">Materiales por materia</h2>
        <ul v-if="dashboardLoading" class="mt-5 space-y-4" aria-hidden="true">
          <li v-for="n in 4" :key="n" class="h-6 rounded bg-gray-100 dark:bg-gray-700 animate-pulse"></li>
        </ul>
        <ul v-else class="mt-5 space-y-4">
          <li v-for="fila in materiasVisibles" :key="fila.materia">
            <div class="flex items-baseline justify-between text-sm">
              <span class="text-gray-700 dark:text-gray-200 truncate pr-4">{{ fila.materia }}</span>
              <span class="font-semibold text-gray-900 dark:text-gray-100">{{ fila.total }}</span>
            </div>
            <div class="mt-1.5 h-2 rounded-full bg-gray-100 dark:bg-gray-700 overflow-hidden"
              role="progressbar" :aria-valuenow="fila.total" aria-valuemin="0" :aria-valuemax="materiasOrdenadas[0]?.total" :aria-label="fila.materia">
              <div class="barra h-full rounded-full bg-indigo-500" :style="{ width: `${fila.porcentaje}%` }"></div>
            </div>
          </li>
        </ul>
        <p v-if="!dashboardLoading && materiasOrdenadas.length > MAX_MATERIAS" class="mt-4 text-xs text-gray-500 dark:text-gray-400">
          Y {{ materiasOrdenadas.length - MAX_MATERIAS }} materias más.
        </p>
      </section>

      <!-- Alumnos más activos -->
      <section class="lg:col-span-2 bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 shadow-sm p-6" aria-labelledby="titulo-alumnos">
        <h2 id="titulo-alumnos" class="text-lg font-semibold text-gray-900 dark:text-gray-100">Alumnos más activos</h2>
        <ol v-if="dashboardLoading" class="mt-5 space-y-3" aria-hidden="true">
          <li v-for="n in 5" :key="n" class="h-10 rounded bg-gray-100 dark:bg-gray-700 animate-pulse"></li>
        </ol>
        <ol v-else class="mt-5 divide-y divide-gray-100 dark:divide-gray-700">
          <li v-for="(alumno, i) in dashboardTopStudents" :key="alumno.alumnoId" class="flex items-center gap-3 py-3">
            <span class="w-7 h-7 flex items-center justify-center rounded-full text-xs font-semibold"
              :class="i === 0 ? 'bg-amber-100 text-amber-800' : 'bg-gray-100 text-gray-600 dark:bg-gray-700 dark:text-gray-200'">{{ i + 1 }}</span>
            <div class="min-w-0 flex-1">
              <p class="text-sm font-medium text-gray-900 dark:text-gray-100 truncate">{{ nombreAlumno(alumno) }}</p>
              <p v-if="!alumno.nombre" class="text-xs text-gray-400 truncate">UID {{ alumno.alumnoId.slice(0, 7) }}…</p>
            </div>
            <span class="text-sm text-gray-600 dark:text-gray-300 whitespace-nowrap">
              {{ alumno.total }} {{ alumno.total === 1 ? 'material' : 'materiales' }}
            </span>
          </li>
        </ol>
      </section>
    </div>
    </template>
  </div>
</template>

<script setup lang="ts">
import { computed, watch } from 'vue';
import { storeToRefs } from 'pinia';
import { RouterLink } from 'vue-router';
import { useModerationStore } from '@/stores/moderationStore';
import type { TopStudent } from '@/stores/moderationStore';
import { useProfileStore } from '@/stores/profileStore';
import { useAuthStore3 } from '@/stores/authStore3';

defineOptions({ inheritAttrs: false });
defineProps<{ role?: 'teacher' | 'student' }>();

const RUTA_MODERACION = '/teachers/moderate-materials-teachers';
const MAX_MATERIAS = 8;

// ═════════ STORES ═════════
const authStore3 = useAuthStore3();
const moderationStore = useModerationStore();
const profileStore = useProfileStore();

const { uid_auth } = storeToRefs(authStore3);
const { profile, fullName } = storeToRefs(profileStore);
// Antes se desestructuraba `isLoading`, que no existe en el store (undefined).
const {
  dashboardTotalStudents,
  dashboardTotalMaterials,
  dashboardTopStudents,
  dashboardLoading,
  moderationErrorMessage,
  materiasOrdenadas,
  hasDashboardData,
  countStatistics,
} = storeToRefs(moderationStore);

// ═════════ COMPUTED ═════════
const nombreProfesor = computed(() => fullName.value || 'Profesor');

// Solo la primera letra en mayúscula ("Lunes, 7 de diciembre de 2026").
const hoy = (() => {
  const t = new Intl.DateTimeFormat('es-MX', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }).format(new Date());
  return t.charAt(0).toUpperCase() + t.slice(1);
})();

const materiasVisibles = computed(() => materiasOrdenadas.value.slice(0, MAX_MATERIAS));

const kpis = computed(() => [
  { key: 'alumnos', titulo: 'Alumnos participantes', valor: dashboardTotalStudents.value, nota: 'Con al menos un material subido',
    iconBg: 'bg-blue-50 dark:bg-blue-900/40', icon: 'text-blue-600 dark:text-blue-300', enlace: null,
    path: 'M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197M13 7a4 4 0 11-8 0 4 4 0 018 0z' },
  { key: 'materiales', titulo: 'Materiales subidos', valor: dashboardTotalMaterials.value, nota: 'En todo el portal',
    iconBg: 'bg-indigo-50 dark:bg-indigo-900/40', icon: 'text-indigo-600 dark:text-indigo-300', enlace: null,
    path: 'M7 21h10a2 2 0 002-2V9.414a1 1 0 00-.293-.707l-5.414-5.414A1 1 0 0012.586 3H7a2 2 0 00-2 2v14a2 2 0 002 2z' },
  { key: 'pendientes', titulo: 'Pendientes por moderar', valor: countStatistics.value.pendientes, nota: '',
    iconBg: 'bg-amber-50 dark:bg-amber-900/40', icon: 'text-amber-600 dark:text-amber-300',
    enlace: countStatistics.value.pendientes > 0 ? RUTA_MODERACION : null,
    path: 'M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z' },
  { key: 'aprobados', titulo: 'Aprobados', valor: countStatistics.value.aprobados, nota: `${countStatistics.value.rechazados} rechazados`,
    iconBg: 'bg-green-50 dark:bg-green-900/40', icon: 'text-green-600 dark:text-green-300', enlace: null,
    path: 'M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z' },
]);

// Antes: `{ uid.slice(0,7)}` (una llave → texto literal) y `{{cantidad}}` (variable inexistente).
function nombreAlumno(alumno: TopStudent): string {
  return alumno.nombre ?? 'Alumno sin nombre registrado';
}

// ═════════ CARGA ═════════
function cargar(): void {
  moderationStore.loadDashboardStats();
}

watch(uid_auth, (uid) => {
  if (uid) cargar();
}, { immediate: true });
</script>

<style scoped>
/* Animación de entrada del nombre. Antes: cubic-bezier con 3 valores → shorthand inválido, no animaba. */
@keyframes teacherSequence {
  0%   { transform: rotate(0deg)   translateY(0)     translateX(0);     clip-path: inset(0 0 0% 0); }
  18%  { transform: rotate(360deg) translateY(0)     translateX(0);     clip-path: inset(0 0 0% 0); }
  32%  { transform: rotate(360deg) translateY(18px)  translateX(0);     clip-path: inset(0 0 0% 0); }
  46%  { transform: rotate(360deg) translateY(-12px) translateX(0);     clip-path: inset(0 0 0% 0); }
  68%  { transform: rotate(360deg) translateY(0)     translateX(0);     clip-path: inset(0 0 50% 0); }
  82%  { transform: rotate(0deg)   translateY(-28px) translateX(-80px); clip-path: inset(0 0 50% 0); }
  100% { transform: rotate(0deg)   translateY(0)     translateX(0);     clip-path: inset(0 0 0% 0); }
}

.teacher-name-anim {
  display: inline-block;
  animation: teacherSequence 3.2s cubic-bezier(0.4, 0, 0.2, 1) 0.6s both;
}

.barra { transition: width 0.6s cubic-bezier(0.4, 0, 0.2, 1); }

@media (prefers-reduced-motion: reduce) {
  .teacher-name-anim { animation: none; }
  .barra { transition: none; }
}
</style>