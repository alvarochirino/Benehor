// Presupuesto de Fase 1A, fideicomiso y salida de socios.
import { reglaNegocio, invalido } from '../servicios/errores.js';
import { DATOS, num, texto, bloquear } from './comunes.js';

const G1 = DATOS.verif.filter(v => v.g === 'G1').map(v => v.id);
const TRAMOS = { S1: 0.2, S2: 0.3, S3: 0.5 },
  UNIDAD = 300_000;

/** Anular un movimiento no puede dejar gasto sin compromiso ni pago sin gasto. */
export async function anularMov(db, m) {
  await bloquear(db, 'movs:' + m.p);
  const suma = async t => (await db.query('SELECT COALESCE(sum(monto),0) s FROM operacion.movs WHERE partida=$1 AND tipo=$2', [m.p, t])).rows[0].s;
  const siguiente = { comp: 'gasto', gasto: 'pago' }[m.t];
  if (siguiente && (await suma(m.t)) - m.m < (await suma(siguiente)) - 0.01) throw reglaNegocio('No se puede anular: hay registros posteriores que dependen de este monto.');
}

export const finanzas = {
  /** Compromiso → gasto → pago, sin superar el presupuesto de la partida. */
  async movs(doc, id, db) {
    if (!['comp', 'gasto', 'pago'].includes(doc.t)) throw invalido('Tipo de movimiento no válido (comp, gasto o pago).');
    if (!num(doc.m) || doc.m <= 0) throw reglaNegocio('Ingrese un monto mayor que cero.');
    const p = DATOS.f1a.find(x => x[0] === doc.p);
    if (!p) throw reglaNegocio(`La partida ${doc.p} no existe en el presupuesto de Fase 1A.`);
    await bloquear(db, 'movs:' + doc.p);
    const e = (
      await db.query(
        `SELECT COALESCE(sum(monto) FILTER (WHERE tipo='comp'),0) comp, COALESCE(sum(monto) FILTER (WHERE tipo='gasto'),0) gasto,
        COALESCE(sum(monto) FILTER (WHERE tipo='pago'),0) pago FROM operacion.movs WHERE partida=$1 AND id<>$2`,
        [doc.p, id]
      )
    ).rows[0];
    if (doc.t === 'comp' && e.comp + doc.m > p[2] + 0.01)
      throw reglaNegocio('El compromiso supera el presupuesto de la partida. Se requiere una reformulación aprobada.');
    if (doc.t === 'gasto' && e.gasto + doc.m > e.comp + 0.01) throw reglaNegocio('El gasto supera lo comprometido.');
    if (doc.t === 'pago' && e.pago + doc.m > e.gasto + 0.01) throw reglaNegocio('El pago supera el gasto registrado.');
  },

  async desemb(doc, _id, db, _u, prev) {
    const paquete = DATOS.pdoc[doc.tipo];
    if (!paquete) throw invalido('Tipo de desembolso no válido.');
    if (!num(doc.m) || doc.m <= 0 || !texto(doc.ben)) throw reglaNegocio('Faltan el beneficiario o el monto.');
    if (doc.tipo === 'Distribución a socios' && doc.cta !== 'C9') throw reglaNegocio('Las distribuciones solo salen de la cuenta C9.');
    if (['Pagado', 'Rechazado'].includes(prev?.estado)) throw reglaNegocio(`El desembolso ya está ${prev.estado.toLowerCase()}.`);
    if (doc.cta === 'C3' && doc.estado !== 'Rechazado') {
      const n = (await db.query(`SELECT count(*)::int n FROM operacion.verif WHERE estado='Verificado' AND id = ANY($1)`, [G1])).rows[0].n;
      if (n < G1.length) throw reglaNegocio('La cuenta C3 está bloqueada hasta cerrar la puerta G1 (cláusula 16.4).');
    }
    if (['Aprobado', 'Pagado'].includes(doc.estado)) {
      const faltan = paquete.length - new Set(doc.docs || []).size;
      if (faltan > 0) throw reglaNegocio(`Faltan ${faltan} documentos: no se puede aprobar ni pagar.`);
      if (doc.m > 100_000 && !texto(doc.com)) throw reglaNegocio('Los pagos sobre US$ 100.000 exigen acta del Comité.');
      if (doc.estado === 'Pagado' && prev?.estado !== 'Aprobado') throw reglaNegocio('Primero debe quedar aprobado.');
    }
  },

  /** US$ 300.000 por unidad, en tres tramos: 20%, 30% y 50%. */
  salidas(doc) {
    const pagos = Array.isArray(doc.pagos) ? doc.pagos : [];
    if (!texto(doc.nombre) || !num(doc.un) || doc.un <= 0) throw invalido('Faltan el socio o las unidades.');
    if (pagos.length && !doc.kyc) throw reglaNegocio('No se puede pagar sin verificar al beneficiario final (cláusula 5.1).');
    if (pagos.some(p => String(p.fu).startsWith('Porción') && (!p.aut || p.t !== 'S1')))
      throw reglaNegocio('El puente solo puede pagar el tramo S1 y con autorización escrita del prestamista (cláusula 18.3).');
    for (const [t, f] of Object.entries(TRAMOS))
      if (pagos.filter(x => x.t === t).reduce((s, x) => s + Number(x.m), 0) > doc.un * UNIDAD * f + 0.01)
        throw reglaNegocio(`El tramo ${t} supera su tope.`);
  }
};
