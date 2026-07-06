import { TALLAS, ORDEN_TALLAS } from "../constants/tallas";

const DIMENSIONES = ['largo','cuello','pecho'];

export const ETIQUETA_DIMENSION = {
    largo: 'Largo',
    cuello: 'Cuello',
    pecho: 'Pecho',
};

function tallaParaMedida(valor, dimension){
    if(valor == null || Number.isNaN(valor) || valor <= 0) return null;

    const primera = TALLAS[0][dimension];
    const ultima = TALLAS[TALLAS.length - 1][dimension];

    if(valor < primera[0]) return {estado:'bajo'};
    if(valor > ultima[1]) return {estado:'alto'};

    for(const t of TALLAS){
        const [min, max] = t[dimension];
        if(valor >= min && valor <= max){
            return {estado:'exacto', talla: t.talla};
        }
    }

    for(let i = 0; i < TALLAS.length - 1; i++){
        const maxActual = TALLAS[i][dimension][1];
        const minSiguiente = TALLAS[i + 1][dimension][0];
        if(valor > maxActual && valor < minSiguiente){
            return {estado:'hueco', talla: TALLAS[i + 1].talla};
        }
    }

    return null;
}

export function calcularTalla(medidas = {}){
    const detalles = [];
    const candidatas = [];
    let hayFueraDeRango = false;
    let medidasIngresadas = 0;

    for(const dim of DIMENSIONES){
        const valor = medidas[dim];
        if(valor == null || Number.isNaN(valor)) continue;

        const res = tallaParaMedida(valor, dim);

        if(!res){
            medidasIngresadas--;
            continue;
        }

        if(res.estado === 'bajo' || res.estado === 'alto'){
            hayFueraDeRango = true;
            detalles.push({dimension: dim, etiqueta: ETIQUETA_DIMENSION[dim], estado: res.estado});
        } else{
            candidatas.push(res.talla);
            detalles.push({
                dimension: dim,
                etiqueta: ETIQUETA_DIMENSION[dim],
                estado: res.estado,
                talla: res.talla
            })
        }
    }

    if(medidasIngresadas === 0){
        return {recomendada: null, detalles: [], hayConflicto: false, hayFueraDeRango: false, sinDatos: true};
    }

    if(candidatas.length === 0){
        return {recomendada: null, detalles, hayConflicto: false, hayFueraDeRango, sinDatos: false};
    }

    const idxMax = candidatas.reduce(
        (max, t) => Math.max(max, ORDEN_TALLAS.indexOf(t)), -1
    );
    const recomendada = ORDEN_TALLAS[idxMax];
    const hayConflicto = candidatas.some((t) => t !== recomendada);

    return {recomendada, detalles, hayConflicto, hayFueraDeRango, sinDatos: false};
}