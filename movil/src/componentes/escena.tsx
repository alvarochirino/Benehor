import { type ReactNode } from 'react';
import { Image, Platform, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import { BlurView } from 'expo-blur';
import { LinearGradient } from 'expo-linear-gradient';
import Svg, { Circle, Defs, RadialGradient, Stop } from 'react-native-svg';
import { useTema } from '../tema';

export const ESCENAS = {
  villas: require('../../assets/escena/villas.jpg'),
  bahia: require('../../assets/escena/bahia.jpg'),
  bosque: require('../../assets/escena/bosque.jpg'),
  servicios: require('../../assets/escena/servicios.jpg'),
  obra: require('../../assets/escena/obra.jpg'),
  acceso: require('../../assets/escena/acceso.jpg'),
  plano: require('../../assets/escena/plano.jpg')
};
export type NombreEscena = keyof typeof ESCENAS;

/** Luz de la hora en Belice (UTC−6 todo el año): tiñe la imagen, nunca cambia el contraste del texto. */
export function luzDeAhora(ahora = new Date()) {
  const h = (ahora.getUTCHours() + 18) % 24;
  if (h < 5 || h >= 19) return { sol: '#3AA7B8', velo: 0.46 };
  if (h < 8) return { sol: '#FFB59A', velo: 0.16 };
  if (h < 16) return { sol: '#FFF0C2', velo: 0.06 };
  return { sol: '#FF9E57', velo: 0.14 };
}

/** Capa 0: imagen a pantalla completa, luz ambiental y degradado que protege el título. */
export function Escena({ nombre = 'villas' }: { nombre?: NombreEscena }) {
  const { sol, velo } = luzDeAhora();
  return (
    <View
      style={[StyleSheet.absoluteFill, { backgroundColor: '#06282B', overflow: 'hidden' }]}
      pointerEvents="none"
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
    >
      <Image source={ESCENAS[nombre]} style={{ position: 'absolute', width: '100%', height: '100%' }} resizeMode="cover" />
      <View style={[StyleSheet.absoluteFill, { backgroundColor: '#042023', opacity: velo }]} />
      <Svg style={{ position: 'absolute', top: -160, right: -160 }} width={480} height={480}>
        <Defs>
          <RadialGradient id="sol" cx="50%" cy="50%" r="50%">
            <Stop offset="0" stopColor={sol} stopOpacity={0.55} />
            <Stop offset="1" stopColor={sol} stopOpacity={0} />
          </RadialGradient>
        </Defs>
        <Circle cx={240} cy={240} r={240} fill="url(#sol)" />
      </Svg>
      <LinearGradient
        colors={['rgba(4,32,35,0.66)', 'rgba(4,32,35,0.4)', 'rgba(4,32,35,0.12)']}
        locations={[0, 0.4, 1]}
        start={{ x: 0, y: 0 }}
        end={{ x: 0.6, y: 1 }}
        style={StyleSheet.absoluteFill}
      />
    </View>
  );
}

/**
 * Vidrio. `navegacion` es siempre oscuro (texto blanco); `hoja` sigue el tema y casi no transparenta, para leer bien.
 * En Android el desenfoque en vivo es costoso y experimental: se usa un fondo más denso, sin desenfoque.
 */
export function Vidrio({ tipo, children, estilo }: { tipo: 'navegacion' | 'hoja'; children?: ReactNode; estilo?: StyleProp<ViewStyle> }) {
  const c = useTema();
  const nav = tipo === 'navegacion';
  const denso = Platform.OS === 'android';
  const fondo = nav ? (denso ? 'rgba(6,40,43,0.92)' : 'rgba(6,40,43,0.8)') : c.esquema === 'dark' ? 'rgba(10,32,35,0.94)' : 'rgba(251,254,253,0.95)';
  return (
    <View style={[{ overflow: 'hidden', backgroundColor: denso ? fondo : undefined }, estilo]}>
      {!denso && <BlurView intensity={nav ? 40 : 60} tint={nav || c.esquema === 'dark' ? 'dark' : 'light'} style={StyleSheet.absoluteFill} />}
      {!denso && <View style={[StyleSheet.absoluteFill, { backgroundColor: fondo }]} />}
      <View
        pointerEvents="none"
        style={{
          position: 'absolute',
          top: 0,
          left: 0,
          right: 0,
          height: 1,
          backgroundColor: nav ? 'rgba(255,255,255,0.28)' : 'rgba(255,255,255,0.35)'
        }}
      />
      {children}
    </View>
  );
}
