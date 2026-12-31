// =====================================================================
// Bandeja y teléfonos de cada usuario: /api/notificaciones
//   GET  /                   últimas 100 y cuántas faltan leer
//   POST /leidas             { ids?: [] }  sin ids marca todas
//   POST /dispositivos       { token, plataforma }  registra el teléfono (lo hace la app al ingresar)
//   POST /dispositivos/baja  { token }
//   POST /prueba             envía una notificación de prueba a los teléfonos propios
//   GET  /push               diagnóstico de envíos (super usuario)
// =====================================================================
import { Router } from 'express';
import { q } from '../db/pool.js';
import { requiereSesion } from '../middleware/autenticacion.js';
import { enviarATokens, estadoPush } from '../servicios/push.js';
import { invalido, prohibido } from '../servicios/errores.js';

export const notificaciones = Router();
notificaciones.use(requiereSesion);

notificaciones.get('/', async (req, res) => {
  const [m, n] = await Promise.all([
    q(
      'SELECT id::int, tipo, titulo, cuerpo, modulo, creada_en AS creada, leida_en IS NOT NULL AS leida FROM notificacion.mensajes WHERE usuario_id=$1 ORDER BY creada_en DESC, id DESC LIMIT 100',
      [req.usuario.id]
    ),
    q('SELECT count(*)::int n FROM notificacion.mensajes WHERE usuario_id=$1 AND leida_en IS NULL', [req.usuario.id])
  ]);
  res.json({ mensajes: m.rows, sinLeer: n.rows[0].n });
});

notificaciones.post('/leidas', async (req, res) => {
  const ids = Array.isArray(req.body?.ids) ? req.body.ids.map(Number).filter(Number.isInteger) : null;
  await q('UPDATE notificacion.mensajes SET leida_en=now() WHERE usuario_id=$1 AND leida_en IS NULL AND ($2::bigint[] IS NULL OR id = ANY($2))', [
    req.usuario.id,
    ids
  ]);
  res.status(204).end();
});

const TOKEN = /^Expo(nent)?PushToken\[[^\]]{10,200}\]$/;
notificaciones.post('/dispositivos', async (req, res) => {
  const { token, plataforma } = req.body || {};
  if (!TOKEN.test(token || '')) throw invalido('Token de notificaciones no válido.');
  if (!['ios', 'android'].includes(plataforma)) throw invalido('Plataforma no válida.');
  // Si otra persona ingresa en el mismo teléfono, el teléfono pasa a su cuenta
  await q(
    `INSERT INTO notificacion.dispositivos(token, usuario_id, plataforma) VALUES ($1,$2,$3)
     ON CONFLICT (token) DO UPDATE SET usuario_id=EXCLUDED.usuario_id, plataforma=EXCLUDED.plataforma, actualizado_en=now()`,
    [token, req.usuario.id, plataforma]
  );
  res.status(204).end();
});
notificaciones.post('/dispositivos/baja', async (req, res) => {
  await q('DELETE FROM notificacion.dispositivos WHERE token=$1 AND usuario_id=$2', [String(req.body?.token || ''), req.usuario.id]);
  res.status(204).end();
});

notificaciones.post('/prueba', async (req, res) => {
  const t = (await q('SELECT token FROM notificacion.dispositivos WHERE usuario_id=$1', [req.usuario.id])).rows.map(x => x.token);
  res.json({
    telefonos: t.length,
    aceptadas: await enviarATokens(t, {
      titulo: 'Notificación de prueba',
      cuerpo: 'Si ve este mensaje, las notificaciones de Benehor funcionan en este teléfono.'
    })
  });
});

notificaciones.get('/push', async (req, res) => {
  if (req.usuario.rol !== 'admin') throw prohibido();
  const r = await q('SELECT plataforma, count(*)::int n FROM notificacion.dispositivos GROUP BY plataforma');
  res.json({ ...estadoPush(), telefonos: Object.fromEntries(r.rows.map(x => [x.plataforma, x.n])) });
});
