// Ingreso, sesiones, usuarios y lista de perfiles.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import bcrypt from 'bcryptjs';
import { config } from '../src/config.js';
import { pool } from '../src/db/pool.js';
import { preparar, pedir, poner, USUARIOS, T } from './ayuda.js';

preparar();
const CLAVE = 'Benehor2026',
  entrar = (email, password = CLAVE, extra = {}) => pedir('POST', '/api/auth/ingresar', { email, password, ...extra });

test('contraseña incorrecta y sesión ausente dan 401', async () => {
  assert.equal((await entrar('super@benehor.test', 'mal')).e, 401);
  assert.equal((await pedir('GET', '/api/db/movs')).e, 401);
  assert.equal((await pedir('GET', '/data/capex.json')).e, 401);
});

test('la cuenta se bloquea tras cinco intentos', async () => {
  for (let i = 0; i < 5; i++) await entrar('socio@benehor.test', 'mal');
  assert.equal((await entrar('socio@benehor.test')).e, 423);
  await pool.query('UPDATE seguridad.usuarios SET intentos_fallidos=0, bloqueado_hasta=NULL');
});

test('los 13 perfiles ingresan también desde la app', async () => {
  for (const u of USUARIOS) assert.equal((await entrar(u.email, u.pass, { dispositivo: 'movil' })).e, 200, u.email);
});

test('cerrar sesión revoca el token', async () => {
  const t = (await entrar('tecnico@benehor.test')).j.token;
  assert.equal((await pedir('POST', '/api/auth/salir', {}, t)).e, 204);
  assert.equal((await pedir('GET', '/api/auth/yo', null, t)).e, 401);
});

test('solo el super usuario administra usuarios', async () => {
  for (const r of ['operativo', 'prop', 'fiscal']) assert.equal((await pedir('GET', '/api/usuarios', null, T[r])).e, 403, r);
  assert.equal((await pedir('GET', '/api/usuarios/permisos', null, T.admin)).j.roles.length, 13);
  assert.equal((await pedir('GET', '/api/usuarios/auditoria', null, T.admin)).e, 200);
});

test('alta, edición y baja de un usuario', async () => {
  const b = { email: 'alta@benehor.test', nombre: 'Prueba Alta', cargo: 'Analista', rol: 'tecnico', password: 'ClaveSegura2026' },
    alta = x => pedir('POST', '/api/usuarios', { ...b, ...x }, T.admin);
  assert.equal((await alta({ password: 'corta1' })).e, 400);
  assert.equal((await alta({ rol: 'jefe' })).e, 400);
  assert.equal((await alta({ rol: 'prop' })).e, 400);
  assert.equal((await alta({ rol: 'prop', lote: 1 })).e, 400); // lote disponible: primero se vende
  const r = await alta({});
  assert.equal(r.e, 201);
  assert.equal((await alta({})).e, 409);
  const t = (await entrar(b.email, b.password)).j.token;
  assert.equal((await pedir('PATCH', '/api/usuarios/' + r.j.id, { rol: 'prop', lote: 101 }, T.admin)).j.lote, 101);
  assert.equal((await pedir('GET', '/api/auth/yo', null, t)).e, 401); // cambiar el perfil cierra sus sesiones
  assert.equal((await pedir('PATCH', '/api/usuarios/' + r.j.id, { rol: 'inversor' }, T.admin)).j.lote, null);
  assert.equal((await pedir('PATCH', '/api/usuarios/' + r.j.id, { activo: false }, T.admin)).e, 200);
  assert.equal((await entrar(b.email, b.password)).e, 423);
  await pool.query('DELETE FROM seguridad.usuarios WHERE id=$1', [r.j.id]);
});

test('no se puede quedar sin super usuario', async () => {
  const { id } = (await pool.query("SELECT id FROM seguridad.usuarios WHERE rol='admin'")).rows[0];
  assert.equal((await pedir('PATCH', '/api/usuarios/' + id, { activo: false }, T.admin)).e, 409);
  assert.equal((await pedir('PATCH', '/api/usuarios/' + id, { rol: 'operativo' }, T.admin)).e, 409);
});

test('cambiar la contraseña propia', async () => {
  const c = (actual, nueva) => pedir('POST', '/api/auth/cambiar-contrasena', { actual, nueva }, T.operativo);
  assert.equal((await c('mal', 'NuevaClave2026')).e, 400);
  assert.equal((await c(CLAVE, 'sinnumeros')).e, 400);
  assert.equal((await c(CLAVE, 'NuevaClave2026')).e, 204);
  assert.equal((await entrar('administracion@benehor.test', 'NuevaClave2026')).e, 200);
  await pool.query("UPDATE seguridad.usuarios SET hash_contrasena=$1 WHERE email='administracion@benehor.test'", [await bcrypt.hash(CLAVE, 4)]);
});

test('sin modo de prueba no se publican los usuarios', async () => {
  assert.equal((await pedir('GET', '/api/auth/perfiles')).j.perfiles.length, 13);
  config.modoDemo = false;
  try {
    assert.deepEqual((await pedir('GET', '/api/auth/perfiles')).j, { modoDemo: false, perfiles: [] });
  } finally {
    config.modoDemo = true;
  }
});

test('la bitácora la firma el servidor y no se modifica', async () => {
  assert.equal(await poner('bitacora', 'T-B', { t: 'Prueba', por: 'Otra persona' }, 'operativo'), 200);
  assert.equal((await pool.query("SELECT autor FROM operacion.bitacora WHERE id='T-B'")).rows[0].autor, 'Administración de ejemplo');
  assert.equal(await poner('bitacora', 'T-B', { t: 'Cambio' }, 'admin'), 422);
  assert.equal((await pedir('DELETE', '/api/db/bitacora/T-B', null, T.admin)).e, 422);
});
