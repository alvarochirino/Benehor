import type { Benehor, Doc } from '../api/tipos';
import { diasDesde } from '../formato';

/** Obra: valor ganado, estados y validaciones. Igual que avance.js, fiscal.js y planillas.js de la web. */
export function evm(v: Doc<'avance'>, b?: Benehor) {
  const p = b?.paq.find(x => x.id === v.id),
    BAC = v.contrato || (p?.b ?? 0) * 1e6;
  if (!v.prog || !BAC) return null;
  const EV = (BAC * v.fis) / 100,
    PV = (BAC * v.prog) / 100,
    AC = v.costo ?? 0;
  return { BAC, EV, PV, AC, spi: EV / PV, cpi: AC ? EV / AC : null, eac: AC && EV ? (BAC * AC) / EV : BAC };
}
/** Línea base de la obra dura de Fase 1B. */
export const BASE_1B = 32.4e6;

export const nombrePaquete = (id: string, b?: Benehor) =>
  id === 'OP' ? 'Operación permanente de Benehor' : (b?.paq.find(p => p.id === id)?.n ?? id);
export const porCertificar = (v: Doc<'avance'>) => !v.cert && v.estado !== 'Observado';
export const estadoAvance = (v: Doc<'avance'>) => (v.cert ? 'Certificado' : v.estado || 'Por certificar');
export const estadoObservacion = (x: Doc<'inspec'>) => (x.estado !== 'Cerrada' && x.lim && diasDesde(x.lim) > 0 ? 'Vencida' : x.estado);
export const hayCritica = (L: Doc<'inspec'>[], paq: string) => L.some(x => x.paq === paq && x.sev === 'Crítica' && x.estado !== 'Cerrada');

export const CAMPOS_EMPLEO: [string, string][] = [
  ['tot', 'Personas que trabajaron'],
  ['loc', 'De Sarteneja'],
  ['cor', 'Del resto de Corozal'],
  ['muj', 'Mujeres'],
  ['jov', 'Jóvenes de 18 a 29 años'],
  ['cap', 'Recibieron capacitación'],
  ['hh', 'Horas trabajadas'],
  ['pla', 'Pagado a trabajadores (US$)']
];
export const errorEmpleo = (d: Record<string, number>) =>
  !(d.tot > 0)
    ? 'Indique cuántas personas trabajaron.'
    : d.loc + d.cor > d.tot
      ? 'Sarteneja más el resto de Corozal no puede superar el total.'
      : ['muj', 'jov', 'cap'].some(k => d[k] > d.tot)
        ? 'Mujeres, jóvenes y capacitadas no pueden superar el total.'
        : null;

export const esEnlace = (u?: string) => !u || /^https:\/\//.test(u);
export const PIDE_ENLACE = 'El enlace debe empezar con https://';
