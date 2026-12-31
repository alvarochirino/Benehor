// Evidencias y monitoreo MRV.
import { reglaNegocio, invalido } from '../servicios/errores.js';
import { MES, num, texto } from './comunes.js';

const INDICADORES = ['sol', 'red', 'die', 'agp', 'reu', 'res', 'man', 'oxi'];

export const ambiente = {
  evidencias(doc, _id, _db, u, prev) {
    if (!prev) {
      if (!/^[0-9a-f]{64}$/.test(doc.sha || '')) throw invalido('Huella SHA-256 no válida.');
      doc.por = u.nombre;
      if (u.rol !== 'admin') doc.estado = 'Cargada';
      return;
    }
    doc.por = prev.por;
    doc.sha = prev.sha; // la huella no cambia: es la prueba de integridad
    if (doc.estado === 'Observada' && !texto(doc.nota)) throw reglaNegocio('Escriba qué hay que corregir.');
    if (doc.estado !== prev.estado && doc.por === u.nombre && u.rol !== 'admin')
      throw reglaNegocio('Quien carga una evidencia no puede verificarla: debe revisarla otra persona.');
  },

  /** id = indicador-mes (sol-2026-11): una medición por indicador y mes. */
  mrv(doc, id, _db, u) {
    if (!INDICADORES.includes(doc.ind) || !MES.test(doc.per || '') || id !== `${doc.ind}-${doc.per}`)
      throw invalido('La medición se identifica por indicador y mes.');
    if (!num(doc.v) || doc.v < 0) throw invalido('El valor debe ser un número positivo.');
    if (!texto(doc.fuente)) throw reglaNegocio('Indique cómo se midió.');
    doc.resp = u.nombre;
  }
};
