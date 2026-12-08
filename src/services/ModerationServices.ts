import { initializeFirebaseStorage } from '@/config/initializeFirebaseConf';
import { getAuth } from 'firebase/auth';
import {
  collection, doc, getDoc, getDocs, addDoc, updateDoc, deleteDoc,
  query, where, orderBy, limit, Timestamp, serverTimestamp, writeBatch,
  increment, getCountFromServer,
} from 'firebase/firestore';
import type { FieldValue } from 'firebase/firestore';
import type { Material, Comentario } from '@/interfaces/Profile.types';

// ===============================
//   TIPOS DEL SERVICIO
// ===============================
export type EstadoModeracion = 'pendiente' | 'aprobado' | 'rechazado';

/** Conteos por estado. El store los traduce a su propio shape. */
export interface EstadisticasModeracion {
  pendientes: number;
  aprobados: number;
  rechazados: number;
}

/**
 * Documento crudo de Students_Materials.
 * Se aceptan nombres de campo alternativos porque la vista de subida
 * (vwAdminMaterialStudent) y documentos antiguos no usan los mismos.
 */
interface MaterialFirestore {
  titulo?: string;
  materialTipo?: string;      // materia / categoría académica
  materia?: string;
  nombreAlumno?: string;
  autorNombre?: string;
  alumnoId?: string;
  autorId?: string;
  estado: EstadoModeracion;
  fechaCreacion?: Timestamp;
  fechaSubida?: Timestamp;
  fechaModeracion?: Timestamp;
  razonRechazo?: string;
  tipoArchivo?: string;       // MIME, p. ej. application/pdf
  archivoURL?: string;
  urlArchivo?: string;
  descripcion?: string;
  profesorModeradorId?: string;
  [key: string]: unknown;
}

/** Alumno con más materiales subidos (nombre null si el documento no lo guarda). */
export interface TopStudent {
  alumnoId: string;
  nombre: string | null;
  total: number;
}

/** Panorama general del portal para la bienvenida del profesor. */
export interface DashboardStats {
  totalStudents: number;              // alumnos distintos con al menos un material
  totalMaterials: number;
  porEstado: EstadisticasModeracion;
  materiaBreakdown: Record<string, number>;
  topStudents: TopStudent[];
}

interface ComentarioFirestore {
  materialId: string;
  profesorId: string;
  profesorNombre: string;
  mensaje: string;
  destacado: boolean;
  fechaCreacion: Timestamp;
  fechaActualizacion: Timestamp;
}

// ==========================
// CONFIGURACIÓN DEL SERVICIO
// ==========================
const { db } = initializeFirebaseStorage();

const COLLECTIONS = {
  Materiales: 'Students_Materials',
  Profesores: 'teacher_register',
  Comentarios: 'Comments_Moderation',
  Notificaciones: 'Notifications',
  Estadisticas: 'Moderation_Statistics',
} as const;

const ERROR_MSGS = {
  MATERIAL_NO_ENCONTRADO: 'Material no encontrado',
  MATERIAL_NO_PENDIENTE: 'El material ya fue moderado',
  COMENTARIO_NO_ENCONTRADO: 'Comentario no encontrado',
  COMENTARIO_VACIO: 'El comentario no puede estar vacío',
  ERROR_FIREBASE: 'Error al comunicarse con Firebase',
  SIN_SESION: 'No hay sesión activa. El profesor no está autenticado',
} as const;

/** Límite único de longitud de comentario (la vista lo usa vía el store). */
export const COMENTARIO_MAX_LENGTH = 1000;

export class ModerationService {
  // ===================================
  // MATERIALES PENDIENTES
  // ===================================
  /**
   * Obtiene los materiales en estado 'pendiente'.
   * Sin orderBy en servidor: Firestore EXCLUYE los documentos que no tienen el
   * campo ordenado, por eso antes la lista mostraba 4 y la estadística 5.
   * El orden se resuelve en la vista (recientes / antiguos / autor).
   */
  static async getPendientes(): Promise<Material[]> {
    try {
      const qry = query(
        collection(db, COLLECTIONS.Materiales),
        where('estado', '==', 'pendiente'),
      );
      const snapshot = await getDocs(qry);
      return snapshot.docs.map(d =>
        this.convertirFirestoreAMaterial(d.id, d.data() as MaterialFirestore),
      );
    } catch (error: any) {
      console.error('[ModerationService] Error al obtener pendientes:', error);
      throw new Error(`${ERROR_MSGS.ERROR_FIREBASE}: ${error?.message ?? 'Error desconocido'}`);
    }
  }

  static async aprobarMaterialEduc(materialId: string, alumnoId: string, razon?: string): Promise<void> {
    try {
      await this.validarMaterialPendiente(materialId);
      const profesorId = await this.obtenerIdProfesorActual();

      const batch = writeBatch(db);
      batch.update(doc(db, COLLECTIONS.Materiales, materialId), {
        estado: 'aprobado',
        fechaModeracion: serverTimestamp(),
        profesorModeradorId: profesorId,
      });
      batch.set(
        doc(db, COLLECTIONS.Estadisticas, 'global'),
        { totalAprobados: increment(1), ultimaActualizacion: serverTimestamp() },
        { merge: true },
      );
      await batch.commit();

      const mensaje = razon
        ? `Tu material ha sido aprobado. Comentario: ${razon}`
        : 'Tu material ha sido aprobado';
      await this.notificarAlumno(alumnoId, 'aprobado', materialId, mensaje);
    } catch (error: any) {
      console.error('[ModerationService] Error al aprobar material:', error);
      throw new Error(`Error al aprobar el material: ${error?.message}`);
    }
  }

  static async rechazarMaterial(materialId: string, alumnoId: string, razon?: string): Promise<void> {
    try {
      await this.validarMaterialPendiente(materialId);
      const profesorId = await this.obtenerIdProfesorActual();

      const batch = writeBatch(db);
      batch.update(doc(db, COLLECTIONS.Materiales, materialId), {
        estado: 'rechazado',
        fechaModeracion: serverTimestamp(),
        profesorModeradorId: profesorId,
        razonRechazo: razon?.trim() || 'No especificada',
      });
      batch.set(
        doc(db, COLLECTIONS.Estadisticas, 'global'),
        { totalRechazados: increment(1), ultimaActualizacion: serverTimestamp() },
        { merge: true },
      );
      await batch.commit();

      const mensaje = razon
        ? `Tu material ha sido rechazado. Razón: ${razon}`
        : 'Tu material ha sido rechazado';
      await this.notificarAlumno(alumnoId, 'rechazado', materialId, mensaje);
    } catch (error: any) {
      console.error('[ModerationService] Error al rechazar material:', error);
      throw new Error(`Error al rechazar el material: ${error?.message}`);
    }
  }

  // ================================
  // COMENTARIOS
  // ================================
  static async agregarCommentarioProff(materialId: string, mensaje: string, destacado: boolean): Promise<Comentario> {
    const texto = mensaje?.trim() ?? '';
    if (!texto) throw new Error(ERROR_MSGS.COMENTARIO_VACIO);
    if (texto.length > COMENTARIO_MAX_LENGTH) {
      throw new Error(`El comentario no puede exceder ${COMENTARIO_MAX_LENGTH} caracteres`);
    }

    try {
      const profesorId = await this.obtenerIdProfesorActual();
      const profesorNombre = await this.obtenerNombreProfesor(profesorId);
      const ahora = Timestamp.now();

      const data: ComentarioFirestore = {
        materialId, profesorId, profesorNombre,
        mensaje: texto, destacado,
        fechaCreacion: ahora, fechaActualizacion: ahora,
      };
      const ref = await addDoc(collection(db, COLLECTIONS.Comentarios), data);
      return this.convertirFirestoreAComentario(ref.id, data);
    } catch (error: any) {
      console.error('[ModerationService] Error al agregar comentario:', error);
      throw new Error(`Error al agregar comentario: ${error?.message}`);
    }
  }

  static async obtenerComentariosDeMaterial(materialId: string): Promise<Comentario[]> {
    try {
      const consulta = query(
        collection(db, COLLECTIONS.Comentarios),
        where('materialId', '==', materialId),
        orderBy('fechaCreacion', 'desc'),
      );
      const snapshot = await getDocs(consulta);
      return snapshot.docs.map(d =>
        this.convertirFirestoreAComentario(d.id, d.data() as ComentarioFirestore),
      );
    } catch (error: any) {
      console.error('[ModerationService] Error al obtener comentarios:', error);
      throw new Error(`Error al obtener comentarios: ${error?.message}`);
    }
  }

  static async actualizarComentario(comentarioId: string, nuevoMensaje: string, destacado?: boolean): Promise<void> {
    const texto = nuevoMensaje?.trim() ?? '';
    if (!texto) throw new Error(ERROR_MSGS.COMENTARIO_VACIO);

    try {
      const ref = doc(db, COLLECTIONS.Comentarios, comentarioId);
      const snap = await getDoc(ref);
      if (!snap.exists()) throw new Error(ERROR_MSGS.COMENTARIO_NO_ENCONTRADO);

      const updateData: { mensaje: string; fechaActualizacion: FieldValue; destacado?: boolean } = {
        mensaje: texto,
        fechaActualizacion: serverTimestamp(),
      };
      if (destacado !== undefined) updateData.destacado = destacado;
      await updateDoc(ref, updateData);
    } catch (error: any) {
      console.error('[ModerationService] Error al actualizar comentario:', error);
      throw new Error(`Error al actualizar comentario: ${error?.message}`);
    }
  }

  static async eliminarComentario(comentarioId: string): Promise<void> {
    try {
      const ref = doc(db, COLLECTIONS.Comentarios, comentarioId);
      const snap = await getDoc(ref);
      if (!snap.exists()) throw new Error(ERROR_MSGS.COMENTARIO_NO_ENCONTRADO);
      await deleteDoc(ref);
    } catch (error: any) {
      console.error('[ModerationService] Error al eliminar comentario:', error);
      throw new Error(`Error al eliminar comentario: ${error?.message}`); // antes: error.mensaje (undefined)
    }
  }

  // =========================
  // ESTADÍSTICAS
  // =========================
  /** Conteos en servidor (no descarga documentos, 1 lectura por consulta). */
  static async obtenerEstadisticas(): Promise<EstadisticasModeracion> {
    try {
      const ref = collection(db, COLLECTIONS.Materiales);
      const contar = (estado: EstadoModeracion) =>
        getCountFromServer(query(ref, where('estado', '==', estado))).then(s => s.data().count);

      const [pendientes, aprobados, rechazados] = await Promise.all([
        contar('pendiente'), contar('aprobado'), contar('rechazado'),
      ]);
      return { pendientes, aprobados, rechazados };
    } catch (error: any) {
      console.error('[ModerationService] Error al obtener estadísticas:', error);
      throw new Error(`Error al obtener las estadísticas: ${error?.message}`);
    }
  }

  // =========================
  // DASHBOARD (Inicio Profesores)
  // =========================
  /**
   * Una sola lectura de Students_Materials y agregación en cliente.
   * Adecuado a la escala del portal; si la colección crece a miles de
   * documentos, conviene mantener un documento de agregados con Cloud Functions.
   */
  static async getDashboardStats(): Promise<DashboardStats> {
    try {
      const snapshot = await getDocs(collection(db, COLLECTIONS.Materiales));

      const porEstado: EstadisticasModeracion = { pendientes: 0, aprobados: 0, rechazados: 0 };
      const materiaBreakdown: Record<string, number> = {};
      const alumnos = new Map<string, TopStudent>();

      snapshot.docs.forEach(d => {
        const raw = d.data() as MaterialFirestore;
        const m = this.convertirFirestoreAMaterial(d.id, raw);

        if (m.estado === 'pendiente') porEstado.pendientes++;
        else if (m.estado === 'aprobado') porEstado.aprobados++;
        else if (m.estado === 'rechazado') porEstado.rechazados++;

        materiaBreakdown[m.materia] = (materiaBreakdown[m.materia] ?? 0) + 1;

        const alumnoId = m.alumnoId || 'sin-id';
        const actual = alumnos.get(alumnoId) ?? {
          alumnoId,
          nombre: raw.nombreAlumno ?? raw.autorNombre ?? null,
          total: 0,
        };
        actual.total++;
        alumnos.set(alumnoId, actual);
      });

      const topStudents = [...alumnos.values()]
        .sort((a, b) => b.total - a.total)
        .slice(0, 5);

      return {
        totalStudents: alumnos.size,
        totalMaterials: snapshot.size,
        porEstado,
        materiaBreakdown,
        topStudents,
      };
    } catch (error: any) {
      console.error('[ModerationService] Error al obtener el resumen del portal:', error);
      throw new Error(`Error al obtener el resumen del portal: ${error?.message}`);
    }
  }

  // ===============================
  // AUXILIARES PRIVADOS
  // ===============================
  private static async notificarAlumno(
    alumnoId: string, estado: Exclude<EstadoModeracion, 'pendiente'>, materialId: string, mensaje: string,
  ): Promise<void> {
    if (!alumnoId) return;
    try {
      await addDoc(collection(db, COLLECTIONS.Notificaciones), {
        userId: alumnoId,
        tipo: 'moderacion',
        estado,
        materialId,
        mensaje,
        leida: false,
        fechaCreacion: serverTimestamp(),
      });
    } catch (error: any) {
      // La moderación ya se guardó: una notificación fallida no debe revertir el flujo.
      console.warn(`[ModerationService] Error al enviar notificación: ${error?.message}`);
    }
  }

  private static async obtenerIdProfesorActual(): Promise<string> {
    const user = getAuth().currentUser;
    if (!user) throw new Error(ERROR_MSGS.SIN_SESION);
    return user.uid;
  }

  /**
   * teacher_register guarda el perfil con id = uid y el campo `uid_teacher`
   * (ProfileTeacherService.saveTeacherProfile). Antes se buscaba where('uid', ...),
   * campo que no existe, y siempre se caía al genérico 'Profesor'.
   */
  private static async obtenerNombreProfesor(profesorId: string): Promise<string> {
    try {
      const user = getAuth().currentUser;
      if (user?.displayName) return user.displayName;

      let data: Record<string, any> | undefined;
      const porId = await getDoc(doc(db, COLLECTIONS.Profesores, profesorId));
      if (porId.exists()) {
        data = porId.data();
      } else {
        const q = query(
          collection(db, COLLECTIONS.Profesores),
          where('uid_teacher', '==', profesorId),
          limit(1),
        );
        const snapshot = await getDocs(q);
        data = snapshot.docs[0]?.data();
      }
      if (!data) return 'Profesor';
      return `${data.nombre ?? data.name ?? ''} ${data.lname ?? ''}`.trim() || 'Profesor';
    } catch (error: any) {
      console.warn('[ModerationService] No se encontró el nombre del profesor:', error?.message);
      return 'Profesor';
    }
  }

  private static convertirFirestoreAMaterial(id: string, data: MaterialFirestore): Material {
    const fecha = data.fechaCreacion ?? data.fechaSubida;
    return {
      id,
      titulo: data.titulo ?? 'Sin título',
      alumnoId: data.alumnoId ?? data.autorId ?? '',
      // Antes se asignaba autorId (UID) como nombre.
      nombreAlumno: data.nombreAlumno ?? data.autorNombre ?? 'Alumno sin nombre registrado',
      // Antes se asignaba el MIME (application/pdf) como materia.
      materia: data.materialTipo ?? data.materia ?? 'Sin categoría',
      tipoArchivo: data.tipoArchivo ?? '',
      estado: data.estado,
      fechaSubida: fecha instanceof Timestamp ? fecha.toDate() : null,
      archivoURL: data.archivoURL ?? data.urlArchivo ?? '',
      razonRechazo: data.razonRechazo ?? '',
      profesorModeradorId: data.profesorModeradorId ?? '',
      descripcion: data.descripcion ?? '',
    } as Material;
  }

  private static convertirFirestoreAComentario(id: string, data: ComentarioFirestore): Comentario {
    const aFecha = (t: unknown) => (t instanceof Timestamp ? t.toDate() : new Date());
    return {
      id,
      materialId: data.materialId,
      autorId: data.profesorId,
      autorNombre: data.profesorNombre,
      mensaje: data.mensaje,
      destacado: data.destacado,
      fechaCreacion: aFecha(data.fechaCreacion),
      fechaActualizacion: aFecha(data.fechaActualizacion),
    } as Comentario;
  }

  /** Evita moderar dos veces el mismo material (p. ej. dos profesores a la vez). */
  private static async validarMaterialPendiente(materialId: string): Promise<void> {
    const snap = await getDoc(doc(db, COLLECTIONS.Materiales, materialId));
    if (!snap.exists()) throw new Error(ERROR_MSGS.MATERIAL_NO_ENCONTRADO);
    if ((snap.data() as MaterialFirestore).estado !== 'pendiente') {
      throw new Error(ERROR_MSGS.MATERIAL_NO_PENDIENTE);
    }
  }
}

export default ModerationService;