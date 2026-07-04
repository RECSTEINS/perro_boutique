export function formatPrice(cents) {
    if (cents == null) return '';
    const pesos = cents / 100;
    
    const fractionDigits = pesos % 1 === 0 ? 0 : 2;
    const formatted = pesos.toLocaleString('es-MX', {
        minimumFractionDigits: fractionDigits,
        maximumFractionDigits: 2
    });
    return `$${formatted} MXN`;
}

export function formatPriceRange(variants) {
    if (!variants || variants.length === 0) return '';
    const prices = variants.map((v) => v.price_cents);
    const min = Math.min(...prices);
    const max = Math.max(...prices);
    if (min === max) return formatPrice(min);
    return `desde ${formatPrice(min)}`;
}

export function formatDate(iso){
    if(!iso) return '—';
    return new Date(iso).toLocaleString('es-MX', {
        day: '2-digit',
        month: 'short',
        hour: '2-digit',
        minute: '2-digit'
    });
}

export function formatearExpiracion(iso){
    if(!iso) return null;
    try{
        const fecha = new Date(iso);
        return fecha.toLocaleDateString("es-MX", {
            day: "numeric",
            month: "long",
            year: "numeric",
            hour: "2-digit",
            minute: "2-digit"
        });
    } catch{
        return null;
    }
}