<template>
  <div class="moderacion-vw-container min-h-screen bg-gray-50">
    <!-- ═════════ Encabezado + estadísticas ═════════ -->
    <header class="bg-white shadow-sm border-b border-gray-200">
      <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
        <div class="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between mb-6">
          <div>
            <h1 class="text-3xl font-bold text-gray-900">Moderación de Materiales</h1>
            <p class="mt-1 text-sm text-gray-600">Revisa los materiales educativos subidos por los estudiantes</p>
          </div>
          <button
            type="button"
            class="inline-flex items-center gap-2 self-start sm:self-auto px-4 py-2 border border-gray-300 rounded-lg bg-white text-gray-700 hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
            :disabled="loading"
            @click="handleActualizarDatos"
          >
            <svg class="w-5 h-5" :class="{ 'animate-spin': loading }" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2"
                d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
            </svg>
            Actualizar
          </button>
        </div>

        <!-- Tarjetas de estadísticas: un solo grid, generado desde datos -->
        <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <article
            v-for="card in statCards"
            :key="card.key"
            class="stat-card rounded-lg border p-4"
            :class="card.box"
          >
            <div class="flex items-center justify-between">
              <div>
                <p class="text-sm font-medium" :class="card.label">{{ card.titulo }}</p>
                <p class="mt-1 text-2xl font-bold" :class="card.value">{{ card.valor }}</p>
              </div>
              <div class="p-3 rounded-full" :class="card.iconBg">
                <svg class="w-6 h-6" :class="card.icon" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                  <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" :d="card.path" />
                </svg>
              </div>
            </div>
          </article>
        </div>
      </div>
    </header>

    <!-- ═════════ Filtros ═════════ -->
    <section class="bg-white shadow-sm border-b border-gray-200">
      <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
        <div class="flex flex-col md:flex-row gap-4">
          <div class="relative flex-1">
            <label for="filtro-busqueda" class="sr-only">Buscar material</label>
            <svg class="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400 pointer-events-none" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
            </svg>
            <input
              id="filtro-busqueda"
              v-model="filtros.search"
              type="search"
              placeholder="Buscar por título, alumno o materia"
              class="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
            />
          </div>

          <div class="w-full md:w-56">
            <label for="filtro-materia" class="sr-only">Filtrar por materia</label>
            <select
              id="filtro-materia"
              v-model="filtros.materia"
              class="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
            >
              <option value="">Todas las materias</option>
              <option v-for="materia in materiasDisponibles" :key="materia" :value="materia">{{ materia }}</option>
            </select>
          </div>

          <div class="w-full md:w-48">
            <label for="filtro-orden" class="sr-only">Ordenar</label>
            <select
              id="filtro-orden"
              v-model="filtros.order"
              class="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
            >
              <option value="recent">Más recientes</option>
              <option value="ancient">Más antiguos</option>
              <option value="author">Por autor</option>
            </select>
          </div>
        </div>
      </div>
    </section>

    <!-- ═════════ Grid de materiales + estados ═════════ -->
    <section class="py-8">
      <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div class="flex items-baseline gap-2 mb-6">
          <h2 class="text-lg font-semibold text-gray-900">Materiales pendientes</h2>
          <span class="text-sm text-gray-500">({{ materialesFiltrados.length }})</span>
        </div>

        <!-- Estado: error -->
        <div v-if="error && !loading" role="alert" class="bg-red-50 border border-red-200 rounded-lg p-4">
          <div class="flex items-start gap-3">
            <svg class="w-6 h-6 text-red-600 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
            <div class="flex-1">
              <h3 class="text-red-800 font-semibold">Error al cargar los materiales</h3>
              <p class="mt-1 text-sm text-red-700">{{ error }}</p>
              <button type="button" class="mt-3 px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors" @click="handleActualizarDatos">
                Reintentar
              </button>
            </div>
          </div>
        </div>

        <!-- Estado: carga inicial -->
        <div v-else-if="loading && pendigsMaterials.length === 0" role="status" class="flex flex-col items-center py-16">
          <svg class="animate-spin h-10 w-10 text-blue-600" fill="none" viewBox="0 0 24 24" aria-hidden="true">
            <circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4" />
            <path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
          </svg>
          <p class="mt-4 text-gray-600 font-medium">Cargando materiales…</p>
        </div>

        <!-- Estado: sin pendientes -->
        <div v-else-if="pendigsMaterials.length === 0" class="py-16 text-center">
          <svg class="mx-auto w-16 h-16 text-gray-300" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
          </svg>
          <h3 class="mt-4 text-lg font-medium text-gray-900">Sin materiales pendientes</h3>
          <p class="mt-2 text-gray-500">No hay materiales pendientes de moderación en este momento.</p>
        </div>

        <!-- Estado: filtros sin coincidencias -->
        <div v-else-if="materialesFiltrados.length === 0" class="py-16 text-center">
          <p class="text-gray-600">Ningún material coincide con los filtros.</p>
          <button type="button" class="mt-3 text-sm font-medium text-blue-600 hover:text-blue-800" @click="limpiarFiltros">
            Limpiar filtros
          </button>
        </div>

        <!-- Grid -->
        <TransitionGroup v-else name="material-list" tag="div" class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          <article
            v-for="material in materialesFiltrados"
            :key="material.id"
            role="button"
            tabindex="0"
            :aria-pressed="esMaterialSeleccionado(material.id)"
            class="material-card flex flex-col bg-white rounded-lg shadow-md hover:shadow-xl transition-all duration-300 cursor-pointer border-2 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
            :class="esMaterialSeleccionado(material.id) ? 'border-blue-500 ring-2 ring-blue-200' : 'border-gray-200'"
            @click="handleSeleccionarMaterial(material.id)"
            @keydown.enter.prevent="handleSeleccionarMaterial(material.id)"
            @keydown.space.prevent="handleSeleccionarMaterial(material.id)"
          >
            <div class="p-4 border-b border-gray-100 flex items-start justify-between gap-2">
              <div class="min-w-0">
                <h3 class="font-semibold text-gray-900 line-clamp-2">{{ material.titulo }}</h3>
                <p class="mt-1 text-sm text-gray-600 truncate">Por: {{ material.nombreAlumno }}</p>
              </div>
              <span v-if="esMaterialSeleccionado(material.id)" class="p-1.5 bg-blue-100 rounded-full flex-shrink-0">
                <svg class="w-5 h-5 text-blue-600" fill="currentColor" viewBox="0 0 20 20" aria-hidden="true">
                  <path fill-rule="evenodd" clip-rule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" />
                </svg>
              </span>
            </div>

            <dl class="p-4 space-y-3 text-sm flex-1">
              <div class="flex items-center gap-2">
                <dt class="sr-only">Materia</dt>
                <svg class="w-4 h-4 text-gray-400 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                  <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" :d="ICONOS.libro" />
                </svg>
                <dd class="text-gray-700">{{ material.materia }}</dd>
              </div>
              <div class="flex items-center gap-2">
                <dt class="sr-only">Tipo de archivo</dt>
                <svg class="w-4 h-4 text-gray-400 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                  <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" :d="ICONOS.archivo" />
                </svg>
                <dd class="text-gray-700">{{ formatearTipoArchivo(material.tipoArchivo) }}</dd>
              </div>
              <div class="flex items-center gap-2">
                <dt class="sr-only">Fecha de subida</dt>
                <svg class="w-4 h-4 text-gray-400 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                  <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" :d="ICONOS.calendario" />
                </svg>
                <dd class="text-gray-700">{{ formatearFecha(material.fechaSubida) }}</dd>
              </div>
            </dl>

            <div class="px-4 py-3 bg-gray-50 border-t border-gray-100 flex items-center justify-between rounded-b-lg">
              <span class="text-xs font-medium text-yellow-700 bg-yellow-100 px-2 py-1 rounded">Pendiente</span>
              <span class="text-xs text-gray-500">{{ textoComentarios(contarComentariosXMaterial(material.id)) }}</span>
            </div>
          </article>
        </TransitionGroup>
      </div>
    </section>

    <!-- ═════════ Panel deslizante de revisión ═════════ -->
    <Teleport to="body">
      <Transition name="slide-over">
        <div
          v-if="currentMaterial"
          class="fixed inset-0 z-[70] overflow-hidden"
          role="dialog"
          aria-modal="true"
          aria-labelledby="panel-titulo"
        >
          <div class="absolute inset-0 bg-gray-900/50" aria-hidden="true" @click="handleCerrarPanel"></div>

          <div class="panel absolute inset-y-0 right-0 w-full max-w-2xl bg-white shadow-2xl flex flex-col">
            <header class="px-6 py-4 border-b border-gray-200 bg-gray-50">
              <div class="flex items-start justify-between gap-4">
                <div class="min-w-0">
                  <h2 id="panel-titulo" class="text-xl font-bold text-gray-900">{{ currentMaterial.titulo }}</h2>
                  <p class="mt-1 text-sm text-gray-600">Subido por: {{ currentMaterial.nombreAlumno }}</p>
                </div>
                <button type="button" aria-label="Cerrar panel" class="p-2 rounded-lg hover:bg-gray-200 transition-colors" @click="handleCerrarPanel">
                  <svg class="w-6 h-6 text-gray-600" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" :d="ICONOS.cerrar" />
                  </svg>
                </button>
              </div>

              <dl class="mt-4 flex flex-wrap gap-x-6 gap-y-2 text-sm text-gray-700">
                <div class="flex items-center gap-1.5">
                  <dt class="sr-only">Materia</dt>
                  <svg class="w-4 h-4 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" :d="ICONOS.libro" />
                  </svg>
                  <dd>{{ currentMaterial.materia }}</dd>
                </div>
                <div class="flex items-center gap-1.5">
                  <dt class="sr-only">Tipo de archivo</dt>
                  <svg class="w-4 h-4 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" :d="ICONOS.archivo" />
                  </svg>
                  <dd>{{ formatearTipoArchivo(currentMaterial.tipoArchivo) }}</dd>
                </div>
                <div class="flex items-center gap-1.5">
                  <dt class="sr-only">Fecha de subida</dt>
                  <svg class="w-4 h-4 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" :d="ICONOS.calendario" />
                  </svg>
                  <dd>{{ formatearFecha(currentMaterial.fechaSubida) }}</dd>
                </div>
                <a
                  v-if="currentMaterial.archivoURL"
                  :href="currentMaterial.archivoURL"
                  target="_blank"
                  rel="noopener noreferrer"
                  class="font-medium text-blue-600 hover:text-blue-800 underline-offset-2 hover:underline"
                >Abrir archivo ↗</a>
              </dl>
              <p v-if="currentMaterial.descripcion" class="mt-3 text-sm text-gray-700 line-clamp-3">{{ currentMaterial.descripcion }}</p>
            </header>

            <!-- Comentarios del profesor -->
            <div class="flex-1 overflow-y-auto px-6 py-4">
              <section>
                <h3 class="text-lg font-semibold text-gray-900 mb-4">Comentarios de retroalimentación</h3>

                <TransitionGroup v-if="comentariosMaterialActual.length > 0" name="comentario-list" tag="ul" class="space-y-3 mb-6">
                  <li
                    v-for="comentario in comentariosMaterialActual"
                    :key="comentario.id"
                    class="p-4 rounded-lg border"
                    :class="comentario.destacado ? 'bg-yellow-50 border-yellow-300' : 'bg-white border-gray-200'"
                  >
                    <div class="flex items-start justify-between mb-2">
                      <div class="flex items-center gap-2">
                        <span class="text-sm font-medium text-gray-700">{{ comentario.autorNombre || 'Profesor' }}</span>
                        <span v-if="comentario.destacado" class="text-xs font-semibold text-yellow-700 bg-yellow-200 px-2 py-0.5 rounded">Destacado</span>
                      </div>
                      <div class="flex items-center gap-2">
                        <button type="button" title="Editar" aria-label="Editar comentario" class="text-gray-400 hover:text-blue-600 transition-colors" @click="handleEditarComentario(comentario)">
                          <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" :d="ICONOS.editar" />
                          </svg>
                        </button>
                        <button type="button" title="Eliminar" aria-label="Eliminar comentario" class="text-gray-400 hover:text-red-600 transition-colors" @click="handleEliminarComentario(comentario.id)">
                          <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" :d="ICONOS.eliminar" />
                          </svg>
                        </button>
                      </div>
                    </div>

                    <!-- Edición en línea -->
                    <div v-if="edicion.id === comentario.id">
                      <label :for="`editar-${comentario.id}`" class="sr-only">Editar comentario</label>
                      <textarea
                        :id="`editar-${comentario.id}`"
                        v-model="edicion.mensaje"
                        rows="3"
                        :maxlength="COMENTARIO_MAX_LENGTH"
                        class="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500 resize-none"
                      ></textarea>
                      <div class="mt-2 flex justify-end gap-2">
                        <button type="button" class="px-3 py-1.5 text-sm border border-gray-300 rounded-lg hover:bg-gray-50" @click="cancelarEdicion">Cancelar</button>
                        <button
                          type="button"
                          class="px-3 py-1.5 text-sm bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:bg-gray-300"
                          :disabled="!edicion.mensaje.trim() || saving"
                          @click="handleGuardarEdicion"
                        >Guardar</button>
                      </div>
                    </div>
                    <p v-else class="text-gray-800 text-sm whitespace-pre-wrap">{{ comentario.mensaje }}</p>

                    <p class="mt-2 text-xs text-gray-500">{{ formatearFecha(comentario.fechaCreacion) }}</p>
                  </li>
                </TransitionGroup>

                <div v-else class="text-center py-8">
                  <svg class="mx-auto w-12 h-12 text-gray-300" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M8 10h.01M12 10h.01M16 10h.01M9 16H5a2 2 0 01-2-2V6a2 2 0 012-2h14a2 2 0 012 2v8a2 2 0 01-2 2h-5l-5 5v-5z" />
                  </svg>
                  <p class="mt-2 text-sm text-gray-500">No hay comentarios aún.</p>
                </div>

                <form class="bg-white border border-gray-300 rounded-lg p-4" @submit.prevent="handleAgregarComentario">
                  <label for="nuevo-comentario" class="block text-sm font-semibold text-gray-700 mb-3">Agregar comentario</label>
                  <textarea
                    id="nuevo-comentario"
                    v-model="newComment.mensaje"
                    rows="4"
                    :maxlength="COMENTARIO_MAX_LENGTH"
                    placeholder="Escribe tu retroalimentación para el alumno"
                    class="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 resize-none"
                  ></textarea>
                  <p class="mt-1 text-right text-xs text-gray-400">{{ newComment.mensaje.length }}/{{ COMENTARIO_MAX_LENGTH }}</p>

                  <div class="mt-2 flex items-center justify-between gap-4">
                    <label for="comentario-destacado" class="flex items-center gap-2 cursor-pointer">
                      <input
                        id="comentario-destacado"
                        v-model="newComment.destacado"
                        type="checkbox"
                        class="w-4 h-4 text-blue-600 border-gray-300 rounded focus:ring-blue-500"
                      />
                      <span class="text-sm text-gray-700">Marcar como destacado</span>
                    </label>
                    <button
                      type="submit"
                      :disabled="!esComentarioValido || saving"
                      class="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:bg-gray-300 disabled:cursor-not-allowed transition-colors"
                    >Agregar comentario</button>
                  </div>
                </form>

                <p v-if="actionError" role="alert" class="mt-3 text-sm text-red-600">{{ actionError }}</p>
              </section>
            </div>

            <!-- Acciones de moderación -->
            <footer class="px-6 py-4 border-t border-gray-200 bg-white">
              <div class="flex gap-4">
                <button
                  type="button"
                  :disabled="saving"
                  class="flex-1 inline-flex items-center justify-center gap-2 px-6 py-3 bg-green-600 text-white font-semibold rounded-lg hover:bg-green-700 disabled:bg-gray-300 disabled:cursor-not-allowed transition-colors"
                  @click="handleAprobar"
                >
                  <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M5 13l4 4L19 7" />
                  </svg>
                  Aprobar material
                </button>
                <button
                  type="button"
                  :disabled="saving"
                  class="flex-1 inline-flex items-center justify-center gap-2 px-6 py-3 bg-red-600 text-white font-semibold rounded-lg hover:bg-red-700 disabled:bg-gray-300 disabled:cursor-not-allowed transition-colors"
                  @click="handleMostrarRechazo"
                >
                  <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" :d="ICONOS.cerrar" />
                  </svg>
                  Rechazar material
                </button>
              </div>
            </footer>
          </div>
        </div>
      </Transition>
    </Teleport>

    <!-- ═════════ Modal de rechazo ═════════ -->
    <Teleport to="body">
      <Transition name="modal">
        <div
          v-if="rejectOfModal.visible"
          class="fixed inset-0 z-[80] flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="rechazo-titulo"
        >
          <div class="absolute inset-0 bg-gray-900/75" aria-hidden="true" @click="handleCerrarModalRechazo"></div>
          <div class="relative bg-white rounded-lg shadow-2xl max-w-md w-full p-6">
            <div class="flex items-center justify-between mb-4">
              <h3 id="rechazo-titulo" class="text-xl font-bold text-gray-900">Rechazar material</h3>
              <button type="button" aria-label="Cerrar" class="text-gray-400 hover:text-gray-600 transition-colors" @click="handleCerrarModalRechazo">
                <svg class="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                  <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" :d="ICONOS.cerrar" />
                </svg>
              </button>
            </div>
            <label for="razon-rechazo" class="block text-gray-600 mb-3">
              Proporciona una razón para el rechazo. Se enviará al estudiante.
            </label>
            <textarea
              id="razon-rechazo"
              v-model="rejectOfModal.reason"
              rows="4"
              class="w-full px-3 py-2 border border-gray-300 text-gray-700 rounded-lg focus:ring-2 focus:ring-red-500 focus:border-red-500 resize-none"
            ></textarea>
            <p v-if="actionError" role="alert" class="mt-2 text-sm text-red-600">{{ actionError }}</p>
            <div class="mt-6 flex gap-3">
              <button type="button" class="flex-1 px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors" @click="handleCerrarModalRechazo">
                Cancelar
              </button>
              <button
                type="button"
                :disabled="!rejectOfModal.reason.trim() || saving"
                class="flex-1 px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 disabled:bg-gray-300 disabled:cursor-not-allowed transition-colors"
                @click="handleConfirmarRechazo"
              >Confirmar rechazo</button>
            </div>
          </div>
        </div>
      </Transition>
    </Teleport>

    <!-- ═════════ Modal de confirmación de aprobación ═════════ -->
    <Teleport to="body">
      <Transition name="modal">
        <div
          v-if="confirmationModal.visible"
          class="fixed inset-0 z-[80] flex items-center justify-center p-4"
          role="alertdialog"
          aria-modal="true"
          aria-labelledby="aprobar-titulo"
        >
          <div class="absolute inset-0 bg-gray-900/75" aria-hidden="true" @click="handleCerrarModalConfirmacion"></div>
          <div class="relative bg-white rounded-lg shadow-2xl max-w-md w-full p-6 text-center">
            <div class="mx-auto flex items-center justify-center h-12 w-12 rounded-full bg-green-100 mb-4">
              <svg class="h-6 w-6 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M5 13l4 4L19 7" />
              </svg>
            </div>
            <h3 id="aprobar-titulo" class="text-lg font-semibold text-gray-900 mb-2">¿Aprobar este material?</h3>
            <p class="text-gray-600 mb-6">El estudiante será notificado y el material quedará disponible públicamente.</p>
            <p v-if="actionError" role="alert" class="-mt-4 mb-4 text-sm text-red-600">{{ actionError }}</p>
            <div class="flex gap-3">
              <button type="button" class="flex-1 px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors" @click="handleCerrarModalConfirmacion">
                Cancelar
              </button>
              <button
                type="button"
                :disabled="saving"
                class="flex-1 px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 disabled:bg-gray-300 disabled:cursor-not-allowed transition-colors"
                @click="handleConfirmarAprobacion"
              >Sí, aprobarlo</button>
            </div>
          </div>
        </div>
      </Transition>
    </Teleport>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted, onBeforeUnmount, watch } from 'vue';
import { storeToRefs } from 'pinia';
import { useModerationStore, COMENTARIO_MAX_LENGTH } from '@/stores/moderationStore';
import type { Material, Comentario } from '@/interfaces/Profile.types';

// ═════════ STORE (única dependencia de datos de la vista) ═════════
const moderationStore = useModerationStore();

// storeToRefs mantiene reactivos state Y getters.
// Antes countStatistics se desestructuraba directo del store → copia congelada.
const {
  pendigsMaterials,
  currentMaterial,
  loading,
  saving,
  error,
  actionError,
  countStatistics,
} = storeToRefs(moderationStore);

// ═════════ ESTADO LOCAL DE UI ═════════
type Orden = 'recent' | 'ancient' | 'author';

const filtros = ref<{ search: string; materia: string; order: Orden }>({
  search: '',
  materia: '',
  order: 'recent',
});
const newComment = ref({ mensaje: '', destacado: false });
const edicion = ref<{ id: string | null; mensaje: string }>({ id: null, mensaje: '' });
const rejectOfModal = ref({ visible: false, reason: '' });
const confirmationModal = ref({ visible: false });

const ICONOS = {
  libro: 'M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253',
  archivo: 'M7 21h10a2 2 0 002-2V9.414a1 1 0 00-.293-.707l-5.414-5.414A1 1 0 0012.586 3H7a2 2 0 00-2 2v14a2 2 0 002 2z',
  calendario: 'M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z',
  cerrar: 'M6 18L18 6M6 6l12 12',
  editar: 'M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z',
  eliminar: 'M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16',
} as const;

// ═════════ COMPUTED ═════════
const statCards = computed(() => {
  const s = countStatistics.value;
  return [
    { key: 'total', titulo: 'Total', valor: s.total,
      box: 'bg-blue-50 border-blue-200', label: 'text-blue-600', value: 'text-blue-900',
      iconBg: 'bg-blue-100', icon: 'text-blue-600',
      path: 'M9 17v-2m3 2v-4m3 4v-6m2 10H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z' },
    { key: 'pendientes', titulo: 'Pendientes', valor: s.pendientes,
      box: 'bg-yellow-50 border-yellow-200', label: 'text-yellow-700', value: 'text-yellow-900',
      iconBg: 'bg-yellow-100', icon: 'text-yellow-600',
      path: 'M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z' },
    { key: 'aprobados', titulo: 'Aprobados', valor: s.aprobados,
      box: 'bg-green-50 border-green-200', label: 'text-green-700', value: 'text-green-900',
      iconBg: 'bg-green-100', icon: 'text-green-600',
      path: 'M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z' },
    { key: 'rechazados', titulo: 'Rechazados', valor: s.rechazados,
      box: 'bg-red-50 border-red-200', label: 'text-red-600', value: 'text-red-900',
      iconBg: 'bg-red-100', icon: 'text-red-600',
      path: 'M10 14l2-2m0 0l2-2m-2 2l-2-2m2 2l2 2m7-2a9 9 0 11-18 0 9 9 0 0118 0z' },
  ];
});

/** Minúsculas y sin acentos: "cognicion" encuentra "cognición". */
const normalizar = (t?: string | null) =>
  (t ?? '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLocaleLowerCase('es-MX');

const aTiempo = (f?: Date | string | null) => (f ? new Date(f).getTime() || 0 : 0);

const comparadores: Record<Orden, (a: Material, b: Material) => number> = {
  recent: (a, b) => aTiempo(b.fechaSubida) - aTiempo(a.fechaSubida),
  ancient: (a, b) => aTiempo(a.fechaSubida) - aTiempo(b.fechaSubida),
  author: (a, b) => (a.nombreAlumno ?? '').localeCompare(b.nombreAlumno ?? '', 'es-MX'),
};

const materialesFiltrados = computed<Material[]>(() => {
  const busqueda = normalizar(filtros.value.search.trim());
  const { materia, order } = filtros.value;

  return pendigsMaterials.value
    .filter(m => {
      const coincideMateria = !materia || m.materia === materia;
      const coincideBusqueda = !busqueda ||
        [m.titulo, m.nombreAlumno, m.materia].some(campo => normalizar(campo).includes(busqueda));
      return coincideMateria && coincideBusqueda;
    })
    .sort(comparadores[order]); // filter() ya devuelve copia: sort no muta el store
});

const materiasDisponibles = computed<string[]>(() =>
  [...new Set(pendigsMaterials.value.map(m => m.materia).filter(Boolean))]
    .sort((a, b) => a.localeCompare(b, 'es-MX')),
);

const comentariosMaterialActual = computed<Comentario[]>(() =>
  currentMaterial.value ? moderationStore.comentarioDeMaterial(currentMaterial.value.id) : [],
);

const esComentarioValido = computed(() => newComment.value.mensaje.trim().length > 0);

// ═════════ HANDLERS: datos ═════════
async function handleActualizarDatos(): Promise<void> {
  try {
    await moderationStore.refreshModeration();
  } catch (err) {
    console.error('[ModeracionView] Error al actualizar la información', err); // el store ya expone `error`
  }
}

function limpiarFiltros(): void {
  filtros.value.search = '';
  filtros.value.materia = '';
}

// ═════════ HANDLERS: selección / panel ═════════
function handleSeleccionarMaterial(materialId: string): void {
  if (!materialId) return;
  moderationStore.materialSelected(materialId);
  newComment.value = { mensaje: '', destacado: false };
  cancelarEdicion();
}

function handleCerrarPanel(): void {
  moderationStore.clearCurrentMaterial();
  newComment.value = { mensaje: '', destacado: false };
  cancelarEdicion();
}

function esMaterialSeleccionado(materialId: string): boolean {
  return currentMaterial.value?.id === materialId;
}

// ═════════ HANDLERS: comentarios ═════════
async function handleAgregarComentario(): Promise<void> {
  if (!currentMaterial.value || !esComentarioValido.value) return;
  try {
    await moderationStore.addComment(currentMaterial.value.id, newComment.value.mensaje, newComment.value.destacado);
    newComment.value = { mensaje: '', destacado: false };
  } catch { /* actionError ya se muestra */ }
}

function handleEditarComentario(comentario: Comentario): void {
  edicion.value = { id: comentario.id, mensaje: comentario.mensaje };
}

function cancelarEdicion(): void {
  edicion.value = { id: null, mensaje: '' };
}

async function handleGuardarEdicion(): Promise<void> {
  if (!currentMaterial.value || !edicion.value.id) return;
  try {
    await moderationStore.updateComment(edicion.value.id, currentMaterial.value.id, edicion.value.mensaje);
    cancelarEdicion();
  } catch { /* actionError ya se muestra */ }
}

async function handleEliminarComentario(comentarioId: string): Promise<void> {
  if (!currentMaterial.value) return;
  if (!confirm('¿Eliminar el comentario?')) return;
  try {
    await moderationStore.deleteComment(comentarioId, currentMaterial.value.id);
  } catch { /* actionError ya se muestra */ }
}

function textoComentarios(n: number): string {
  return `${n} ${n === 1 ? 'comentario' : 'comentarios'}`;
}

function contarComentariosXMaterial(materialId: string): number {
  return moderationStore.comentarioDeMaterial(materialId).length;
}

// ═════════ HANDLERS: moderación ═════════
function handleAprobar(): void {
  if (!currentMaterial.value) return;
  moderationStore.clearActionError();
  confirmationModal.value.visible = true;
}

async function handleConfirmarAprobacion(): Promise<void> {
  if (!currentMaterial.value) return;
  try {
    await moderationStore.approvateMaterial(currentMaterial.value.id, currentMaterial.value.alumnoId);
    handleCerrarModalConfirmacion();
    handleCerrarPanel();
  } catch { /* el modal permanece abierto mostrando actionError */ }
}

function handleMostrarRechazo(): void {
  if (!currentMaterial.value) return;
  moderationStore.clearActionError();
  rejectOfModal.value.visible = true;
}

async function handleConfirmarRechazo(): Promise<void> {
  if (!currentMaterial.value || !rejectOfModal.value.reason.trim()) return;
  try {
    await moderationStore.rejectedMaterial(
      currentMaterial.value.id,
      currentMaterial.value.alumnoId,
      rejectOfModal.value.reason.trim(),
    );
    handleCerrarModalRechazo();
    handleCerrarPanel();
  } catch { /* el modal permanece abierto mostrando actionError */ }
}

function handleCerrarModalRechazo(): void {
  rejectOfModal.value = { visible: false, reason: '' };
}

function handleCerrarModalConfirmacion(): void {
  confirmationModal.value.visible = false;
}

// ═════════ FORMATO ═════════
const TIPOS_ARCHIVO: Record<string, string> = {
  'application/pdf': 'PDF',
  'application/msword': 'DOC',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document': 'DOCX',
  'application/vnd.ms-powerpoint': 'PPT',
  'application/vnd.openxmlformats-officedocument.presentationml.presentation': 'PPTX',
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet': 'XLSX',
};

function formatearTipoArchivo(mime?: string | null): string {
  if (!mime) return 'Sin tipo';
  if (TIPOS_ARCHIVO[mime]) return TIPOS_ARCHIVO[mime];
  if (mime.startsWith('image/')) return 'Imagen';
  if (mime.startsWith('video/')) return 'Video';
  return mime.split('/').pop()?.toUpperCase() ?? mime;
}

const formatoFecha = new Intl.DateTimeFormat('es-MX', {
  year: 'numeric', month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit',
});

function formatearFecha(fecha?: Date | string | null): string {
  if (!fecha) return 'Sin fecha';
  const d = fecha instanceof Date ? fecha : new Date(fecha);
  return Number.isNaN(d.getTime()) ? 'Sin fecha' : formatoFecha.format(d);
}

// ═════════ TECLADO: Escape cierra la capa superior ═════════
function onKeydown(e: KeyboardEvent): void {
  if (e.key !== 'Escape') return;
  if (confirmationModal.value.visible) return handleCerrarModalConfirmacion();
  if (rejectOfModal.value.visible) return handleCerrarModalRechazo();
  if (currentMaterial.value) handleCerrarPanel();
}

// ═════════ CICLO DE VIDA ═════════
onMounted(() => {
  window.addEventListener('keydown', onKeydown);
  handleActualizarDatos(); // una sola carga (antes se cargaba dos veces)
});

onBeforeUnmount(() => {
  window.removeEventListener('keydown', onKeydown);
  moderationStore.clearCurrentMaterial(); // no dejar el panel abierto al volver a la vista
});

// ═════════ WATCHERS ═════════
/** Si el filtro de materia apunta a una materia que ya no existe, se resetea. */
watch(materiasDisponibles, (materias) => {
  if (filtros.value.materia && !materias.includes(filtros.value.materia)) filtros.value.materia = '';
});

/** Cierra el panel si el material abierto desaparece de pendientes (p. ej. tras "Actualizar"). */
watch(pendigsMaterials, (lista) => {
  const actual = currentMaterial.value;
  if (actual && !lista.some(m => m.id === actual.id)) handleCerrarPanel();
});
</script>

<style scoped>
/* Grid de materiales */
.material-list-enter-active,
.material-list-leave-active { transition: all 0.3s ease; }
.material-list-enter-from,
.material-list-leave-to { opacity: 0; transform: translateY(12px); }
.material-list-leave-active { position: absolute; }
.material-list-move { transition: transform 0.3s ease; }

/* Comentarios */
.comentario-list-enter-active,
.comentario-list-leave-active { transition: all 0.25s ease; }
.comentario-list-enter-from,
.comentario-list-leave-to { opacity: 0; transform: translateX(-8px); }

/* Panel deslizante */
.slide-over-enter-active,
.slide-over-leave-active { transition: opacity 0.3s ease; }
.slide-over-enter-active .panel,
.slide-over-leave-active .panel { transition: transform 0.3s ease; }
.slide-over-enter-from,
.slide-over-leave-to { opacity: 0; }
.slide-over-enter-from .panel,
.slide-over-leave-to .panel { transform: translateX(100%); }

/* Modales */
.modal-enter-active,
.modal-leave-active { transition: opacity 0.2s ease; }
.modal-enter-from,
.modal-leave-to { opacity: 0; }

@media (prefers-reduced-motion: reduce) {
  .material-list-enter-active, .material-list-leave-active, .material-list-move,
  .comentario-list-enter-active, .comentario-list-leave-active,
  .slide-over-enter-active, .slide-over-leave-active,
  .slide-over-enter-active .panel, .slide-over-leave-active .panel,
  .modal-enter-active, .modal-leave-active { transition: none; }
}
</style>