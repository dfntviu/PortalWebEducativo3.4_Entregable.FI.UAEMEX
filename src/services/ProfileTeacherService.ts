/**
 * @service: ProfileTeacherService
 * @description: Servicio Personalizado para operaciónes de Perfiles de Profesores
 * @features
 * - CRUD completo de perfiles
 * - Manejo opcional de Foto de Perfil
 * - Busqueda y filtrado avanzado
 * - Gest. de Archivos en Storage
 * 
 *  Uso:
 *  -  Utilizado por profileStore p/gestion de Profesores
 *  -  Delega operaciones base a BaseProfileService*/ 

import { BaseProfileService } from './BaseProfileService';
import { getStorage, ref as storageRef, uploadBytes, getDownloadURL, deleteObject } from 'firebase/storage';
import type { Profile } from '@/types/interfaces';
 
interface ProfilePhotoOptions {
  uploadPhoto: boolean;
  photoFile?: File;
  photoURL?: string;
}
 
export interface TeacherStats {
  total: number;
  withPhoto: number;
  withoutPhoto: number;
  active: number;
  bySubject: Record<string, number>;
}
 
export class ProfileTeacherService {
  private static readonly COLLECTION = 'teacher_register';
  /** Ruta única de la foto. Antes: se subía a teachers/… y se borraba de profiles/teachers/… */
  private static photoPath(uid: string): string {
    return `teachers/${uid}/profile.jpg`;
  }
 
  // ═════════ ALTA ═════════
  /**
   * Guarda el perfil del profesor con foto opcional.
   * La contraseña NO se persiste: la credencial vive solo en Firebase Auth.
   */
  static async saveTeacherProfile(data: Partial<Profile>, uid_teacher: string, photoFile?: File | null): Promise<void> {
    if (!uid_teacher) throw new Error('El UID del profesor es requerido');
 
    try {
      let photoURL = '';
      let photoCount = 0;
      if (photoFile) {
        photoURL = await this.uploadProfilePhoto(uid_teacher, photoFile);
        photoCount = 1;
      }
 
      const teacherData: Partial<Profile> = {
        role: 'teacher',
        uid_teacher,
        nombre: data.name ?? data.nombre ?? '',
        lname: data.lname ?? '',
        email: data.email ?? '',
        numCuenta: data.numCuenta ?? '',
        area: data.area ?? '',
        photoURL,
        photoCount,
        activo: true,
        updateAt: new Date(),
        createdAt: data.createdAt ?? new Date(),
      };
 
      await BaseProfileService.saveProfileRoles(this.COLLECTION, uid_teacher, teacherData);
    } catch (error: any) {
      console.error('[ProfileTeacherService] Error al guardar perfil:', error);
      throw new Error(`Error al guardar perfil de profesor: ${error?.message}`);
    }
  }
 
  // ═════════ LECTURA ═════════
  static async getTeacherById(uid: string): Promise<Profile | null> {
    try {
      return await BaseProfileService.getProfile(this.COLLECTION, uid);
    } catch (error: any) {
      console.error('[ProfileTeacherService] Error al obtener el profesor:', error);
      throw new Error(`Error al obtener el perfil del profesor: ${error?.message}`);
    }
  }
 
  static async getAllTeachers(limit?: number): Promise<Profile[]> {
    try {
      return await BaseProfileService.getAllProfiles(this.COLLECTION, limit); // antes: sin await y COLLECTION_2 (undefined)
    } catch (error: any) {
      console.error('[ProfileTeacherService] Error al obtener los profesores:', error);
      throw error;
    }
  }
 
  static async getTeacherByEmail(email: string): Promise<Profile | null> {
    try {
      return await BaseProfileService.getProfileByEmail(this.COLLECTION, email);
    } catch (error: any) {
      console.error('[ProfileTeacherService] Error en la búsqueda por email:', error);
      throw error;
    }
  }
 
  /** Búsqueda parcial por nombre completo (nombre + lname). */
  static async searchTeachersByName(searchTerm: string): Promise<Profile[]> {
    const term = searchTerm.trim().toLowerCase();
    const teachers = await this.getAllTeachers();
    if (!term) return teachers;
    return teachers.filter(t =>
      `${t.nombre ?? t.name ?? ''} ${t.lname ?? ''}`.toLowerCase().includes(term), // antes: .toLowerCase() dentro del template
    );
  }
 
  /** `area` es un string; antes se trataba como arreglo (.map) y devolvía Profile en lugar de Profile[]. */
  static async getTeachersByArea(area: string): Promise<Profile[]> {
    const term = area.trim().toLowerCase();
    const teachers = await this.getAllTeachers();
    return teachers.filter(t => (t.area ?? '').toLowerCase().includes(term));
  }
 
  /** Requerido por profileStore.loadStats() — antes no existía. */
  static async getTeacherStats(): Promise<TeacherStats> {
    const teachers = await this.getAllTeachers();
    const withPhoto = teachers.filter(t => !!t.photoURL).length;
    const bySubject: Record<string, number> = {};
    teachers.forEach(t => {
      const clave = t.area || 'Sin área';
      bySubject[clave] = (bySubject[clave] ?? 0) + 1;
    });
    return {
      total: teachers.length,
      withPhoto,
      withoutPhoto: teachers.length - withPhoto,
      active: teachers.filter(t => t.activo !== false).length,
      bySubject,
    };
  }
 
  // ═════════ ACTUALIZACIÓN ═════════
  static async updateTeacherProfile(uid: string, updates: Partial<Profile>, photoOptions?: ProfilePhotoOptions): Promise<void> {
    try {
      const updatedData: Partial<Profile> = { ...updates };
 
      if (photoOptions?.uploadPhoto && photoOptions.photoFile) {
        updatedData.photoURL = await this.uploadProfilePhoto(uid, photoOptions.photoFile); // sobrescribe la misma ruta
        updatedData.photoCount = 1;
      } else if (photoOptions?.uploadPhoto === false) {
        await this.deleteProfilePhoto(uid);
        updatedData.photoURL = '';
        updatedData.photoCount = 0;
      }
 
      updatedData.updateAt = new Date(); // antes: updateAt.updateAt → ReferenceError
      await BaseProfileService.updateProfile(this.COLLECTION, uid, updatedData);
    } catch (error: any) {
      console.error('[ProfileTeacherService] Error al actualizar el perfil:', error);
      throw new Error(`Error al actualizar profesor: ${error?.message}`);
    }
  }
 
  // ═════════ FOTO ═════════
  static async uploadProfilePhoto(uid: string, file: File): Promise<string> {
    try {
      const ref = storageRef(getStorage(), this.photoPath(uid));
      await uploadBytes(ref, file, { contentType: file.type || 'image/jpeg' });
      return await getDownloadURL(ref);
    } catch (error: any) {
      console.error('[ProfileTeacherService] Error al subir la foto:', error);
      throw new Error(`Error al subir foto de perfil: ${error?.message}`);
    }
  }
 
  static async deleteProfilePhoto(uid: string): Promise<void> {
    try {
      await deleteObject(storageRef(getStorage(), this.photoPath(uid)));
    } catch (error: any) {
      if (error?.code !== 'storage/object-not-found') {
        console.warn('[ProfileTeacherService] No se pudo eliminar la foto:', error?.message);
      }
    }
  }
 
  static async hasProfilePhoto(uid: string): Promise<boolean> {
    try {
      const profile = await this.getTeacherById(uid); // antes: sin await
      return !!profile?.photoURL;
    } catch {
      return false;
    }
  }
 
  // ═════════ BAJA ═════════
  static async deleteTeacher(uid: string): Promise<void> {
    try {
      await this.deleteProfilePhoto(uid);
      await BaseProfileService.deleteProfile(this.COLLECTION, uid);
    } catch (error: any) {
      console.error('[ProfileTeacherService] Error al desactivar el profesor:', error);
      throw error;
    }
  }
}
 
export default ProfileTeacherService;