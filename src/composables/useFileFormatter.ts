
// @/utils/fileUtils.ts

/**
 * @composable useFileFormatter
 * @description Fachada de compatibilidad. Las vistas que ya hacen
 *   `const { formatFileSize } = useFileFormatter()`
 * siguen funcionando; la lógica real vive en '@/utils/fileUtils'.
 */
import { formatFileSize, sumFileSizes, toBytes } from '@/composables/fileUtils';
 
export function useFileFormatter() {
  return { formatFileSize, sumFileSizes, toBytes };
}

// export function useFileFormatter(bytes: number | undefined | null): string {
//   if (!bytes || bytes === 0) return '—'        // guard explícito
//   if (bytes < 1024)         return `${bytes} B`
//   if (bytes < 1_048_576)    return `${(bytes / 1024).toFixed(1)} KB`
//   return `${(bytes / 1_048_576).toFixed(2)} MB`
// }

// export function useFileFormatter() {
//     const formatFileSize = (bytes: number): string => {
//         if (bytes === 0) return '0 Bytes';
//         const k = 1024;
//         const sizes = ['bytes', 'KB', 'MB', 'GB'];
//         const i = Math.floor(Math.log(bytes) / Math.log(k));
//         return `${parseFloat((bytes / Math.pow(k, i)).toFixed(2))} ${sizes[i]}`;
//     };
//     return { formatFileSize };
// }
