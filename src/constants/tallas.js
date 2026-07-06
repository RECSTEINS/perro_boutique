export const TALLAS = [
    { talla: 'XS', largo: [25, 30], cuello: [22, 24], pecho: [36, 40], idealPara: 'Muy pequeños' },
    { talla: 'S',  largo: [32, 35], cuello: [30, 32], pecho: [44, 52], idealPara: 'Pequeños' },
    { talla: 'M',  largo: [39, 42], cuello: [34, 37], pecho: [54, 60], idealPara: 'Medianos' },
    { talla: 'L',  largo: [45, 49], cuello: [42, 45], pecho: [65, 67], idealPara: 'Grandes' },
    { talla: 'XL', largo: [61, 85], cuello: [52, 56], pecho: [76, 88], idealPara: 'Muy grandes' },
];

export const ORDEN_TALLAS = TALLAS.map((t) => t.talla);

export function formatearRango(rango){
    return `${rango[0]} - ${rango[1]}`;
}