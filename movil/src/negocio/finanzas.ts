import type { Benehor, Doc } from '../api/tipos';
import { suma } from '../formato';

/** Fideicomiso, Fase 1A, cotizaciones y salida de socios: igual que los módulos de finanzas de la web. */
export const TRAMOS_SALIDA: [string, number, string][] = [
  ['S1', 0.2, 'Primer desembolso del crédito puente (H1)'],
  ['S2', 0.3, 'Cierre de créditos de Fase 1 y repago del puente (H2)'],
  ['S3', 0.5, 'Trimestral desde el primer flujo distribuible']
];
export const UNIDAD_SALIDA = 300_000;
export const pagadoSalida = (s: Doc<'salidas'>) => suma(s.pagos ?? [], p => p.m);
export const FUENTES_SALIDA = ['Nuevo inversionista (C8)', 'Porción autorizada del puente', 'Capital nuevo aprobado', 'Flujo distribuible'];

export const ejecutado = (M: Doc<'movs'>[], partida: string, t: string) =>
  suma(
    M.filter(m => m.p === partida && m.t === t),
    m => m.m
  );
export const TIPO_MOV: [string, string][] = [
  ['comp', 'Compromiso'],
  ['gasto', 'Gasto'],
  ['pago', 'Pago']
];
export const cuentasQuePagan = (b?: Benehor) => (b?.ctas ?? []).filter(c => /C2|C3|C4|C6|C7|C9/.test(c[0]));

/** Puntaje de constructora: experiencia 25, solidez 20, precio 30, capacidad 15, contenido local 5, ESG 5. Mínimo 70. */
export const CRITERIOS: ['exp' | 'sol' | 'cap' | 'loc' | 'esg', string, number][] = [
  ['exp', 'Experiencia comparable', 25],
  ['sol', 'Solidez financiera', 20],
  ['cap', 'Capacidad y plazo', 15],
  ['loc', 'Contenido local', 5],
  ['esg', 'Sostenibilidad y ESG', 5]
];
export const puntaje = (q: Doc<'cotiza'>, L: Doc<'cotiza'>[]) =>
  suma(CRITERIOS, ([k, , w]) => ((q[k] ?? 0) / 100) * w) + (30 * Math.min(...L.map(x => x.monto))) / q.monto;
