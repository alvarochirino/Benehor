// Escritura de un documento de operacion.*: versión, auditoría y aviso a las pantallas abiertas.
import { auditar } from './auditoria.js';
import { notificarCambio } from './tiempo-real.js';
import { uid } from '../reglas/comunes.js';

export async function guardarDoc(db, coleccion, id, datos, { usuario, ip, antes, accion }) {
  const fila = (
    await db.query(
      `INSERT INTO operacion.${coleccion} AS t (id, datos, actualizado_por) VALUES ($1,$2,$3)
     ON CONFLICT (id) DO UPDATE SET datos=EXCLUDED.datos, version=t.version+1, actualizado_en=now(), actualizado_por=EXCLUDED.actualizado_por
     RETURNING id, datos, version, actualizado_en`,
      [id, datos, usuario.email]
    )
  ).rows[0];
  await auditar(db, {
    usuario: usuario.email,
    accion: accion || (antes ? 'actualizar' : 'crear'),
    entidad: coleccion,
    entidadId: id,
    antes,
    despues: datos,
    ip
  });
  await notificarCambio(db, coleccion);
  return fila;
}

export async function borrarDoc(db, coleccion, id, { usuario, ip }) {
  const antes = (await db.query(`DELETE FROM operacion.${coleccion} WHERE id=$1 RETURNING datos`, [id])).rows[0]?.datos;
  if (antes) {
    await auditar(db, { usuario: usuario.email, accion: 'eliminar', entidad: coleccion, entidadId: id, antes, ip });
    await notificarCambio(db, coleccion);
  }
  return antes;
}

/** Línea legible para la pantalla «Usuarios y bitácora». */
export async function anotar(db, texto, usuario, modulo) {
  await db.query('INSERT INTO operacion.bitacora(id, datos, actualizado_por) VALUES ($1,$2,$3)', [
    uid('B'),
    { t: texto, f: new Date().toISOString(), por: usuario.nombre, m: modulo },
    usuario.email
  ]);
  await notificarCambio(db, 'bitacora');
}
