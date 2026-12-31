// Crea o actualiza un usuario desde la terminal.
//   npm run usuario:crear -- --email ana@empresa.com --nombre "Ana Pérez" --cargo "Analista" --rol operativo --password "********"
//   Propietario: agregue --lote 79 · Perfiles: admin, operativo, contratista, fiscal, comercial, prop, portero, inversor, filantropo, ambiental, tecnico, fiduciario, socio
import { parseArgs } from 'node:util';
import bcrypt from 'bcryptjs';
import { pool } from '../src/db/pool.js';

const texto = { type: 'string' };
const { values: a } = parseArgs({ options: { email: texto, nombre: texto, cargo: texto, rol: texto, password: texto, lote: texto, color: texto } });
try {
  for (const k of ['email', 'nombre', 'cargo', 'rol', 'password']) if (!a[k]) throw new Error('Falta --' + k);
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(a.email)) throw new Error('Correo electrónico no válido.');
  if (a.password.length < 10 || !/[A-Za-z]/.test(a.password) || !/\d/.test(a.password))
    throw new Error('La contraseña debe tener al menos 10 caracteres, con letras y números.');
  if (a.rol === 'prop' && !Number(a.lote)) throw new Error('Un propietario necesita --lote.');
  if (!(await pool.query('SELECT 1 FROM seguridad.roles WHERE codigo=$1', [a.rol])).rowCount) throw new Error('Perfil desconocido: ' + a.rol);
  await pool.query(
    `INSERT INTO seguridad.usuarios(email, hash_contrasena, nombre, cargo, rol, iniciales, color, lote) VALUES (lower($1),$2,$3,$4,$5,$6,$7,$8)
    ON CONFLICT (email) DO UPDATE SET hash_contrasena=EXCLUDED.hash_contrasena, nombre=EXCLUDED.nombre, cargo=EXCLUDED.cargo, rol=EXCLUDED.rol, lote=EXCLUDED.lote, activo=true, intentos_fallidos=0, bloqueado_hasta=NULL`,
    [
      a.email,
      await bcrypt.hash(a.password, 12),
      a.nombre,
      a.cargo,
      a.rol,
      a.nombre
        .split(/\s+/)
        .map(w => w[0])
        .join('')
        .slice(0, 2)
        .toUpperCase(),
      a.color || '#0B7F79',
      a.rol === 'prop' ? Number(a.lote) : null
    ]
  );
  console.log('✔ usuario listo:', a.email.toLowerCase(), '·', a.rol);
} catch (e) {
  console.error('✖ ' + (e.code === '23503' ? 'Ese lote no existe.' : e.message));
  process.exitCode = 1;
} finally {
  await pool.end();
}
