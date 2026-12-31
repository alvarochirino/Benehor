// =====================================================================
// Carga los datos iniciales. Se puede ejecutar varias veces.
//   npm run db:sembrar                  prueba: los datos ficticios del prototipo y los 13 usuarios
//   npm run db:sembrar -- --si-vacia    prueba, pero conserva lo que ya se registró (lo usa el contenedor al reiniciar)
//   npm run db:sembrar -- --produccion  sin datos ficticios; crea el super usuario de ADMIN_EMAIL / ADMIN_PASSWORD
//
// Los datos ficticios salen de frontend/js/datos/demo.js, el mismo archivo que usa
// «Ver con ejemplo»: la web sin servidor, la web con servidor y la app muestran las mismas cifras.
// =====================================================================
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import bcrypt from 'bcryptjs';
import { config } from '../src/config.js';
import { pool, transaccion } from '../src/db/pool.js';
import { COLECCIONES } from '../src/servicios/permisos.js';

const leer = f => JSON.parse(fs.readFileSync(path.join(config.raiz, f), 'utf8'));
const D = 'database/semillas/datos/';
const produccion = process.argv.includes('--produccion'), siVacia = process.argv.includes('--si-vacia');

/** 8 sectores y 208 lotes del plano. */
async function territorio(db) {
  const { sectores } = leer('frontend/data/benehor.json'),
    lotes = leer('frontend/data/lotes.json');
  for (const s of sectores)
    await db.query(
      `INSERT INTO territorio.sectores VALUES ($1,$2,$3,$4,$5,$6,$7) ON CONFLICT (codigo) DO UPDATE SET
      nombre=EXCLUDED.nombre, uso=EXCLUDED.uso, acres=EXCLUDED.acres, desarrolla=EXCLUDED.desarrolla, usd_por_pie2=EXCLUDED.usd_por_pie2, color=EXCLUDED.color`,
      [s.id, s.n, s.uso, s.ac, s.por, s.pft, s.color]
    );
  const precio = Object.fromEntries(sectores.map(s => [s.id, s.pft]));
  // Centro del lote: el plano digital tiene su origen en 380000 E, 2030400 N (UTM 16N)
  for (const l of lotes)
    await db.query(
      `INSERT INTO territorio.lotes VALUES ($1,$2,$3,$4,$5,$6) ON CONFLICT (numero) DO UPDATE SET
      sector=EXCLUDED.sector, acres=EXCLUDED.acres, este_utm=EXCLUDED.este_utm, norte_utm=EXCLUDED.norte_utm, precio_lista=EXCLUDED.precio_lista`,
      [l.n, l.s, l.ac, 380000 + l.c[0], 2030400 - l.c[1], precio[l.s] ? Math.round((l.ac * 43560 * precio[l.s]) / 50) * 50 : null]
    );
  console.log(`✔ ${sectores.length} sectores y ${lotes.length} lotes`);
}

/** Perfiles, pantallas y permisos. Se reemplazan completos: el archivo manda. */
async function permisos(db) {
  const { roles, modulos } = leer(D + 'roles-y-modulos.json'),
    p = leer(D + 'permisos.json');
  for (const [i, r] of roles.entries())
    await db.query(
      `INSERT INTO seguridad.roles VALUES ($1,$2,$3,$4,$5) ON CONFLICT (codigo) DO UPDATE SET nombre=EXCLUDED.nombre, descripcion=EXCLUDED.descripcion, inicio=EXCLUDED.inicio, orden=EXCLUDED.orden`,
      [r.codigo, r.nombre, r.descripcion, r.inicio, i + 1]
    );
  for (const t of ['rol_modulos', 'modulos', 'permisos_coleccion', 'capacidades_rol']) await db.query('DELETE FROM seguridad.' + t);
  for (const [i, m] of modulos.entries()) await db.query('INSERT INTO seguridad.modulos VALUES ($1,$2,$3,$4)', [m.codigo, m.nombre, m.grupo, i + 1]);
  for (const r of roles)
    for (const [m, a] of Object.entries(r.modulos)) await db.query('INSERT INTO seguridad.rol_modulos VALUES ($1,$2,$3)', [r.codigo, m, a]);
  for (const [c, x] of Object.entries(p.colecciones))
    for (const r of roles)
      await db.query('INSERT INTO seguridad.permisos_coleccion VALUES ($1,$2,$3,$4)', [
        c,
        r.codigo,
        x.lectura.includes(r.codigo),
        x.escritura.includes(r.codigo)
      ]);
  for (const [r, caps] of Object.entries(p.capacidades))
    for (const c of caps) await db.query('INSERT INTO seguridad.capacidades_rol VALUES ($1,$2)', [r, c]);
  console.log(`✔ ${roles.length} perfiles y ${modulos.length} módulos`);
}

/** Ejecuta datosDemo() del prototipo y guarda cada colección tal cual. */
async function datosFicticios(db) {
  const codigo = fs.readFileSync(path.join(config.raiz, 'frontend/js/datos/demo.js'), 'utf8');
  const entorno = vm.createContext({ D: leer('frontend/data/benehor.json'), COL: COLECCIONES, A: {} });
  const datos = JSON.parse(
    vm.runInContext(
      `
    const hoy = () => new Date().toLocaleDateString('en-CA', { timeZone: 'America/Belize' });
    const vacio = () => Object.fromEntries(COL.map(c => [c, []]));
    ${codigo}
    JSON.stringify(datosDemo())`,
      entorno
    )
  );
  let n = 0;
  for (const c of COLECCIONES) {
    await db.query(`DELETE FROM operacion.${c}`);
    for (const { id, ...doc } of datos[c] || []) {
      await db.query(`INSERT INTO operacion.${c}(id, datos, actualizado_por) VALUES ($1,$2,'semilla')`, [String(id), doc]);
      n++;
    }
  }
  await db.query('DELETE FROM notificacion.mensajes');
  console.log(`✔ ${n} registros ficticios del prototipo`);
}

const iniciales = n =>
  n
    .split(/\s+/)
    .map(w => w[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

async function usuariosDePrueba(db) {
  const L = leer(D + 'usuarios-demo.json');
  for (const [i, u] of L.entries())
    await db.query(
      `INSERT INTO seguridad.usuarios(email, hash_contrasena, nombre, cargo, rol, iniciales, color, lote, mostrar_en_acceso, orden_acceso)
      VALUES ($1,$2,$3,$4,$5,$6,$7,$8,true,$9) ON CONFLICT (email) DO UPDATE SET hash_contrasena=EXCLUDED.hash_contrasena, nombre=EXCLUDED.nombre, cargo=EXCLUDED.cargo,
        rol=EXCLUDED.rol, iniciales=EXCLUDED.iniciales, color=EXCLUDED.color, lote=EXCLUDED.lote, mostrar_en_acceso=true, orden_acceso=EXCLUDED.orden_acceso,
        activo=true, intentos_fallidos=0, bloqueado_hasta=NULL`,
      [u.email, await bcrypt.hash(u.pass, 12), u.nombre, u.cargo, u.rol, u.ini, u.color, u.lote || null, i + 1]
    );
  console.log(`✔ ${L.length} usuarios de prueba`);
}

/** Se crea una sola vez: si ya existe, no se toca su contraseña. */
async function superUsuario(db) {
  const email = (process.env.ADMIN_EMAIL || '').trim().toLowerCase(),
    clave = process.env.ADMIN_PASSWORD || '',
    nombre = (process.env.ADMIN_NOMBRE || 'Super usuario').trim();
  const hay = (await db.query("SELECT 1 FROM seguridad.usuarios WHERE rol='admin' AND activo LIMIT 1")).rowCount > 0;
  if (!email || !clave) {
    if (!hay)
      throw new Error(
        'No hay ningún super usuario: defina ADMIN_EMAIL y ADMIN_PASSWORD (12 o más caracteres, letras y números) y vuelva a desplegar.'
      );
    return console.log('· super usuario existente: sin cambios');
  }
  if (clave.length < 12 || !/[A-Za-z]/.test(clave) || !/\d/.test(clave))
    throw new Error('ADMIN_PASSWORD debe tener 12 caracteres o más y combinar letras y números.');
  const r = await db.query(
    `INSERT INTO seguridad.usuarios(email, hash_contrasena, nombre, cargo, rol, iniciales, color, orden_acceso)
    VALUES ($1,$2,$3,'Super usuario','admin',$4,'#053B3F',1) ON CONFLICT (email) DO NOTHING RETURNING id`,
    [email, await bcrypt.hash(clave, 12), nombre, iniciales(nombre)]
  );
  console.log(r.rowCount ? `✔ super usuario creado: ${email}` : `· ${email} ya existía: sin cambios`);
}

try {
  await transaccion(async db => {
    await territorio(db);
    await permisos(db);
    if (produccion) return superUsuario(db);
    if (siVacia && (await db.query('SELECT 1 FROM seguridad.usuarios LIMIT 1')).rowCount) return console.log('· ya hay datos de prueba: se conservan');
    await datosFicticios(db);
    await usuariosDePrueba(db);
  });
  console.log('Semilla aplicada.');
} catch (e) {
  console.error('✖ Semilla: ' + e.message);
  process.exitCode = 1;
} finally {
  await pool.end();
}
