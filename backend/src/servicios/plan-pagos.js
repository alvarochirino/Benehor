// =====================================================================
// Plan de pagos del lote (sistema francés). Mismas fórmulas que la web:
// funciones cuota(), saldo() y plan() de frontend/js. Si cambia una, cambie la otra.
// =====================================================================
export const r2 = n => Math.round((Number(n) + Number.EPSILON) * 100) / 100;

export const cuota = (P, i, n) => (i ? (P * i) / (1 - (1 + i) ** -n) : P / n);
export const saldo = (P, i, n, k) => (i ? P * (1 + i) ** k - (cuota(P, i, n) * ((1 + i) ** k - 1)) / i : P - (P / n) * k);

/** La cuota k vence k meses después de la venta, el mismo día del mes. */
export function vence(fecha, k) {
  const [a, m, d] = fecha.split('-').map(Number),
    t = new Date(Date.UTC(a, m - 1 + k, 1));
  const ultimo = new Date(Date.UTC(t.getUTCFullYear(), t.getUTCMonth() + 1, 0)).getUTCDate();
  t.setUTCDate(Math.min(d, ultimo));
  return t.toISOString().slice(0, 10);
}

/** lote: documento de operacion.lotes */
export function planDe(lote) {
  const precio = lote.precio || 0,
    inicial = (precio * (lote.inicial || 0)) / 100,
    P = precio - inicial;
  const i = (lote.tasa || 0) / 1200,
    n = lote.nc || 1,
    k = lote.pag || 0,
    contado = lote.modo === 'contado';
  return { precio, inicial, financiado: P, i, n, k, contado, cuota: cuota(P, i, n), saldo: contado ? 0 : Math.max(0, saldo(P, i, n, k)) };
}

/** Lo que muestra la app: condiciones, saldo y las cuotas cercanas. enRevision = número de cuota declarada y sin validar. */
export function resumenPlan(lote, enRevision = null) {
  const p = planDe(lote);
  if (p.contado || !['vendido', 'mora'].includes(lote.estado)) return { tienePlan: false, modo: lote.modo, estado: lote.estado, precio: p.precio };
  const cuotas = [];
  for (let k = Math.max(1, p.k - 3); k <= Math.min(p.n, p.k + 6); k++)
    cuotas.push({
      numero: k,
      vence: lote.fecha ? vence(lote.fecha, k) : null,
      monto: r2(p.cuota),
      estado: k <= p.k ? 'Pagado' : k === enRevision ? 'En revisión' : 'Pendiente'
    });
  return {
    tienePlan: true,
    precio: p.precio,
    inicial: r2(p.inicial),
    financiado: r2(p.financiado),
    tasaAnual: lote.tasa || 0,
    cuotasTotales: p.n,
    cuotasPagadas: p.k,
    avance: p.k / p.n,
    cuota: r2(p.cuota),
    saldoCapital: r2(p.saldo),
    proxima:
      p.k < p.n
        ? { numero: p.k + 1, vence: lote.fecha ? vence(lote.fecha, p.k + 1) : null, monto: r2(p.cuota), enRevision: enRevision === p.k + 1 }
        : null,
    cuotas
  };
}
