import { defineStore } from 'pinia';
import { ModerationService, COMENTARIO_MAX_LENGTH } from '@/services/ModerationServices';
import type { TopStudent } from '@/services/ModerationServices';
import type { Material, Comentario } from '@/interfaces/Profile.types';

/** Re-export: la vista no debe importar el servicio (regla SSV). */
export { COMENTARIO_MAX_LENGTH };
export type { TopStudent };

/** Fila lista para pintar en la gráfica de barras del Inicio. */
export interface MateriaResumen {
  materia: string;
  total: number;
  porcentaje: number; // 0–100 respecto a la materia con más materiales
}

// ===============================
//   TIPOS LOCALES
// ===============================
type ModerationStatus = 'aprobado' | 'rechazado' | 'pendiente';

interface ModerationStats {
  pendigsTotal: number;
  approvedsTotal: number;
  rejectedsTotal: number;
}

interface ModerationState {
  // ── DATA ───────────────────────────────
  pendigsMaterials: Material[];
  currentMaterial: Material | null;
  comments: Comentario[];
  commentsForMaterial: Record<string, Comentario[]>;
  stats: ModerationStats;
  dashboardTotalStudents: number;
  dashboardTotalMaterials: number;
  dashboardMateriaBreakdown: Record<string, number>;   // antes dashboardCarrerBreakdown
  dashboardTopStudents: TopStudent[];                  // antes dashboardMaterialsPerStudent
  // ── UI ─────────────────────────────────
  loading: boolean;   // carga de listas (spinner de página)
  saving: boolean;    // mutaciones (aprobar, rechazar, comentar)
  dashboardLoading: boolean; // Inicio Profesores (no comparte spinner con Moderación)
  // ── FEEDBACK ───────────────────────────
  error: string;              // error de carga de la lista
  actionError: string;        // error de una acción puntual
  moderationErrorMessage: string; // dashboard
}

const statsVacias = (): ModerationStats => ({ pendigsTotal: 0, approvedsTotal: 0, rejectedsTotal: 0 });

// ================================
//  STORE: useModerationStore
// ================================
export const useModerationStore = defineStore('moderation_materials', {
  state: (): ModerationState => ({
    pendigsMaterials: [],
    currentMaterial: null,
    comments: [],
    commentsForMaterial: {},
    stats: statsVacias(),
    dashboardTotalStudents: 0,
    dashboardTotalMaterials: 0,
    dashboardMateriaBreakdown: {},
    dashboardTopStudents: [],

    loading: false,
    saving: false,
    dashboardLoading: false,

    error: '',
    actionError: '',
    moderationErrorMessage: '',
  }),

  // ==============================
  //  GETTERS
  // ==============================
  getters: {
    comentariosDestacados: (state): Comentario[] => state.comments.filter(c => c.destacado),

    comentarioDeMaterial: (state) => (materialId: string): Comentario[] =>
      state.commentsForMaterial[materialId] ?? [],

    hasPending: (state): boolean => state.pendigsMaterials.length > 0,

    /** Antes: clave 'aprovados' (la vista leía 'aprobados' → vacío) y total sin aprobados. */
    countStatistics: (state) => ({
      pendientes: state.stats.pendigsTotal,
      aprobados: state.stats.approvedsTotal,
      rechazados: state.stats.rejectedsTotal,
      total: state.stats.pendigsTotal + state.stats.approvedsTotal + state.stats.rejectedsTotal,
    }),

    materialInRevition: (state): Material | null => state.currentMaterial,

    /** Materias ordenadas de mayor a menor, con porcentaje para la barra. */
    materiasOrdenadas: (state): MateriaResumen[] => {
      const filas = Object.entries(state.dashboardMateriaBreakdown)
        .map(([materia, total]) => ({ materia, total }))
        .sort((a, b) => b.total - a.total);
      const max = filas[0]?.total || 1;
      return filas.map(f => ({ ...f, porcentaje: Math.round((f.total / max) * 100) }));
    },

    hasDashboardData: (state): boolean => state.dashboardTotalMaterials > 0,
  },

  actions: {
    // ====================================
    //  ORQUESTACIÓN DE LA VISTA
    // ====================================
    /** Punto de entrada único de la vista: lista + conteos en paralelo. */
    async refreshModeration(): Promise<void> {
      await Promise.all([this.loadPendingsMaterials(), this.updateStatistics()]);
    },

    // ====================================
    //  MATERIALES PENDIENTES
    // ====================================
    async loadPendingsMaterials(): Promise<void> {
      this.loading = true;
      this.error = '';
      try {
        const pendings = await ModerationService.getPendientes();
        this.pendigsMaterials = pendings;
        this.stats.pendigsTotal = pendings.length;
        await this.loadListMaterialsOfComments(pendings);
      } catch (err: any) {
        this.error = err?.message || 'Error al obtener materiales pendientes';
        throw err;
      } finally {
        this.loading = false;
      }
    },

    materialSelected(materialId: string): void {
      const material = this.pendigsMaterials.find(m => m.id === materialId);
      this.currentMaterial = material ?? null;
      this.actionError = '';
      if (!material) console.warn(`[ModerationStore] Material ${materialId} no encontrado`);
    },

    async approvateMaterial(materialId: string, alumnoId: string, razon?: string): Promise<void> {
      this.saving = true;
      this.actionError = '';
      try {
        await ModerationService.aprobarMaterialEduc(materialId, alumnoId, razon);
        this.removeOfPendings(materialId);
        this.stats.approvedsTotal++;
      } catch (err: any) {
        this.actionError = err?.message || 'Error al aprobar material';
        throw err;
      } finally {
        this.saving = false;
      }
    },

    async rejectedMaterial(materialId: string, alumnoId: string, reason?: string): Promise<void> {
      this.saving = true;
      this.actionError = '';
      try {
        await ModerationService.rechazarMaterial(materialId, alumnoId, reason);
        this.removeOfPendings(materialId);
        this.stats.rejectedsTotal++;
      } catch (err: any) {
        this.actionError = err?.message || 'Error al rechazar material';
        throw err;
      } finally {
        this.saving = false;
      }
    },

    async changeStateModeration(
      materialId: string, alumnoId: string, newState: ModerationStatus, reason?: string,
    ): Promise<void> {
      if (newState === 'aprobado') return this.approvateMaterial(materialId, alumnoId); // antes 'aprovado'
      if (newState === 'rechazado') return this.rejectedMaterial(materialId, alumnoId, reason);
      console.warn(`[ModerationStore] Estado "${newState}" no válido para moderación`);
    },

    // =========================================
    //  COMENTARIOS
    // =========================================
    async addComment(materialId: string, mensaje: string, destacado = false): Promise<Comentario> {
      this.saving = true;
      this.actionError = '';
      try {
        const nuevo = await ModerationService.agregarCommentarioProff(materialId, mensaje, destacado);
        this.comments = [nuevo, ...this.comments];
        this.commentsForMaterial[materialId] = [nuevo, ...(this.commentsForMaterial[materialId] ?? [])];
        return nuevo;
      } catch (err: any) {
        this.actionError = err?.message || 'Error al agregar el comentario';
        throw err;
      } finally {
        this.saving = false;
      }
    },

    /** Antes: commentsForMaterial.set(...) sobre un objeto plano → TypeError silencioso. */
    async loadListMaterialsOfComments(materials: Material[]): Promise<void> {
      if (!Array.isArray(materials)) return;

      const resultados = await Promise.allSettled(
        materials.map(m => ModerationService.obtenerComentariosDeMaterial(m.id)),
      );

      const porMaterial: Record<string, Comentario[]> = {};
      resultados.forEach((r, i) => {
        if (r.status === 'fulfilled') porMaterial[materials[i].id] = r.value;
        else console.warn(`[ModerationStore] Comentarios de ${materials[i].id}:`, r.reason);
      });

      this.commentsForMaterial = porMaterial;          // reemplaza: sin duplicados al recargar
      this.comments = Object.values(porMaterial).flat();
    },

    async updateComment(commentId: string, materialId: string, newMessage: string, highlighted?: boolean): Promise<void> {
      this.saving = true;
      this.actionError = '';
      try {
        await ModerationService.actualizarComentario(commentId, newMessage, highlighted);
        const aplicar = (c: Comentario): Comentario =>
          c.id !== commentId ? c : {
            ...c,
            mensaje: newMessage.trim(),
            destacado: highlighted ?? c.destacado,
            fechaActualizacion: new Date(),
          };
        this.comments = this.comments.map(aplicar);
        this.commentsForMaterial[materialId] = (this.commentsForMaterial[materialId] ?? []).map(aplicar);
      } catch (err: any) {
        this.actionError = err?.message || 'Error al actualizar el comentario'; // antes: 'message' no definido
        throw err;
      } finally {
        this.saving = false;
      }
    },

    async deleteComment(commentId: string, materialId: string): Promise<void> {
      this.saving = true;
      this.actionError = '';
      try {
        await ModerationService.eliminarComentario(commentId);
        this.comments = this.comments.filter(c => c.id !== commentId);
        this.commentsForMaterial[materialId] = (this.commentsForMaterial[materialId] ?? [])
          .filter(c => c.id !== commentId);
      } catch (err: any) {
        this.actionError = err?.message || 'Error al eliminar el comentario';
        throw err;
      } finally {
        this.saving = false;
      }
    },

    // =========================================
    //  ESTADÍSTICAS
    // =========================================
    /** Antes: this.stats = stats con claves distintas (pendingsTotal/aprovatesTotal…) → undefined. */
    async updateStatistics(): Promise<void> {
      try {
        const { pendientes, aprobados, rechazados } = await ModerationService.obtenerEstadisticas();
        this.stats = { pendigsTotal: pendientes, approvedsTotal: aprobados, rejectedsTotal: rechazados };
      } catch (err) {
        // No bloquea la lista: las tarjetas conservan el último valor conocido.
        console.error('[ModerationStore] Error al actualizar estadísticas', err);
      }
    },

    /** @deprecated Usaba countedByStatus (comentado en el servicio). Se conserva como alias. */
    async loadModerationStats(): Promise<void> {
      await this.updateStatistics();
    },

    /**
     * Inicio Profesores. Antes llamaba a ModerationService.getDashboardStats,
     * que no existía (TypeError capturado → panel siempre vacío).
     * Reutiliza la misma lectura para refrescar las estadísticas de moderación.
     */
    async loadDashboardStats(): Promise<void> {
      this._startLoading();
      try {
        const s = await ModerationService.getDashboardStats();
        this.dashboardTotalStudents = s.totalStudents;
        this.dashboardTotalMaterials = s.totalMaterials;
        this.dashboardMateriaBreakdown = s.materiaBreakdown;
        this.dashboardTopStudents = s.topStudents;
        this.stats = {
          pendigsTotal: s.porEstado.pendientes,
          approvedsTotal: s.porEstado.aprobados,
          rejectedsTotal: s.porEstado.rechazados,
        };
      } catch (err: any) {
        this.moderationErrorMessage = err?.message || 'Error al cargar el resumen del portal';
      } finally {
        this.dashboardLoading = false;
      }
    },

    // ============================
    //  UTILIDADES INTERNAS
    // ============================
    removeOfPendings(materialId: string): void {
      this.pendigsMaterials = this.pendigsMaterials.filter(m => m.id !== materialId);
      this.stats.pendigsTotal = this.pendigsMaterials.length;
      if (this.currentMaterial?.id === materialId) this.currentMaterial = null;
    },

    clearActionError(): void {
      this.actionError = '';
    },

    clearCurrentMaterial(): void {
      this.currentMaterial = null;
      this.actionError = '';
    },

    cleanState(): void {
      this.$reset();
    },

    _startLoading(): void {
      this.dashboardLoading = true;
      this.moderationErrorMessage = '';
    },
  },
});