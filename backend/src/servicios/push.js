// =====================================================================
// Notificaciones push a la app móvil (el contenido lo decide servicios/notificaciones.js).
//
// Push: servicio de Expo (https://docs.expo.dev/push/overview/). Expo entrega en Android por
// Firebase Cloud Messaging (FCM v1) y en iOS por APNs, con las credenciales cargadas en EAS:
//   · Android: proyecto de Firebase → google-services.json en la app + clave de cuenta de servicio
//     FCM v1 subida con `eas credentials` (ver docs/06-APP-MOVIL.md).
//   · iOS: clave APNs que EAS crea en la primera compilación.
// El servidor no guarda credenciales de Firebase: solo los tokens Expo de cada teléfono.
//
// Flujo de un envío: ticket (aceptado por Expo) → recibo (entregado o no a FCM/APNs, ~1 min después).
// Los recibos se revisan para dar de baja teléfonos desinstalados y detectar credenciales faltantes
// (InvalidCredentials = falta la clave FCM v1 o APNs en EAS). El último resultado queda en estadoPush().
//
//   PUSH_HABILITADO=false        → no se envía nada (pruebas, entornos sin salida a internet)
//   EXPO_ACCESS_TOKEN (opcional) → si el proyecto de Expo exige «enhanced security» para push
// Nunca hace fallar la operación que la dispara.
// =====================================================================
import { q } from '../db/pool.js';

const URL_ENVIO = 'https://exp.host/--/api/v2/push/send';
const URL_RECIBOS = 'https://exp.host/--/api/v2/push/getReceipts';
const ESPERA_RECIBOS_MS = Number(process.env.PUSH_ESPERA_RECIBOS_MS || 60_000);
export const pushHabilitado = () => !['0', 'false', 'no'].includes(String(process.env.PUSH_HABILITADO ?? 'true').toLowerCase());

// Diagnóstico para GET /api/notificaciones/push (por instancia; se reinicia con el servidor)
const estado = { enviados: 0, entregados: 0, fallidos: 0, ultimoEnvio: null, ultimoError: null, credenciales: null };
const ERRORES = {
  InvalidCredentials: 'Faltan o no son válidas las credenciales de envío en EAS: clave FCM v1 de Firebase (Android) o clave APNs (iOS).',
  MismatchSenderId: 'El google-services.json de la app no corresponde al proyecto de Firebase de la clave FCM v1 cargada en EAS.',
  MessageTooBig: 'El mensaje supera 4 KB.',
  MessageRateExceeded: 'Demasiados mensajes seguidos al mismo teléfono.',
  DeviceNotRegistered: 'El teléfono desinstaló la app o revocó el permiso: se dio de baja.'
};
const registrarError = (codigo, detalle) => {
  estado.fallidos++;
  estado.ultimoError = { codigo, mensaje: ERRORES[codigo] || detalle || codigo, en: new Date().toISOString() };
  if (codigo === 'InvalidCredentials' || codigo === 'MismatchSenderId') estado.credenciales = 'error';
  if (codigo !== 'DeviceNotRegistered') console.warn('[push]', codigo, detalle || '');
};
export const estadoPush = () => ({ habilitado: pushHabilitado(), tokenExpo: !!process.env.EXPO_ACCESS_TOKEN, ...estado });

const cabeceras = () => ({
  'content-type': 'application/json',
  accept: 'application/json',
  ...(process.env.EXPO_ACCESS_TOKEN ? { authorization: 'Bearer ' + process.env.EXPO_ACCESS_TOKEN } : {})
});
const darDeBaja = tokens => (tokens.length ? q('DELETE FROM notificacion.dispositivos WHERE token = ANY($1)', [tokens]).catch(() => {}) : null);

async function revisarRecibos(ids) {
  try {
    for (let i = 0; i < ids.length; i += 300) {
      const lote = ids.slice(i, i + 300);
      const r = await fetch(URL_RECIBOS, {
        method: 'POST',
        signal: AbortSignal.timeout(10_000),
        headers: cabeceras(),
        body: JSON.stringify({ ids: lote.map(x => x.id) })
      });
      const j = await r.json().catch(() => ({}));
      const muertos = [];
      for (const { id, token } of lote) {
        const rec = j.data?.[id];
        if (!rec) continue;
        if (rec.status === 'ok') {
          estado.entregados++;
          if (estado.credenciales !== 'error') estado.credenciales = 'ok';
          continue;
        }
        const codigo = rec.details?.error || 'Error';
        registrarError(codigo, rec.message);
        if (codigo === 'DeviceNotRegistered') muertos.push(token);
      }
      await darDeBaja(muertos);
    }
  } catch (e) {
    console.warn('[push] No se pudieron leer los recibos:', e.message);
  }
}

export async function enviarATokens(tokens, mensaje) {
  if (!tokens.length || !pushHabilitado()) return 0;
  const cuerpo = tokens.map(to => ({
    to,
    sound: 'default',
    priority: 'high',
    title: mensaje.titulo,
    body: mensaje.cuerpo,
    channelId: mensaje.canal || 'avisos',
    data: { modulo: mensaje.modulo || null }
  }));
  const tickets = [];
  for (let i = 0; i < cuerpo.length; i += 100) {
    // límite de Expo por petición
    const lote = cuerpo.slice(i, i + 100);
    try {
      const r = await fetch(URL_ENVIO, { method: 'POST', signal: AbortSignal.timeout(10_000), headers: cabeceras(), body: JSON.stringify(lote) });
      const j = await r.json().catch(() => ({}));
      if (!r.ok) {
        registrarError(j.errors?.[0]?.code || 'HTTP_' + r.status, JSON.stringify(j).slice(0, 300));
        continue;
      }
      const muertos = [];
      (j.data || []).forEach((t, k) => {
        estado.enviados++;
        if (t.status === 'ok' && t.id) tickets.push({ id: t.id, token: lote[k].to });
        else {
          const c = t.details?.error || 'Error';
          registrarError(c, t.message);
          if (c === 'DeviceNotRegistered') muertos.push(lote[k].to);
        }
      });
      await darDeBaja(muertos);
    } catch (e) {
      registrarError('SinConexion', 'No se pudo contactar al servicio de Expo: ' + e.message);
    }
  }
  estado.ultimoEnvio = new Date().toISOString();
  if (tickets.length) setTimeout(() => revisarRecibos(tickets), ESPERA_RECIBOS_MS).unref();
  return tickets.length;
}
