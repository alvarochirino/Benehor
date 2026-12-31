import { useEffect } from 'react';
import { AppState, Platform } from 'react-native';
import { focusManager, QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { Stack, useRouter, useSegments } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import * as SplashScreen from 'expo-splash-screen';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { useFonts } from 'expo-font';
import { RedHatDisplay_800ExtraBold } from '@expo-google-fonts/red-hat-display/800ExtraBold';
import { RedHatText_400Regular } from '@expo-google-fonts/red-hat-text/400Regular';
import { RedHatText_500Medium } from '@expo-google-fonts/red-hat-text/500Medium';
import { RedHatText_600SemiBold } from '@expo-google-fonts/red-hat-text/600SemiBold';
import { RedHatText_700Bold } from '@expo-google-fonts/red-hat-text/700Bold';
import { ProveedorSesion, useSesion } from '../src/sesion';
import { useNotificaciones } from '../src/notificaciones/useNotificaciones';
import { ProveedorFormulario } from '../src/componentes/Formulario';
import { Cargando, ProveedorMensajes, useMensaje } from '../src/componentes/ui';

void SplashScreen.preventAutoHideAsync().catch(() => undefined);

const clienteConsultas = new QueryClient({ defaultOptions: { queries: { staleTime: 20_000, retry: 1 } } });

// Al volver a la app se refrescan los datos vencidos (lo que la administración validó o publicó mientras tanto).
if (Platform.OS !== 'web') {
  focusManager.setEventListener(setFocused => {
    const s = AppState.addEventListener('change', e => setFocused(e === 'active'));
    return () => s.remove();
  });
}

/** Redirige según la sesión: (auth) sin sesión, (app) con sesión de cualquier perfil. */
function Puerta() {
  const { listo, usuario } = useSesion();
  const segmentos = useSegments();
  const router = useRouter();
  const mostrar = useMensaje();
  useNotificaciones(!!usuario, mostrar);

  useEffect(() => {
    if (!listo) return;
    void SplashScreen.hideAsync().catch(() => undefined);
    const enAuth = segmentos[0] === '(auth)';
    if (!usuario && !enAuth) router.replace('/ingresar');
    else if (usuario && enAuth) router.replace('/');
  }, [listo, usuario, segmentos, router]);

  if (!listo) return <Cargando texto="Abriendo su cuenta…" />;
  return (
    <>
      <StatusBar style="light" />
      <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: '#06282B' } }} />
    </>
  );
}

export default function Raiz() {
  const [fuentes, errorFuentes] = useFonts({
    RedHatDisplay_800ExtraBold,
    RedHatText_400Regular,
    RedHatText_500Medium,
    RedHatText_600SemiBold,
    RedHatText_700Bold
  });
  if (!fuentes && !errorFuentes) return null;
  return (
    <SafeAreaProvider>
      <QueryClientProvider client={clienteConsultas}>
        <ProveedorSesion>
          <ProveedorMensajes>
            <ProveedorFormulario>
              <Puerta />
            </ProveedorFormulario>
          </ProveedorMensajes>
        </ProveedorSesion>
      </QueryClientProvider>
    </SafeAreaProvider>
  );
}
