// =====================================================================
// Base compartida de la web y la app: /api/db/:coleccion[/:id]
//   GET    /:col         documentos que el perfil puede ver
//   GET    /:col/:id     uno
//   PUT    /:col/:id     crear o reemplazar
//   PATCH  /:col/:id     combinar campos
//   DELETE /:col/:id
//   GET    /_stream      cambios en vivo y notificaciones del usuario (SSE)
// Cada escritura pasa por: permiso → filas propias → reglas de negocio → auditoría → avisos.
// =====================================================================
import { Router } from 'express';
import { q, transaccion } from '../db/pool.js';
import { requiereSesion } from '../middleware/autenticacion.js';
import { COLECCIONES, esSuyo, puedeLeer, puedeEscribir } from '../servicios/permisos.js';
import { REGLAS, AL_BORRAR } from '../reglas/index.js';
import { bloquear } from '../reglas/comunes.js';
import { guardarDoc, borrarDoc } from '../servicios/registro.js';
import { avisosDe, notificar } from '../servicios/notificaciones.js';
import { suscribir } from '../servicios/tiempo-real.js';
import { noEncontrado, prohibido, invalido, reglaNegocio } from '../servicios/errores.js';

export const colecciones = Router();
colecciones.use(requiereSesion);

/** Colecciones cuyo historial no se borra: se corrige con un registro nuevo. */
const SIN_BORRADO = new Set(['bitacora', 'pagos', 'accesos', 'avance', 'empleos', 'inspec', 'desemb', 'salidas', 'lotes']);
const salida = r => ({ id: r.id, data: r.datos, version: r.version, updatedAt: r.actualizado_en });
const comprobar = c => {
  if (!COLECCIONES.includes(c)) throw noEncontrado('Colección desconocida: ' + c);
  return c;
};

colecciones.get('/_stream', async (req, res) => {
  const cols = [];
  for (const c of String(req.query.cols || '').split(',')) if (COLECCIONES.includes(c) && (await puedeLeer(req.usuario.rol, c))) cols.push(c);
  suscribir([...cols, 'evt:usuario:' + req.usuario.id], req, res);
});

colecciones.get('/:col', async (req, res) => {
  const col = comprobar(req.params.col);
  if (!(await puedeLeer(req.usuario.rol, col))) throw prohibido();
  const orden = col === 'bitacora' ? 'actualizado_en DESC LIMIT 500' : 'id';
  const r = await q(`SELECT id, datos, version, actualizado_en FROM operacion.${col} ORDER BY ${orden}`);
  res.json({ docs: r.rows.filter(x => esSuyo(req.usuario, col, x.id, x.datos)).map(salida) });
});

colecciones.get('/:col/:id', async (req, res) => {
  const col = comprobar(req.params.col);
  if (!(await puedeLeer(req.usuario.rol, col))) throw prohibido();
  const r = (await q(`SELECT id, datos, version, actualizado_en FROM operacion.${col} WHERE id=$1`, [req.params.id])).rows[0];
  if (!r) throw noEncontrado('El documento no existe.');
  if (!esSuyo(req.usuario, col, r.id, r.datos)) throw prohibido();
  res.json(salida(r));
});

const escribir = combinar => async (req, res) => {
  const col = comprobar(req.params.col),
    { id } = req.params,
    u = req.usuario,
    cuerpo = req.body;
  if (!(await puedeEscribir(u.rol, col))) throw prohibido();
  if (!cuerpo || typeof cuerpo !== 'object' || Array.isArray(cuerpo)) throw invalido('El documento debe ser un objeto JSON.');
  if (id.length > 60) throw invalido('Identificador demasiado largo.');
  let antes;
  const r = await transaccion(async db => {
    await bloquear(db, `${col}/${id}`); // dos personas sobre el mismo registro: una espera a la otra
    antes = (await db.query(`SELECT datos FROM operacion.${col} WHERE id=$1`, [id])).rows[0]?.datos;
    if (combinar && !antes) throw noEncontrado('El documento no existe.');
    const datos = combinar ? { ...antes, ...cuerpo } : cuerpo;
    if (!esSuyo(u, col, id, datos) || (antes && !esSuyo(u, col, id, antes))) throw prohibido();
    await REGLAS[col]?.(datos, id, db, u, antes);
    return guardarDoc(db, col, id, datos, { usuario: u, ip: req.ip, antes });
  }).catch(e => {
    throw e.code === '23514' ? reglaNegocio('Algún dato no es válido para este registro.') : e;
  });
  void notificar(avisosDe(col, id, antes, r.datos, u), u);
  res.json(salida(r));
};
colecciones.put('/:col/:id', escribir(false));
colecciones.patch('/:col/:id', escribir(true));

colecciones.delete('/:col/:id', async (req, res) => {
  const col = comprobar(req.params.col),
    u = req.usuario;
  if (!(await puedeEscribir(u.rol, col))) throw prohibido();
  if (SIN_BORRADO.has(col)) throw reglaNegocio('Este registro no se borra: corríjalo con uno nuevo.');
  await transaccion(async db => {
    const d = (await db.query(`SELECT datos FROM operacion.${col} WHERE id=$1`, [req.params.id])).rows[0]?.datos;
    if (!d) return;
    if (!esSuyo(u, col, req.params.id, d)) throw prohibido();
    await AL_BORRAR[col]?.(db, d);
    await borrarDoc(db, col, req.params.id, { usuario: u, ip: req.ip });
  });
  res.status(204).end();
});
