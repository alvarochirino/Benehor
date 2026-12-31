import type { Benehor, Colecciones, Doc, LotePlano } from '../api/tipos';

/** Lotes y plan de pagos: mismas fórmulas que frontend/js/modulos/territorio/lotes.js. */
export type Lote = LotePlano & Colecciones['lotes'];
export const ESTADO_LOTE = { disponible: 'Disponible', reservado: 'Reservado', vendido: 'Vendido', mora: 'En mora', bloqueado: 'Bloqueado' } as const;
export const COLOR_LOTE = { disponible: '#9ed0c9', reservado: '#f2c14e', vendido: '#0b7f79', mora: '#d64f24', bloqueado: '#8d9396' } as const;

export const unirLotes = (plano: LotePlano[] = [], docs: Doc<'lotes'>[] = []): Lote[] => {
  const m = new Map(docs.map(d => [Number(d.id), d]));
  return plano.map(l => {
    const { id: _, ...d } = m.get(l.n) ?? { id: '' };
    return { ...l, estado: 'disponible', ...d } as Lote;
  });
};
/** Solo los campos que se guardan (sin los del plano). */
export const soloVenta = ({ n: _n, s: _s, ac: _a, c: _c, d: _d, ...r }: Lote): Colecciones['lotes'] => r;
export const vendido = (l: Lote) => l.estado === 'vendido' || l.estado === 'mora';

export const precioLista = (l: LotePlano, b?: Benehor) => {
  const p = b?.sectores.find(s => s.id === l.s)?.pft;
  return p ? Math.round((l.ac * 43560 * p) / 50) * 50 : null;
};

export const cuota = (P: number, i: number, n: number) => (i ? (P * i) / (1 - (1 + i) ** -n) : P / n);
export const saldo = (P: number, i: number, n: number, k: number) =>
  i ? P * (1 + i) ** k - (cuota(P, i, n) * ((1 + i) ** k - 1)) / i : P - (P / n) * k;
export function plan(l: Colecciones['lotes']) {
  const precio = l.precio ?? 0,
    ini = (precio * (l.inicial ?? 0)) / 100,
    P = precio - ini,
    i = (l.tasa ?? 0) / 1200,
    n = l.nc || 1,
    k = l.pag ?? 0,
    c = cuota(P, i, n),
    contado = l.modo === 'contado';
  return { cuota: c, saldo: contado ? 0 : Math.max(0, saldo(P, i, n, k)), cobrado: contado ? precio : ini + c * k, k, n, contado };
}

export const CANALES: Record<string, [string, number]> = {
  directo: ['Web directa', 3],
  booking: ['Booking', 15],
  airbnb: ['Airbnb', 15],
  expedia: ['Expedia / Vrbo', 18],
  google: ['Google Hotel Ads', 8]
};
