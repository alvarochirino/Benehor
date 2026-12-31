// Aplica en orden los archivos de database/migraciones que aún no se aplicaron.
//   npm run db:migrar               → aplica pendientes
//   npm run db:migrar -- --reiniciar → BORRA los esquemas y vuelve a crear todo (solo desarrollo)
import fs from 'node:fs';
import path from 'node:path';
import { config } from '../src/config.js';
import { pool } from '../src/db/pool.js';

const dir = path.join(config.raiz, 'database/migraciones');
/** Al desplegar, la base o la red privada pueden tardar unos segundos en estar listas: se reintenta durante un minuto. */
async function conectar() {
  for (let i = 1; ; i++)
    try {
      return await pool.connect();
    } catch (e) {
      const espera = ['ECONNREFUSED', 'ENOTFOUND', 'EAI_AGAIN', 'ETIMEDOUT', 'ECONNRESET', '57P03'].includes(e.code) || /timeout/i.test(e.message);
      if (!config.produccion || !espera || i >= 20) {
        console.error('✖ No se pudo conectar a la base (DATABASE_URL): ' + (e.message || e.code));
        process.exit(1);
      }
      console.log(`· la base aún no responde (${e.code || e.message}); reintento ${i} de 20`);
      await new Promise(r => setTimeout(r, 3000));
    }
}
const c = await conectar();
try {
  if (process.argv.includes('--reiniciar')) {
    if (config.entorno === 'production') throw new Error('No se permite --reiniciar en producción.');
    await c.query(
      'DROP SCHEMA IF EXISTS notificacion, operacion, seguridad, territorio, residente, comercial, contenido CASCADE; DROP TABLE IF EXISTS public.migraciones_aplicadas'
    );
    console.log('Esquemas eliminados.');
  }
  await c.query('CREATE TABLE IF NOT EXISTS public.migraciones_aplicadas (archivo text PRIMARY KEY, aplicada_en timestamptz NOT NULL DEFAULT now())');
  const hechas = new Set((await c.query('SELECT archivo FROM public.migraciones_aplicadas')).rows.map(r => r.archivo));
  for (const f of fs
    .readdirSync(dir)
    .filter(f => f.endsWith('.sql'))
    .sort()) {
    if (hechas.has(f)) continue;
    await c.query('BEGIN');
    try {
      await c.query(fs.readFileSync(path.join(dir, f), 'utf8'));
      await c.query('INSERT INTO public.migraciones_aplicadas(archivo) VALUES ($1)', [f]);
      await c.query('COMMIT');
      console.log('✔', f);
    } catch (e) {
      await c.query('ROLLBACK');
      throw new Error(`${f}: ${e.message}`);
    }
  }
  console.log('Migraciones al día.');
} catch (e) {
  console.error('✖ Migración: ' + e.message);
  process.exitCode = 1;
} finally {
  c.release();
  await pool.end();
}
