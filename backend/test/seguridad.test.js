// Caminos laterales: direcciones alternativas, archivos privados, sesiones abiertas y errores de formato.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import { pool } from '../src/db/pool.js';
import { cerrarRevocadas } from '../src/servicios/tiempo-real.js';
import { registrarArchivo, borrar } from '../src/servicios/almacenamiento.js';
import { preparar, pedir, BASE, T } from './ayuda.js';

preparar();
/** fetch() normaliza la dirección; aquí se envía tal cual. */
const cruda = path =>
  new Promise((ok, mal) => http.get({ port: new URL(BASE).port, path }, r => (r.resume(), ok(r.statusCode))).on('error', mal));

test('los costos no salen sin sesión por ninguna variante de la dirección', async () => {
  for (const p of ['/data', '//data', '/./data', '/x/../data', '/%64ata', '/DATA', '//DATA']) assert.ok([401, 404].includes(await cruda(p + '/capex.json')), p);
  for (const p of ['/data%2Fcapex.json', '/img/..%2Fdata%2Fcapex.json', '/data%5Ccapex.json']) assert.ok([401, 404].includes(await cruda(p)), p);
  assert.equal(await cruda('/%E0%A4%A'), 400);
  assert.equal(await cruda('/'), 200);
  assert.equal(await cruda('/js/nucleo/base.js'), 200);
});

test('los comprobantes no se listan ni se borran desde /archivos', async () => {
  const { id } = await registrarArchivo(null, { buffer: Buffer.from('x'), nombre: 'c.pdf', tipo: 'application/pdf', subidoPor: 'prueba', privado: true });
  try {
    for (const r of ['admin', 'operativo', 'ambiental']) {
      assert.ok(!(await pedir('GET', '/api/archivos', null, T[r])).j.assets.some(a => a.id === id), r);
      assert.equal((await pedir('DELETE', '/api/archivos/' + id, null, T[r])).j.deleted, false, r);
    }
    assert.equal(await cruda('/_blob/' + id), 404);
  } finally {
    await pool.query('DELETE FROM operacion.archivos WHERE id=$1', [id]);
    await borrar(id);
  }
});

test('el token en la dirección solo sirve para el flujo en vivo', async () => {
  assert.equal((await pedir('GET', '/api/db/lotes?token=' + T.admin)).e, 401);
});

test('al revocar la sesión se corta su flujo en vivo', async () => {
  const t = (await pedir('POST', '/api/auth/ingresar', { email: 'tecnico@benehor.test', password: 'Benehor2026' })).j.token;
  const r = await fetch(`${BASE}/api/db/_stream?cols=lotes&token=${t}`);
  assert.equal(r.status, 200);
  const fin = r.text();
  await cerrarRevocadas(); // vigente: sigue abierto
  assert.equal(await Promise.race([fin.then(() => 'cerrado'), new Promise(ok => setTimeout(ok, 100, 'abierto'))]), 'abierto');
  await pedir('POST', '/api/auth/salir', {}, t);
  await cerrarRevocadas();
  await fin;
});

test('un formulario o una dirección mal formados dan 400, no 500', async () => {
  const f = new FormData();
  f.append('otro', new Blob(['x']), 'x.png');
  assert.equal((await pedir('POST', '/api/propietario/pagos', f, T.prop)).e, 400);
  assert.equal((await pedir('GET', '/api/db/lotes/%E0%A4%A', null, T.admin)).e, 400);
});
