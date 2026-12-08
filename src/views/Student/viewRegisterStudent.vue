<template>
  <div class="vista-estudiantes">
    <nav class="navegacion-paneles">
      <button class="btn-nav" type="button"> Registrar Estudiante </button>
      <button class="btn-nav" type="button"> Editar el Perfil </button>
      <!-- Disparador del modal: la vista principal decide cuándo se abre -->
      <button class="btn-nav" type="button" @click="openPasswordModal"> Cambiar Contraseña </button>
    </nav>

    <!-- =======================================
             CONTENEDOR DE PANELES
         ======================================= -->
    <Transition name="slide-fade" mode="out-in">
      <div v-if="currentPanel === 'register'" key="register" class="panel-activo">
        <RegisterStudentView />
      </div>
      <div v-else-if="currentPanel === 'edit'" key="edit" class="panel-activo">
        <ProfileStudentView />
      </div>
    </Transition>

    <!-- =====================================
           MODAL DE CAMBIO DE CONTRASEÑA
           · Abre:   openPasswordModal()  → isPasswordModalOpen = true
           · Cierra: closePasswordModal() ← @close (×, Cancelar, clic fuera, Esc)
           · Éxito:  openPasswordChangeSuccess() ← @success (también cierra)
         ===================================== -->
    <ChangePasswordModal
      :is-open="isPasswordModalOpen"
      @close="closePasswordModal"
      @success="openPasswordChangeSuccess"
    />
  </div>
</template>

<script setup lang="ts">
/**
 * FLUJO DE DESARROLLO
 * 1. El Script Base (este - vwRegisterStudent)
 * 2. RegisterStudentView → Componente de Registro
 * 3. ProfileStudentView  → Componente de Edición
 * 4. ChangePasswordModal → Comp. Modal de camb. de Passwd
 *
 * CONTROL DEL MODAL: esta vista es la ÚNICA dueña de `isPasswordModalOpen`.
 * El modal no se cierra a sí mismo: solo emite `close` / `success`
 * y aquí se decide cerrarlo con closePasswordModal().
 */
import { ref, onMounted } from 'vue';
import RegisterStudentView from '@/components/RegisterStudentView.vue';
import ProfileStudentView from '@/components/ProfileStudentView.vue';
import ChangePasswordModal from '@/components/ChangePasswordModal.vue';
import { useStudentProfileStore } from '@/stores/useStudentProfileStore.ts';

// ══════════════════════════════════════════
//  ESTADO LOCAL
// ══════════════════════════════════════════

/** Panel actual mostrado ('register' | 'edit') */
const currentPanel = ref<'register' | 'edit'>('register');

/** Estado del modal de cambio de contraseña (fuente única de verdad) */
const isPasswordModalOpen = ref(false);

// ════════════════════════════════════════
//    STORE
// ════════════════════════════════════════
const store_profile = useStudentProfileStore();

// ═════════════════════════════════════
//     LIFECYCLE HOOKS
// ═════════════════════════════════════
onMounted(async () => {
  // Antes era <header><title> dentro del template (no válido ahí)
  document.title = 'Profesor - Registrar Estudiante';

  // Intentar cargar el perfil desde localStorage al montar
  const loaded = await store_profile.loadFromLocalStorage();

  if (loaded) {
    console.log('[vwStudentRegister] Perfil cargado desde el localStorage');
  } else {
    console.log('[vwStudentRegister] No hay perfil en el localStorage, mostrando registro..');
  }
});

// ═══════════════════════════════════════
//        MÉTODOS DE NAVEGACIÓN
// ═══════════════════════════════════════

/** Cambiar el panel actual */
function changePanel(panel: 'register' | 'edit'): void {
  store_profile.clearMessages();
  currentPanel.value = panel;
  console.log(`[vwStudentRegister] El panel fue cambiado a: ${panel}`);
}

// ═══════════════════════════════════════
//        MÉTODOS DEL MODAL
// ═══════════════════════════════════════

/** Abre el modal de cambio de contraseña */
function openPasswordModal(): void {
  if (isPasswordModalOpen.value) return;
  isPasswordModalOpen.value = true;
  console.log('[vwStudentRegister] Modal de contraseña abierto');
}

/** Cierra el modal de cambio de contraseña (responde a @close del modal) */
function closePasswordModal(): void {
  if (!isPasswordModalOpen.value) return;
  isPasswordModalOpen.value = false;
  console.log('[vwStudentRegister] Modal de contraseña cerrado');
}

/** Maneja el éxito del cambio de contraseña (responde a @success del modal) */
function openPasswordChangeSuccess(): void {
  console.log('[vwStudentRegister] La contraseña fue cambiada, redirigiendo...');
  // Limpiar el estado
  store_profile.resetState();
  // Cambiar a panel de Registro
  currentPanel.value = 'register';
  // Cerrar el modal
  closePasswordModal();
}
</script>
<style scoped>
    .navegacion-paneles {
  display: flex;
  flex-wrap: wrap;
  gap: 0.5rem;
  padding: 0.5rem;
  margin-bottom: 1.25rem;
  background: var(--color-background-primary, #f3f4f6);
  border: 1px solid var(--color-border-tertiary, #e5e7eb);
  border-radius: 10px;
}
 /*nuevo */
/*.btn-nav {
  padding: 0.55rem 1rem;
  font-size: 0.875rem;
  font-weight: 500;
  color: var(--color-text-primary, #4b5563);
  background: transparent;
  border: 1px solid transparent;
  border-radius: 8px;
  cursor: pointer;
  transition: background 0.2s ease, color 0.2s ease, border-color 0.2s ease;
}*/

.btn-nav:hover {
  background: #fff;
  color: #1d4ed8;
  border-color: #bfdbfe;
}

.btn-nav:focus-visible {
  outline: none;
  box-shadow: 0 0 0 3px rgba(37, 99, 235, 0.25);
}

@media (max-width: 576px) {
  .btn-nav {
    flex: 1 1 100%;
  }
}


.vista-estudiantes {
        min-height:100vh;
        background:linear-gradient();
        padding:2rem 1rem;
    }

    .navegacion-paneles {
     display:flex;
     justify-content:center;
     gap: 1rem;
     margin-bottom:2rem;
     flex-wrap:wrap;
    }
    /** no se mueve el caracter invisible por mas que quite espacion en las tabulaciones o rescriba la clase 2 **/
    .vista-estudiantes {
        padding:2rem 1rem;
    }
    /*nuevo */
    .btn-nav {
        padding: 0.75rem 1.5rem;
        font-size:1rem;
        border:2px solid rgba(255,255,255,0.3);
        border-radius:50px;
        background-color:rgba(255, 255, 255, 0.1);
        color:white;
        cursor:pointer;
        transition: all 0.3s ease;
        backdrop-filter: blur(10px);
    }

    .btn-nav:hover {
        background-color: rgba(255,255,255,0.2);
        color:#667ea;
        border-color:white;
        box-shadow: 0 4px rgba(0,0,0,0.3);
    }

    .btn-nav.activo {
        background-color:white;
        color:#667eea;
        border-color:white;
        box-shadow:0 4px rgba(0,0,0,0.3);
    } 

    .btn-nav.activo:hover {
        transform:translateY(-2px);
    }

    .contenedor-paneles {
        max-width:800px;
        margin: 0 auto;
        position:relative;
    }

    .panel {
        width: 100%;
    }

    /*CONTENEDOR ENTRE PANELES*/
    .contenedor-paneles {
        max-width:800px;
        margin:0 auto;
        position:relative;
    }

    .panel {
        width:100%;
    }

    /*==================== Animaciones en transicion ====================*/
    .slide-fade-enter-active,
    .slide-leave-active {
        transition: all 0.4s cubic-bazier(0.4,0,0.2,1);
    }

    .slide-enter-from {
        opacity:0;
        transform:translateY(30px);
    }

    .slide-leave-to {
        opacity:0;
        transform:-30px;
    }

     /* Disenio Responsivo */
     @media(max-width:768px) {
        .vista-estudiantes{
            padding: 1rem 0.5rem;
        }
        .navegacion {
            gap: 0.5rem;
        }
        .btn-nav {
            padding:0.6rem 1rem;
            font-size:0.9rem;
        }
     }

     @media(max-width:480px) {
        .navegacion-paneles {
            flex-direction:column;
            align-items:strech;
        }
        .btn-nav{
            width:100%;
        }
     }

     /*Aplicar glaformismo en los botones*/
     .btn-nav {
        -web-kit-backdrop-filter:blur(10px);
        backdrop-filter:blur(10px);
     }

     @keyframes fadeInUp {
        from {
         opacity:1;
         transform:translateY(30px);
        }

        to {
            opacity:1;
            transform: translateY(0);
        }
     }
      /*anularon espacios por eso 5 lineas menos a StdB2*/
     .vista-estudiantes{
        animation: fadeInUp 0.6s ease-in-out;
     }
</style>