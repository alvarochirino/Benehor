import { Tabs } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { usePermisos, useSesion } from '../../src/sesion';
import { pestanas } from '../../src/modulos';
import { Icono, type NombreIcono } from '../../src/componentes/iconos';
import { Vidrio } from '../../src/componentes/escena';
import { BARRA, FUENTES, useTema } from '../../src/tema';

/** Todas las pantallas. Las carpetas entre paréntesis solo ordenan los archivos: no forman parte de la dirección. */
const PANTALLAS = [
  '(propietario)/mi-lote',
  '(propietario)/cuenta',
  '(propietario)/servicios',
  '(propietario)/comunicados',
  '(propietario)/mi-renta',
  '(propietario)/pago/[id]',
  '(obra)/contrato',
  '(obra)/fiscal',
  '(obra)/avance',
  '(obra)/cotizaciones',
  '(comercial)/plano',
  '(comercial)/ventas',
  '(comercial)/renta',
  '(finanzas)/costos',
  '(finanzas)/presupuesto',
  '(finanzas)/fideicomiso',
  '(finanzas)/socios',
  '(finanzas)/contabilidad',
  '(operacion)/porteria',
  '(operacion)/mantenimiento',
  '(operacion)/residentes',
  '(impacto)/empleo',
  '(impacto)/mrv',
  '(impacto)/evidencias',
  '(impacto)/riesgos',
  '(direccion)/inicio',
  '(direccion)/puertas',
  '(direccion)/dataroom',
  '(direccion)/imagenes',
  '(direccion)/usuarios',
  '(cuenta)/notificaciones',
  '(cuenta)/contrasena'
];

/** Barra inferior: cuatro pestañas según el perfil y «Más». Ver src/modulos.ts. */
export default function Pestanas() {
  const c = useTema(),
    ins = useSafeAreaInsets(),
    { permisos } = useSesion(),
    { rol, ve } = usePermisos();
  if (!rol || !permisos) return null;
  const P = pestanas(rol, permisos.rol.inicio, ve),
    archivo = (ruta: string) => PANTALLAS.find(p => p.endsWith(')/' + ruta)) as string;
  const visibles = P.map(m => ({ nombre: archivo(m.ruta), m })),
    icono =
      (n: NombreIcono) =>
      ({ color }: { color: string }) => <Icono nombre={n} color={color} tam={24} />;

  return (
    <Tabs
      backBehavior="history"
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: '#FFFFFF',
        tabBarInactiveTintColor: '#B5D3CF',
        // Barra flotante de vidrio; el contenido pasa por debajo (ver BARRA en src/tema.ts)
        tabBarStyle: {
          position: 'absolute',
          left: 8,
          right: 8,
          marginHorizontal: 8,
          bottom: ins.bottom + 8,
          height: BARRA - 8,
          paddingBottom: 0,
          borderTopWidth: 0,
          borderRadius: 24,
          backgroundColor: 'transparent',
          elevation: 0
        },
        tabBarItemStyle: { height: BARRA - 8, paddingVertical: 4 },
        tabBarBackground: () => (
          <Vidrio tipo="navegacion" estilo={{ flex: 1, borderRadius: 24, borderWidth: 1, borderColor: 'rgba(255,255,255,0.14)' }} />
        ),
        tabBarLabelStyle: { fontFamily: FUENTES.texto[600], fontSize: 12, lineHeight: 16 },
        tabBarBadgeStyle: { backgroundColor: c.gold, color: '#FFFFFF', fontFamily: FUENTES.texto[700], fontSize: 12 }
      }}
    >
      {visibles.map(({ nombre, m }) => (
        <Tabs.Screen key={nombre} name={nombre} options={{ title: m.corto, tabBarIcon: icono(m.icono) }} />
      ))}
      <Tabs.Screen name="(cuenta)/mas" options={{ title: 'Más', tabBarIcon: icono('mas') }} />
      {['index', ...PANTALLAS]
        .filter(n => !visibles.some(v => v.nombre === n))
        .map(n => (
          <Tabs.Screen key={n} name={n} options={{ href: null }} />
        ))}
    </Tabs>
  );
}
