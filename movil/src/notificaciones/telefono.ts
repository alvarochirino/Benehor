import Constants from 'expo-constants';
import * as Device from 'expo-device';
import * as Notifications from 'expo-notifications';
import * as SecureStore from 'expo-secure-store';
import { Platform } from 'react-native';
import { api } from '../api/endpoints';

/** Token Expo registrado en la API desde este teléfono (para darlo de baja al cerrar sesión). */
const CLAVE = 'benehor_push';
const nativo = Platform.OS === 'ios' || Platform.OS === 'android';

// Con la app abierta el aviso se muestra como mensaje dentro de la app (ver useNotificaciones.ts), no como banner.
if (nativo) {
  Notifications.setNotificationHandler({
    handleNotification: async () => ({ shouldShowBanner: false, shouldShowList: true, shouldPlaySound: false, shouldSetBadge: false })
  });
}

/** Los mismos canales que usa el servidor (backend/src/servicios/notificaciones.js): se pueden silenciar desde los ajustes del teléfono. */
const CANALES = [
  { id: 'avisos', nombre: 'Avisos generales' },
  { id: 'pagos', nombre: 'Pagos y cargos' },
  { id: 'servicios', nombre: 'Servicios solicitados' },
  { id: 'obra', nombre: 'Obra, observaciones y planillas' },
  { id: 'ventas', nombre: 'Ventas y visitas' },
  { id: 'porteria', nombre: 'Portería' },
  { id: 'finanzas', nombre: 'Desembolsos y salidas' }
];

let enCurso: Promise<void> | null = null;
let escucha: Notifications.EventSubscription | null = null;

/** Pide permiso, obtiene el token Expo y lo registra en la API. Se llama al iniciar sesión. */
export function registrarPush(): Promise<void> {
  enCurso ??= registrar().finally(() => (enCurso = null));
  return enCurso;
}

async function registrar() {
  if (!nativo || !Device.isDevice) return; // emuladores y web no reciben push
  try {
    if (Platform.OS === 'android') {
      for (const c of CANALES)
        await Notifications.setNotificationChannelAsync(c.id, { name: c.nombre, importance: Notifications.AndroidImportance.HIGH, sound: 'default' });
    }
    let { status } = await Notifications.getPermissionsAsync();
    if (status !== 'granted') status = (await Notifications.requestPermissionsAsync()).status;
    if (status !== 'granted') return;
    const projectId = (Constants.expoConfig?.extra?.eas?.projectId ?? Constants.easConfig?.projectId) as string | undefined;
    if (!projectId) {
      console.info('[push] Falta EAS_PROJECT_ID (ver movil/README.md): este teléfono no recibirá notificaciones.');
      return;
    }
    const { data: token } = await Notifications.getExpoPushTokenAsync({ projectId });
    const anterior = await SecureStore.getItemAsync(CLAVE);
    await api.notificaciones.registrar(token, Platform.OS === 'ios' ? 'ios' : 'android');
    await SecureStore.setItemAsync(CLAVE, token);
    if (anterior && anterior !== token) await api.notificaciones.baja(anterior).catch(() => undefined);
    // Firebase/APNs pueden renovar el token del teléfono: se vuelve a registrar para no perder avisos
    escucha ??= Notifications.addPushTokenListener(() => {
      void registrarPush();
    });
  } catch (e) {
    console.warn('[push] No se pudo registrar el teléfono:', (e as Error).message);
  }
}

/** Al cerrar sesión: este teléfono deja de recibir los avisos de la cuenta. Se llama ANTES de salir (todavía hay sesión). */
export async function bajaPush() {
  if (!nativo) return;
  escucha?.remove();
  escucha = null;
  const token = await SecureStore.getItemAsync(CLAVE).catch(() => null);
  if (!token) return;
  await api.notificaciones.baja(token).catch(() => undefined);
  await SecureStore.deleteItemAsync(CLAVE).catch(() => undefined);
}
