// Tiempo real con Server-Sent Events. Los cambios se difunden con LISTEN/NOTIFY de PostgreSQL,
// así funciona con varias instancias del backend detrás de un balanceador.
import { pool } from '../db/pool.js';

const suscriptores = new Map(); // coleccion → Set<res>
const sesiones = new Map(); // res → jti de la sesión que abrió el flujo
const CANAL = 'atlas_cambios';
let oyente = null,
  latido = null,
  detenido = false;

/** Corta los flujos cuya sesión venció o se revocó (salida, baja de la cuenta, cambio de perfil o de contraseña). */
export async function cerrarRevocadas() {
  if (!sesiones.size) return;
  const r = await pool.query('SELECT jti FROM seguridad.sesiones WHERE jti = ANY($1::uuid[]) AND revocada_en IS NULL AND expira_en > now()', [
    [...new Set(sesiones.values())]
  ]);
  const vigentes = new Set(r.rows.map(x => x.jti));
  for (const [res, jti] of sesiones) if (!vigentes.has(jti)) res.end();
}

export async function iniciarTiempoReal() {
  detenido = false;
  if (!latido)
    latido = setInterval(() => {
      for (const res of sesiones.keys()) res.write(': latido\n\n');
      cerrarRevocadas().catch(e => console.warn('[tiempo-real]', e.message));
    }, 25_000).unref();
  try {
    const c = await pool.connect();
    c.on('notification', m => difundirLocal(m.payload));
    c.on('error', e => {
      // Conexión perdida (reinicio de la base, red): liberar el cliente roto y reintentar
      console.error('[tiempo-real] conexión LISTEN perdida:', e.message);
      try {
        c.release(true);
      } catch (_) {}
      oyente = null;
      if (!detenido) setTimeout(() => iniciarTiempoReal().catch(() => {}), 2000);
    });
    await c.query('LISTEN ' + CANAL);
    oyente = c;
  } catch (e) {
    console.error('[tiempo-real] no se pudo escuchar cambios:', e.message);
    if (!detenido) setTimeout(() => iniciarTiempoReal().catch(() => {}), 5000);
  }
}

export function detenerTiempoReal() {
  detenido = true;
  clearInterval(latido);
  latido = null;
  for (const res of sesiones.keys()) res.end();
  suscriptores.clear();
  sesiones.clear();
  if (oyente) {
    try {
      oyente.release();
    } catch (_) {}
    oyente = null;
  }
}

function difundirLocal(carga) {
  // Notificaciones: {"canal":"…","evento":{…}} → «event: aviso» a quienes escuchan ese canal
  if (carga && carga[0] === '{') {
    let m;
    try {
      m = JSON.parse(carga);
    } catch (_) {
      return;
    }
    for (const res of suscriptores.get('evt:' + m.canal) || []) res.write(`event: aviso\ndata: ${JSON.stringify(m.evento)}\n\n`);
    return;
  }
  // Cambios de colecciones (nombre de la colección)
  for (const res of suscriptores.get(carga) || []) res.write(`event: cambio\ndata: ${JSON.stringify({ coleccion: carga })}\n\n`);
}

export async function notificarCambio(cliente, coleccion) {
  await (cliente || pool).query('SELECT pg_notify($1, $2)', [CANAL, coleccion]);
}

/** Avisa a la sesión web de un usuario (canal «usuario:<id>»). Nunca hace fallar la operación que lo dispara. */
export async function emitirEvento(canal, evento) {
  try {
    const carga = JSON.stringify({ canal, evento: { ...evento, en: new Date().toISOString() } });
    if (carga.length > 7500) return; // límite de pg_notify
    await pool.query('SELECT pg_notify($1, $2)', [CANAL, carga]);
  } catch (e) {
    console.warn('[eventos]', e.message);
  }
}

export function suscribir(colecciones, req, res) {
  res.writeHead(200, { 'Content-Type': 'text/event-stream', 'Cache-Control': 'no-cache', Connection: 'keep-alive', 'X-Accel-Buffering': 'no' });
  res.write('retry: 3000\n\n');
  sesiones.set(res, req.usuario.jti);
  for (const c of colecciones) {
    if (!suscriptores.has(c)) suscriptores.set(c, new Set());
    suscriptores.get(c).add(res);
  }
  res.on('close', () => {
    sesiones.delete(res);
    for (const c of colecciones) {
      suscriptores.get(c)?.delete(res);
      if (!suscriptores.get(c)?.size) suscriptores.delete(c);
    }
  });
}
