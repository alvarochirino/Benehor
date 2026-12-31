// Avance, observaciones del fiscal, planillas de empleo y cotizaciones.
import { reglaNegocio, invalido } from '../servicios/errores.js';
import { DATOS, HTTPS, MES, num, texto } from './comunes.js';

const esPaquete = id => DATOS.paq.some(p => p.id === id);

export const obra = {
  /** id = paquete (P1, P2…). El contratista informa; solo el fiscal o el super usuario certifican. */
  async avance(doc, id, db, u, prev) {
    if (!esPaquete(id)) throw invalido('Ese paquete no existe.');
    for (const k of ['fis', 'prog']) if (!num(doc[k]) || doc[k] < 0 || doc[k] > 100) throw reglaNegocio('El avance va de 0 a 100 %.');
    if (doc.url && !HTTPS.test(doc.url)) throw reglaNegocio('El enlace debe empezar con https://');
    if (!['admin', 'fiscal'].includes(u.rol)) {
      doc.cert = false;
      doc.estado = 'Por certificar';
      if (prev && doc.fis < prev.fis) throw reglaNegocio('El avance no puede bajar respecto del informe anterior: lo corrige el fiscal de obra.');
      if (u.rol === 'contratista') {
        if (!prev) throw reglaNegocio('La administración debe asignarle antes el paquete.');
        doc.contrato = prev.contrato;
        doc.prog = prev.prog;
      }
    } else if (
      doc.cert &&
      (await db.query(`SELECT 1 FROM operacion.inspec WHERE paquete=$1 AND gravedad='Crítica' AND estado<>'Cerrada'`, [id])).rowCount
    ) {
      throw reglaNegocio('Hay una observación crítica abierta en este paquete. Ciérrela antes de certificar.');
    }
  },

  inspec(doc, _id, _db, u, prev) {
    if (!esPaquete(doc.paq)) throw invalido('Ese paquete no existe.');
    if (!texto(doc.t)) throw invalido('Describa qué no cumple.');
    if (!['Menor', 'Mayor', 'Crítica'].includes(doc.sev) || !['Abierta', 'Respondida', 'Cerrada'].includes(doc.estado))
      throw invalido('Gravedad o estado no válido.');
    if (doc.url && !HTTPS.test(doc.url)) throw reglaNegocio('El enlace debe empezar con https://');
    if (u.rol !== 'contratista') return;
    if (prev?.estado !== 'Abierta' || doc.estado !== 'Respondida' || !texto(doc.resp))
      throw reglaNegocio('El contratista solo puede responder observaciones abiertas.');
    for (const k of ['t', 'sev', 'lim', 'paq', 'f']) doc[k] = prev[k];
  },

  /** id = paquete-mes (P1-2026-11). Solo cantidades: nunca nombres de trabajadores. */
  async empleos(doc, id, db, u, prev) {
    if (id !== `${doc.paq}-${doc.per}` || !MES.test(doc.per || '')) throw invalido('La planilla se identifica por paquete y mes.');
    for (const k of ['tot', 'loc', 'cor', 'muj', 'jov', 'cap', 'hh', 'pla'])
      if (!num(doc[k]) || doc[k] < 0) throw invalido(`Falta un valor numérico en «${k}».`);
    if (doc.tot <= 0 || doc.loc + doc.cor > doc.tot || ['muj', 'jov', 'cap'].some(k => doc[k] > doc.tot))
      throw reglaNegocio('Los desgloses no pueden superar el total de personas.');
    if (u.rol === 'contratista') {
      if (prev?.estado === 'Validado') throw reglaNegocio('Esa planilla ya está validada: el fiscal debe observarla antes de corregirla.');
      if (!(await db.query('SELECT 1 FROM operacion.avance WHERE id=$1 AND contratista=$2', [doc.paq, u.nombre])).rowCount)
        throw reglaNegocio('Ese paquete no está asignado a su empresa.');
      doc.estado = 'Por validar';
    } else if (doc.estado === 'Observado' && !texto(doc.nota)) throw reglaNegocio('Explique qué debe corregir el contratista.');
  },

  cotiza(doc) {
    if (!esPaquete(doc.paq)) throw invalido('Ese paquete no existe.');
    if (!texto(doc.of) || !num(doc.monto) || doc.monto <= 0 || !num(doc.plazo) || doc.plazo <= 0)
      throw reglaNegocio('Faltan el oferente, el monto o el plazo.');
  }
};
