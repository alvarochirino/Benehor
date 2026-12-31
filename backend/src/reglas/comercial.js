// Lotes, visitas y pool de renta.
import { reglaNegocio, invalido } from '../servicios/errores.js';
import { LOTES, num, texto, bloquear } from './comunes.js';

const OCUPADO = ['reservado', 'vendido', 'mora'];

export const comercial = {
  /** id = número de lote. Sin documento, el lote está disponible. */
  lotes(doc, id, _db, _u, prev) {
    const l = LOTES.get(Number(id));
    if (!l || String(l.n) !== id) throw invalido('Ese lote no existe en el plano.');
    if (doc.fase !== undefined && !['', '1B', '2', '3'].includes(doc.fase)) throw invalido('Tramo no válido.');
    const antes = prev?.estado || 'disponible',
      ahora = doc.estado || 'disponible';
    if (!['disponible', 'bloqueado', ...OCUPADO].includes(ahora)) throw invalido('Estado de lote no válido.');
    if (OCUPADO.includes(ahora)) {
      if (texto(doc.comprador).length < 3) throw reglaNegocio('Escriba el nombre completo del comprador.');
      if (!num(doc.precio) || doc.precio <= 0) throw reglaNegocio('Escriba el precio pactado.');
      if (!['credito', 'contado'].includes(doc.modo)) throw invalido('Modalidad no válida.');
      if (OCUPADO.includes(antes) && prev.comprador && prev.comprador !== doc.comprador)
        throw reglaNegocio(`El lote ${id} ya está ${antes === 'reservado' ? 'reservado' : 'vendido'} a otra persona.`);
      // Las cuotas pagadas solo avanzan al validar un pago (rutas/pagos.js)
      if ((doc.pag || 0) !== (OCUPADO.includes(antes) ? prev.pag || 0 : 0))
        throw reglaNegocio('Las cuotas pagadas cambian al validar un pago, no a mano.');
      if (ahora === 'mora' && !['vendido', 'mora'].includes(antes)) throw reglaNegocio('Solo un lote vendido puede quedar en mora.');
    } else if (['vendido', 'mora'].includes(antes)) throw reglaNegocio('Un lote vendido no se puede liberar.');
  },

  async visitas(doc, id, db) {
    if (!texto(doc.nombre) || !doc.f || !doc.h) throw invalido('Faltan el nombre, la fecha o la hora.');
    await bloquear(db, 'visitas:' + doc.f);
    const c = await db.query(`SELECT 1 FROM operacion.visitas WHERE id<>$1 AND fecha=$2 AND hora=$3 AND estado='Agendada'`, [id, doc.f, doc.h]);
    if (c.rowCount && doc.estado === 'Agendada') throw reglaNegocio('Ya hay una visita agendada a esa hora.');
  },

  async reservas(doc, id, db) {
    if (!(doc.fin > doc.ini)) throw reglaNegocio('La salida debe ser posterior a la entrada.');
    if (!['S2', 'S3'].includes(LOTES.get(Number(doc.lote))?.s)) throw reglaNegocio('Solo lotes de S2 y S3 entran al pool de renta.');
    await bloquear(db, 'reservas:' + doc.lote);
    const c = await db.query('SELECT 1 FROM operacion.reservas WHERE id<>$1 AND lote=$2 AND entrada<$4 AND salida>$3', [
      id,
      Number(doc.lote),
      doc.ini,
      doc.fin
    ]);
    if (c.rowCount) throw reglaNegocio('Ese lote ya tiene una reserva en esas noches.');
  }
};
