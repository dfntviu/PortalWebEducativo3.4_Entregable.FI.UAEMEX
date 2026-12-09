/**
 * @util fileUtils
 * @description Funciones puras para presentar tamaños de archivo.
 * No usa reactividad: por eso vive en /utils y NO lleva prefijo `use`
 * (el prefijo `use` se reserva para composables con estado/ciclo de vida).
 */

/** Tamaño en bytes tal como puede llegar desde Firestore. */
export type ByteSize = number | string | null | undefined;

const KB = 1024;
const MB = KB * 1024;
const GB = MB * 1024;

/**
 * Normaliza cualquier valor recibido a un número de bytes válido.
 * Devuelve `null` cuando el dato no existe o no es interpretable,
 * para distinguir "sin dato" (null) de "archivo vacío" (0).
 */
export function toBytes(value: ByteSize): number | null {
  if (value === null || value === undefined || value === '') return null;
  const n = Number(value);
  return Number.isFinite(n) && n >= 0 ? n : null;
}

/**
 * Formatea bytes a una etiqueta legible: B, KB, MB o GB.
 *  - null/undefined/no numérico -> '—'  (sin dato)
 *  - 0                          -> '0 B'
 */
export function formatFileSize(value: ByteSize): string {
  const bytes = toBytes(value);
  if (bytes === null) return '—';
  if (bytes < KB) return `${bytes} B`;
  if (bytes < MB) return `${(bytes / KB).toFixed(1)} KB`;
  if (bytes < GB) return `${(bytes / MB).toFixed(2)} MB`;
  return `${(bytes / GB).toFixed(2)} GB`;
}

/**
 * Suma los tamaños conocidos de una lista.
 * `known` indica cuántos elementos sí tenían tamaño, para que la vista
 * pueda advertir cuando el total es parcial.
 */
export function sumFileSizes<T extends { size?: ByteSize }>(
  items: readonly T[],
): { total: number; known: number } {
  return items.reduce(
    (acc, item) => {
      const bytes = toBytes(item.size);
      if (bytes === null) return acc;
      return { total: acc.total + bytes, known: acc.known + 1 };
    },
    { total: 0, known: 0 },
  );
}