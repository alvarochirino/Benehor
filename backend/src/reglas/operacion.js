// Portería, mantenimiento, verificaciones, riesgos y bitácora.
import { reglaNegocio, invalido } from '../servicios/errores.js';
import { DATOS, HTTPS, num, texto, bloquear } from './comunes.js';

export const operacion = {
  async accesos(doc, id, db, u, prev) {
    if (!texto(doc.nombre) || Number.isNaN(Date.parse(doc.ent))) throw invalido('Falta el nombre o la hora de entrada.');
    if (prev?.sal && u.rol === 'portero') throw reglaNegocio('Un registro cerrado no se modifica.');
    if (doc.sal && Date.parse(doc.sal) < Date.parse(doc.ent)) throw reglaNegocio('La salida no puede ser anterior a la entrada.');
    if (doc.sal || doc.tipo === 'Novedad') return;
    await bloquear(db, 'accesos');
    const d = (
      await db.query(
        `SELECT placa, lower(nombre)=lower($2) persona FROM operacion.accesos WHERE id<>$1 AND salida IS NULL AND tipo<>'Novedad' AND (lower(nombre)=lower($2) OR (placa<>'' AND placa=$3))`,
        [id, texto(doc.nombre), doc.placa || '']
      )
    ).rows;
    if (doc.placa && d.some(x => x.placa === doc.placa)) throw reglaNegocio('Ese vehículo figura dentro. Registre primero su salida.');
    if (d.length) throw reglaNegocio('Esa persona figura dentro. Registre primero su salida.');
  },

  tareas(doc) {
    if (!texto(doc.t) || !doc.f) throw invalido('Faltan la tarea o la fecha.');
  },

  verif(doc, id, _db, u) {
    const carbono = /^K[1-7]$/.test(id);
    if (!carbono && !DATOS.verif.some(v => v.id === id)) throw invalido('Esa condición no existe.');
    if (u.rol === 'ambiental' && !carbono) throw reglaNegocio('Su perfil solo actualiza las condiciones de carbono.');
    if (doc.url && !HTTPS.test(doc.url)) throw reglaNegocio('El enlace debe empezar con https://');
    if (!carbono && doc.estado === 'Verificado' && !doc.url)
      throw reglaNegocio('Para marcar «Verificado» adjunte un enlace https:// al documento que lo prueba.');
  },

  riesgos(doc, id) {
    if (!DATOS.riesgos.some(r => r[0] === id)) throw invalido('Ese riesgo no existe.');
    for (const k of ['p', 'i']) if (!num(doc[k]) || doc[k] < 1 || doc[k] > 5) throw reglaNegocio('Probabilidad e impacto van de 1 a 5.');
  },

  /** La firma y la hora las pone el servidor; una entrada no se corrige ni se borra. */
  bitacora(doc, _id, _db, u, prev) {
    if (prev) throw reglaNegocio('La bitácora no se modifica.');
    doc.t = texto(doc.t).slice(0, 300);
    doc.por = u.nombre;
    doc.f = new Date().toISOString();
  }
};
