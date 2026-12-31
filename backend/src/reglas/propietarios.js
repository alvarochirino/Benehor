// Cargos, solicitudes y avisos. Los pagos no se escriben por aquí: ver rutas/pagos.js.
import { reglaNegocio, invalido } from '../servicios/errores.js';
import { num, texto } from './comunes.js';

const SIGUIENTE = { Solicitada: ['Programada', 'Cancelada'], Programada: ['Completada', 'Cancelada'], Completada: [], Cancelada: [] };

export const propietarios = {
  async cargos(doc, _id, db, _u, prev) {
    if (texto(doc.con).length < 3) throw reglaNegocio('El concepto debe tener al menos 3 letras.');
    if (!num(doc.m) || doc.m <= 0 || doc.m > 100_000) throw reglaNegocio('El monto va de US$ 0,01 a US$ 100.000.');
    const l = (await db.query('SELECT estado FROM operacion.lotes WHERE numero=$1', [Number(doc.lote)])).rows[0];
    if (!l || ['disponible', 'bloqueado'].includes(l.estado)) throw reglaNegocio('El lote está disponible: no tiene a quién cobrarle.');
    if (prev?.est === 'En revisión') throw reglaNegocio('Ese cargo tiene un pago en revisión: valídelo o rechácelo.');
    if (prev?.est === 'Pagado') throw reglaNegocio('Ese cargo ya está pagado.');
    if (doc.est === 'En revisión') throw reglaNegocio('Un cargo queda en revisión al declarar el pago.');
    if (doc.est === 'Pagado' && !texto(doc.ref)) throw reglaNegocio('Escriba la referencia del cobro.');
  },

  solicitudes(doc, _id, _db, _u, prev) {
    if (!prev) throw reglaNegocio('Las solicitudes se crean desde «Pedir un servicio».');
    if (doc.estado !== prev.estado && !SIGUIENTE[prev.estado]?.includes(doc.estado))
      throw reglaNegocio(`Una solicitud «${prev.estado}» no puede pasar a «${doc.estado}».`);
    for (const k of ['lote', 'srv', 'cant', 'm', 'cargo']) doc[k] = prev[k];
  },

  avisos(doc) {
    if (!['general', 'servicio', 'clima', 'pagos'].includes(doc.tipo)) throw invalido('Tipo de aviso no válido.');
    if (!texto(doc.t) || !texto(doc.x)) throw invalido('Faltan el título o el texto.');
    if (doc.t.length > 120) throw reglaNegocio('El título admite hasta 120 caracteres.');
  }
};
