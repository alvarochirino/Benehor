import { useSyncExternalStore } from 'react';
import { Platform, useColorScheme, type TextStyle, type ViewStyle } from 'react-native';
import { almacen } from './api/cliente';

/**
 * Línea gráfica Benehor: los mismos colores que la plataforma web (frontend/css/app.css),
 * en claro y oscuro. Tipografías: Red Hat Display (títulos y cifras) y Red Hat Text.
 * Cuadrícula de 8 (4 dentro de un control) y escala tipográfica 12/16 · 14/20 · 16/24 · 20/24 · 24/32 · 32/40 · 40/48.
 */
const CLARO = {
  bg: '#FBFEFD',
  surface: '#FFFFFF',
  sunken: '#E3EFED',
  ink: '#0B2427',
  muted: '#425C5E',
  line: '#CFDFDD',
  navy: '#0B7F79',
  navy900: '#053B3F',
  navy100: '#DCECEA',
  rail: '#053B3F',
  gold: '#C8451D',
  goldInk: '#BB3F18',
  ok: '#17693A',
  warn: '#805300',
  bad: '#A8221B',
  info: '#2C5D8A',
  onPrimary: '#FFFFFF',
  primary: '#0B7F79',
  c1: '#0B7F79',
  c2: '#D64F24',
  c3: '#3C6799',
  c4: '#E8851A',
  c5: '#5A9E1B',
  c6: '#00A39F'
};
const OSCURO: typeof CLARO = {
  bg: '#0A2023',
  surface: '#12302F',
  sunken: '#1B4143',
  ink: '#EEF2F8',
  muted: '#9DBAB8',
  line: '#1F4347',
  navy: '#4FD0C2',
  navy900: '#031214',
  navy100: '#143539',
  rail: '#031214',
  gold: '#FF8A5F',
  goldInk: '#FF8A5F',
  ok: '#5CC28A',
  warn: '#E8B330',
  bad: '#F07264',
  info: '#7FB0E6',
  onPrimary: '#071A1C',
  primary: '#4FD0C2',
  c1: '#8FB0E6',
  c2: '#FF8A5F',
  c3: '#6F9AD6',
  c4: '#F7A84A',
  c5: '#8CCB5A',
  c6: '#33D1CC'
};

function construir(esquema: 'light' | 'dark') {
  const c = esquema === 'dark' ? OSCURO : CLARO;
  return {
    esquema,
    ...c,
    sombra: {
      shadowColor: '#053B3F',
      shadowOpacity: esquema === 'dark' ? 0.35 : 0.08,
      shadowRadius: 12,
      shadowOffset: { width: 0, height: 4 },
      elevation: 3,
      ...(Platform.OS === 'web' ? { boxShadow: esquema === 'dark' ? '0 4px 16px rgba(0,0,0,.35)' : '0 4px 16px rgba(2,22,24,.08)' } : {})
    } as ViewStyle
  };
}
const claro = construir('light');
const oscuro = construir('dark');
export type Tema = typeof claro;

/** Apariencia elegida en «Más». «auto» sigue al teléfono. Se recuerda en el equipo. */
export type Apariencia = 'auto' | 'light' | 'dark';
const CLAVE_TEMA = 'benehor_tema';
const guardada = almacen.leerYa(CLAVE_TEMA);
let apariencia: Apariencia = guardada === 'light' || guardada === 'dark' ? guardada : 'auto';
const oyentes = new Set<() => void>();
const suscribir = (f: () => void) => {
  oyentes.add(f);
  return () => void oyentes.delete(f);
};
export const useApariencia = () =>
  useSyncExternalStore(
    suscribir,
    () => apariencia,
    () => apariencia
  );
export function cambiarApariencia(a: Apariencia) {
  apariencia = a;
  oyentes.forEach(f => f());
  void Promise.resolve(almacen.guardar(CLAVE_TEMA, a)).catch(() => undefined);
}

export function useTema(): Tema {
  const sistema = useColorScheme(),
    a = useApariencia();
  return (a === 'auto' ? sistema : a) === 'dark' ? oscuro : claro;
}

/** Mismo color con transparencia (0–100). */
export const tinte = (hex: string, pct: number) =>
  `${hex.slice(0, 7)}${Math.round((pct / 100) * 255)
    .toString(16)
    .padStart(2, '0')}`;

export const FUENTES = {
  titulo: 'RedHatDisplay_800ExtraBold',
  texto: { 400: 'RedHatText_400Regular', 500: 'RedHatText_500Medium', 600: 'RedHatText_600SemiBold', 700: 'RedHatText_700Bold' }
} as const;

/** Escala única: cualquier tamaño pedido se ajusta al peldaño más cercano, con su interlineado. */
const ESCALA: [number, number][] = [
  [12, 16],
  [14, 20],
  [16, 24],
  [20, 24],
  [24, 32],
  [32, 40],
  [40, 48]
];
const peldano = (t: number) => ESCALA.reduce((a, b) => (Math.abs(b[0] - t) <= Math.abs(a[0] - t) ? b : a));

export const titulo = (tam: number): TextStyle => {
  const [fontSize, lineHeight] = peldano(tam);
  return { fontFamily: FUENTES.titulo, fontSize, lineHeight, letterSpacing: fontSize >= 24 ? -0.5 : 0 };
};
export const texto = (tam = 16, peso: 400 | 500 | 600 | 700 = 400): TextStyle => {
  const [fontSize, lineHeight] = peldano(tam);
  return { fontFamily: FUENTES.texto[peso], fontSize, lineHeight };
};
export const etiqueta = (): TextStyle => ({ fontFamily: FUENTES.texto[600], fontSize: 14, lineHeight: 20 });

export const ESPACIO = { x05: 4, x1: 8, x2: 16, x3: 24, x4: 32 } as const;
export const RADIO = { tarjeta: 16, boton: 8, chip: 999, hoja: 24 };
/** Alto que ocupa la barra flotante de pestañas, sin el margen seguro del teléfono. */
export const BARRA = 72;
/** Ancho máximo del contenido: en tabletas se centra en vez de estirarse. */
export const ANCHO_MAX = 760;
