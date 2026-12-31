// Servidor de prueba y sesiones de los 13 usuarios. `npm test` recarga los datos ficticios antes y después.
import { before, after } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { config } from '../src/config.js';
import { crearApp } from '../src/server.js';
import { pool } from '../src/db/pool.js';

if (config.produccion) throw new Error('Las pruebas borran datos: no se ejecutan en producción.');
process.env.PUSH_HABILITADO = 'false';

export const USUARIOS = JSON.parse(fs.readFileSync(new URL('../../database/semillas/datos/usuarios-demo.json', import.meta.url)));
export const NOMBRE = Object.fromEntries(USUARIOS.map(u => [u.rol, u.nombre]));
export const T = {};
export let BASE;

export async function pedir(metodo, ruta, cuerpo, token) {
  const f = cuerpo instanceof FormData;
  const r = await fetch(BASE + ruta, {
    method: metodo,
    body: f ? cuerpo : cuerpo ? JSON.stringify(cuerpo) : undefined,
    headers: { ...(f ? {} : { 'content-type': 'application/json' }), ...(token ? { authorization: 'Bearer ' + token } : {}) }
  });
  const x = await r.text();
  let j = null;
  try {
    j = JSON.parse(x);
  } catch {
    /* sin cuerpo */
  }
  return { e: r.status, j, mensaje: j?.mensaje };
}
export const poner = async (col, id, datos, rol) => (await pedir('PUT', `/api/db/${col}/${id}`, datos, T[rol])).e;
export const leer = (col, rol) => pedir('GET', '/api/db/' + col, null, T[rol]);
export const doc = async (col, id) => (await pool.query(`SELECT datos FROM operacion.${col} WHERE id=$1`, [id])).rows[0]?.datos;
export const mensajes = async rol => (await pedir('GET', '/api/notificaciones', null, T[rol])).j.mensajes;
export const esperar = ms => new Promise(r => setTimeout(r, ms));

/** Llame una vez al inicio de cada archivo de prueba. */
export function preparar() {
  let srv;
  before(async () => {
    srv = crearApp().listen(0);
    BASE = `http://localhost:${srv.address().port}`;
    for (const u of USUARIOS) {
      const r = await pedir('POST', '/api/auth/ingresar', { email: u.email, password: u.pass });
      assert.ok(r.j?.token, u.email + ': ' + r.mensaje);
      T[u.rol] = r.j.token;
    }
  });
  after(async () => {
    srv.close();
    await pool.end();
  });
}
