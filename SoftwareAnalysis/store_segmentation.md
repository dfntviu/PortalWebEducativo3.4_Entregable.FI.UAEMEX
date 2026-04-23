---
# [Nombre del Módulo / Componente]

 **Proyecto:** Portal Educativo FI-UAEMEX  
 **Fecha:** 2025-03-25  
 **Autor:** [DanielGP]  
 **Versión:** 1.0  
 **Archivo de referencia:** `src/[ruta/al/archivo].ts`
---

## 1. Contexto / Objetivo

<!-- ¿Qué problema resuelve este módulo? ¿Por qué existe? -->

[Describir brevemente el propósito del módulo, el flujo que gestiona y qué rol tiene dentro de la arquitectura SSV.]

---

## 2. Decisiones Técnicas

### 2.1 Modelo de Estado por Bloques Semánticos

El modelo de estado se organiza en bloques semánticos claros, manteniendo acceso directo a las variables sin capas ni verbosidad innecesaria. Esto permite entender rápidamente el propósito de cada variable, facilita la depuración y evita efectos colaterales no deseados.

| Bloque | Responsabilidad |
|---|---|
| **DATA** | Variables del dominio de la aplicación (perfiles, objetos de negocio). Accesibles directamente por nombre. |
| **UI** | Estado de la interfaz: indicadores de carga, validez de componentes, estados de ejecución asíncrona. |
| **FEEDBACK** | Errores, mensajes informativos y alertas para el usuario. Aisladas para evitar sobreescrituras accidentales. |

**Principios de acceso y mantenimiento:**
- Todas las variables son accesibles directamente por nombre, sin proxies, getters innecesarios ni capas intermedias.
- Los comentarios globales actúan como guía visual indicando el bloque y propósito de cada variable, sin afectar la ejecución.

**Beneficio general:**  
Este enfoque permite iterar en proyectos reales, depurar de forma más sencilla y mantener la previsibilidad del estado. Evita el caos generado por variables con múltiples responsabilidades y facilita la escalabilidad sin sacrificar claridad ni velocidad de desarrollo.

### 2.2 [Otra decisión técnica]

<!-- Describir la decisión, alternativas descartadas y justificación. -->


## 3. Código de Referencia

### 3.1 Estructura base del store — Bloques DATA / UI / FEEDBACK

```typescript
export const use[Nombre]Store = defineStore('[nombre]', () => {

  // =============================
  // BLOQUE: DATA
  // Dominio principal del módulo
  // =============================
  const [variableDominio] = ref<[Tipo] | null>(null)

  // =============================
  // BLOQUE: UI
  // Estado de la interfaz
  // =============================
  const isLoading = ref(false)
  const isValid   = ref(false)

  // =============================
  // BLOQUE: FEEDBACK
  // Mensajes de error e información
  // =============================
  const errorMessage   = ref<string | null>(null)
  const successMessage = ref<string | null>(null)

  // --- Acciones ---
  async function [accion]() {
    // implementación
  }

  return {
    [variableDominio],
    isLoading, isValid,
    errorMessage, successMessage,
    [accion]
  }
})
```

---

### 3.2 Ejemplo comparativo — `useMaterialStore`

#### ❌ Implementación mal diseñada

Problemas identificados:
- Nombres genéricos (`materials`, `profile`) sin prefijo de dominio — colisionan semánticamente en stores compuestos.
- `_clearError()` separado del `_startLoading()`, generando llamadas redundantes y orden de operaciones impredecible.
- Getters sin anotación de tipo de retorno explícita — dificultan el autocompletado y la validación estática.
- Métodos privados helpers (`_startLoading`, `_stopLoading`, `_clearError`) excesivos para operaciones triviales de una línea.

```typescript
import { defineStore } from 'pinia'
import { MaterialService } from '@/services/MaterialService'
import type { StudentUser } from '@/types/interf.index'

interface Material {
  id_material: string
  nombre_material: string
  fechaSubida: string
  size?: number
  status?: 'approved' | 'pending' | 'rejected'
  url?: string
  uid_alumno: string
}

interface MaterialState {
  materials: Material[]
  profile: StudentUser | null
  loading: boolean
  error: string
  message: string
}

export const useMaterialStore = defineStore('materials', {
  state: (): MaterialState => ({
    /* ======= BLOQUE DATA ======= */
    materials: [],       // Lista de materiales
    profile: null,       // Perfil del estudiante
    /* ======= BLOQUE UI ======= */
    loading: false,      // Estado de carga de acciones async
    /* ======= BLOQUE FEEDBACK ======= */
    error: '',           // Mensaje de error
    message: ''          // Mensaje informativo
  }),
  getters: {
    isLoading: (state) => state.loading,
    hasError: (state) => !!state.error,
    materialCount: (state) => state.materials.length,
    approvedMaterials: (state) => state.materials.filter(m => m.status === 'approved'),
    pendingMaterials: (state) => state.materials.filter(m => m.status === 'pending')
  },
  actions: {
    async fetchStudentMaterials(uid: string) {
      this._startLoading()
      this._clearError()
      try {
        this._validateUid(uid)
        const [materials, profile] = await Promise.all([
          MaterialService.getMaterialsByStudentId(uid),
          MaterialService.getStudentProfile(uid)
        ])
        this.materials = materials
        this.profile = profile
        this.message = 'Materiales cargados correctamente'
      } catch (error: any) {
        this._setError(error, 'Error al cargar los materiales')
        throw error
      } finally {
        this._stopLoading()
      }
    },
    async downloadMaterial(materialId: string) {
      this._clearError()
      try {
        if (!materialId?.trim()) throw new Error('ID de material inválido')
        await MaterialService.downloadMaterial(materialId)
        this.message = 'Material descargado correctamente'
      } catch (error: any) {
        this._setError(error, 'Error al descargar el material')
        throw error
      }
    },
    async refreshMaterials() {
      if (!this.profile?.uid) throw new Error('No hay perfil cargado')
      await this.fetchStudentMaterials(this.profile.uid)
    },
    clearAll() {
      this.materials = []
      this.profile = null
      this.error = ''
      this.message = ''
    },
    _startLoading() { this.loading = true },
    _stopLoading() { this.loading = false },
    _clearError() { this.error = '' },
    _setError(error: any, defaultMessage: string) {
      this.error = error?.message || defaultMessage
      console.error(`[MaterialStore]:`, error)
    },
    _validateUid(uid: string) {
      if (!uid?.trim()) throw new Error('UID requerido')
    }
  }
})
```

---

#### ✅ Implementación corregida — referencia canónica

Correcciones aplicadas:
- Nombres de variables con prefijo de dominio explícito: `studentMaterials`, `studentProfile`.
- `_startLoading()` limpia error y message internamente — punto de entrada único y predecible para cualquier acción asíncrona.
- `clearError()` y `clearMessage()` expuestos como métodos públicos independientes para control granular desde la vista.
- Getters con tipos de retorno anotados explícitamente (`boolean`, `number`, `Material[]`).
- Separadores visuales `═══` delimitan cada acción pública — lectura inmediata del contrato del store.
- `_handleError` unifica el manejo de errores con mensaje contextual en `console.error`.

```typescript
import { defineStore } from 'pinia'
import { MaterialService } from '@/services/MaterialService'
import type { StudentUser } from '@/types/interf.index'

interface Material {
  id_material: string
  nombre_material: string
  fechaSubida: string
  size?: number
  status?: 'approved' | 'pending' | 'rejected'
  url?: string
  uid_alumno: string
}

interface MaterialState {
  studentMaterials: Material[]
  studentProfile: StudentUser | null
  loading: boolean
  error: string
  message: string
}

export const useMaterialStore = defineStore('materials', {
  state: (): MaterialState => ({
    studentMaterials: [],
    studentProfile: null,
    loading: false,
    error: '',
    message: ''
  }),
  getters: {
    isLoading:         (state): boolean   => state.loading,
    hasError:          (state): boolean   => state.error !== '',
    materialCount:     (state): number    => state.studentMaterials.length,
    approvedMaterials: (state): Material[] => state.studentMaterials.filter(m => m.status === 'approved'),
    pendingMaterials:  (state): Material[] => state.studentMaterials.filter(m => m.status === 'pending')
  },
  actions: {
    // ═══════════════════════════════════════════════════════════════════
    // FETCH STUDENT MATERIALS
    // ═══════════════════════════════════════════════════════════════════
    async fetchStudentMaterials(uid: string): Promise<void> {
      this._startLoading()
      try {
        this._validateUid(uid)
        const [materials, profile] = await Promise.all([
          MaterialService.getMaterialsByStudentId(uid),
          MaterialService.getStudentProfile(uid)
        ])
        this.studentMaterials = materials
        this.studentProfile   = profile
        this.message = 'Materiales cargados correctamente'
      } catch (error: any) {
        this._handleError(error, 'Error al cargar los materiales')
        throw error
      } finally {
        this._stopLoading()
      }
    },
    // ═══════════════════════════════════════════════════════════════════
    // DOWNLOAD MATERIAL
    // ═══════════════════════════════════════════════════════════════════
    async downloadMaterial(materialId: string): Promise<void> {
      try {
        if (!materialId?.trim()) throw new Error('ID de material inválido')
        await MaterialService.downloadMaterial(materialId)
        this.message = 'Material descargado correctamente'
      } catch (error: any) {
        this._handleError(error, 'Error al descargar el material')
        throw error
      }
    },
    // ═══════════════════════════════════════════════════════════════════
    // REFRESH MATERIALS
    // ═══════════════════════════════════════════════════════════════════
    async refreshMaterials(): Promise<void> {
      if (!this.studentProfile?.uid) throw new Error('No hay perfil de estudiante cargado')
      await this.fetchStudentMaterials(this.studentProfile.uid)
    },
    // ═══════════════════════════════════════════════════════════════════
    // UTILITY METHODS
    // ═══════════════════════════════════════════════════════════════════
    clearError():   void { this.error   = '' },
    clearMessage(): void { this.message = '' },
    clearAll():     void {
      this.studentMaterials = []
      this.studentProfile   = null
      this.error   = ''
      this.message = ''
    },
    // ═══════════════════════════════════════════════════════════════════
    // PRIVATE HELPERS
    // ═══════════════════════════════════════════════════════════════════
    _startLoading(): void {
      this.loading = true
      this.error   = ''
      this.message = ''
    },
    _stopLoading(): void { this.loading = false },
    _handleError(error: any, defaultMessage: string): void {
      this.error = error?.message || defaultMessage
      console.error(`[MaterialStore] ${defaultMessage}:`, error)
    },
    _validateUid(uid: string): void {
      if (!uid?.trim()) throw new Error('UID de estudiante es requerido')
    }
  }
})
```

---

## 4. Notas / Observaciones

<!-- Cualquier consideración adicional: dependencias, limitaciones conocidas, contexto de sesión. -->

- 

---

*Plantilla generada para el Portal Educativo FI-UAEMEX.*