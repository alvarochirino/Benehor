import type { Doc } from '../api/tipos';
import { mesActual, suma } from '../formato';

/** Monitoreo MRV: igual que frontend/js/modulos/clima/mrv.js. fr = frecuencia en meses · s = signo en el balance de CO₂e. */
export interface Indicador {
  k: string;
  n: string;
  u: string;
  fr: number;
  s?: 1 | -1;
  d?: number;
  mn?: number;
  ev: string;
}
export const INDICADORES: Indicador[] = [
  { k: 'sol', n: 'Energía solar generada', u: 'kWh', fr: 1, s: -1, ev: 'Lectura de inversores' },
  { k: 'red', n: 'Energía comprada a la red', u: 'kWh', fr: 1, s: 1, ev: 'Factura de BEL' },
  { k: 'die', n: 'Diésel consumido', u: 'L', fr: 1, s: 1, ev: 'Facturas de combustible' },
  { k: 'agp', n: 'Agua producida', u: 'm³', fr: 1, ev: 'Macromedidor de planta' },
  { k: 'reu', n: 'Agua reutilizada', u: 'm³', fr: 1, ev: 'Medidor de riego' },
  { k: 'res', n: 'Residuos desviados del vertedero', u: 'kg', fr: 1, ev: 'Tiques de pesaje' },
  { k: 'man', n: 'Manglar restaurado', u: 'ha', fr: 3, d: 2, ev: 'Parcelas y foto georreferenciada' },
  { k: 'oxi', n: 'Oxígeno disuelto en canales', u: 'mg/L', fr: 1, d: 1, mn: 5, ev: 'Informe de sonda o laboratorio' }
];
/** Diésel: 2,68 kg/L (valor por defecto del IPCC). Red: 0,30 kg/kWh es un valor de trabajo; falta el oficial de Belice. */
const FACTOR: Record<string, number> = { die: 0.00268, sol: 0.0003, red: 0.0003 };

/** Meses de atraso; null si nunca se midió. */
export function atraso(i: Indicador, M: Doc<'mrv'>[]) {
  const u = M.filter(m => m.ind === i.k)
    .map(m => m.per)
    .sort()
    .at(-1);
  if (!u) return null;
  const [a, b] = u.split('-').map(Number),
    [y, m] = mesActual().split('-').map(Number);
  return (y - a) * 12 + m - b - i.fr;
}
export const atrasados = (M: Doc<'mrv'>[]) =>
  M.length
    ? INDICADORES.filter(i => {
        const a = atraso(i, M);
        return a === null || a > 0;
      })
    : [];
export function respaldo(m: Doc<'mrv'>, E: Doc<'evidencias'>[]) {
  const e = m.ev ? E.find(x => x.id === m.ev) : null;
  return !e ? 'Sin respaldo' : e.estado === 'Verificada' ? 'Con respaldo' : 'Respaldo por revisar';
}
export const toneladas = (k: string, M: Doc<'mrv'>[]) =>
  suma(
    M.filter(m => m.ind === k),
    m => m.v
  ) * FACTOR[k];

export const CONDICIONES_CARBONO: [string, string][] = [
  ['K1', 'Línea base documentada y vigente'],
  ['K2', 'Adicionalidad demostrada'],
  ['K3', 'Metodología aplicable del estándar elegido'],
  ['K4', 'Permanencia (manglar) y reserva de riesgo'],
  ['K5', 'Fugas evaluadas'],
  ['K6', 'Elegibilidad del mecanismo y posición de Belice'],
  ['K7', 'Verificación por tercero']
];
export const TIPOS_EVIDENCIA = ['Energía', 'Agua', 'Manglar y costa', 'Residuos', 'Empleo local', 'Calidad de canal', 'Obra'];
