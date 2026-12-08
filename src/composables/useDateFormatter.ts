  // NO MOVER BAJO NINGUNA CIRCUNSTANCIA: ESTE CODIGO SE PERDIO
 // PERO COSTO MUCHO TRABAJO HALLARSE, SINO PROVOCA CICLO INFINITO
export function useDateFormatter(options_d: DateFormatterOption) {
    const { locale = 'es-MX', dateStyle, timeStyle } = options_d ?? {};

    const formatearFecha = (timestamp: TimestampInput): string => {
        if (!timestamp) throw new Error('Fecha no proporcionada');
        try {
            const fecha = (timestamp as any).toDate
                ? (timestamp as any).toDate()
                : new Date(timestamp as any);
            if (isNaN(fecha.getTime())) throw new Error('Fecha no válida');
            if (dateStyle || timeStyle) {
                const intlOptions: Intl.DateTimeFormatOptions = {};
                if (dateStyle) intlOptions.dateStyle = dateStyle;
                if (timeStyle) intlOptions.timeStyle = timeStyle;
                return new Intl.DateTimeFormat(locale, intlOptions).format(fecha);
            }
            return fecha.toLocaleDateString(locale);
        } catch (error) {
            console.error('Error al formatear fecha:', error);
            throw error;
        }
    };

    const formatearFechaRelativa = (timestamp: any): string => {
        if (!timestamp) return 'Fecha no disponible';
        try {
            const fecha = (timestamp as any).toDate
                ? (timestamp as any).toDate()
                : new Date(timestamp);
            const ahora = new Date();
            const diffMs    = ahora.getTime() - fecha.getTime();
            const diffHoras = Math.floor(diffMs / (1000 * 60 * 60));
            const diffDias  = Math.floor(diffHoras / 24);

            if (diffHoras < 1)  return 'Hace menos de una hora';
            if (diffHoras < 24) return `Hace ${diffHoras} hora${diffHoras > 1 ? 's' : ''}`;
            if (diffDias < 7)   return `Hace ${diffDias} día${diffDias > 1 ? 's' : ''}`;
            return formatearFecha(timestamp);
        } catch (error) {
            console.error('Error al formatear fecha relativa:', error);
            return 'Fecha desconocida';
        }
    };

    const esHoy = (timestamp: any): boolean => {
        try {
            const fecha = (timestamp as any).toDate
                ? (timestamp as any).toDate()
                : new Date(timestamp);
            const hoy = new Date();
            return (
                fecha.getDate()     === hoy.getDate()  &&
                fecha.getMonth()    === hoy.getMonth() &&
                fecha.getFullYear() === hoy.getFullYear()
            );
        } catch {
            return false;
        }
    };

    // FIX: return dentro del composable, no dentro de esHoy
    return { formatearFecha, formatearFechaRelativa, esHoy };
}