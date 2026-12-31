import Svg, { Circle, Path, Rect } from 'react-native-svg';

/** Íconos de trazo (24×24), del mismo estilo que el menú de la plataforma web. */
export type NombreIcono =
  | 'inicio'
  | 'cuenta'
  | 'servicios'
  | 'avisos'
  | 'mas'
  | 'atras'
  | 'adelante'
  | 'check'
  | 'camara'
  | 'galeria'
  | 'documento'
  | 'energia'
  | 'agua'
  | 'casco'
  | 'lupa'
  | 'barrera'
  | 'pulso'
  | 'gente'
  | 'mapa'
  | 'escudo'
  | 'libro'
  | 'puerta'
  | 'llave'
  | 'hoja'
  | 'riesgo'
  | 'suma'
  | 'carpeta'
  | 'tabla'
  | 'grafico'
  | 'telefono'
  | 'web'
  | 'casa'
  | 'salir'
  | 'candado'
  | 'recibo'
  | 'alquiler'
  | 'reloj'
  | 'alerta'
  | 'cerrar'
  | 'clima'
  | 'pago';

const TRAZOS: Record<NombreIcono, (c: string) => React.ReactNode> = {
  inicio: () => <Path d="M3 11l9-7 9 7v10H3z M9 21v-6h6v6" />,
  cuenta: () => (
    <>
      <Rect x={2} y={5} width={20} height={14} rx={2} />
      <Path d="M2 10h20M6 15h4" />
    </>
  ),
  servicios: () => <Path d="M14.7 6.3a4 4 0 00-5.4 5.4L3 18l3 3 6.3-6.3a4 4 0 005.4-5.4l-2.6 2.6-2.4-.6-.6-2.4z" />,
  avisos: () => <Path d="M6 8a6 6 0 0112 0c0 7 3 9 3 9H3s3-2 3-9M10.3 21a1.9 1.9 0 003.4 0" />,
  mas: () => (
    <>
      <Circle cx={5} cy={12} r={1.4} />
      <Circle cx={12} cy={12} r={1.4} />
      <Circle cx={19} cy={12} r={1.4} />
    </>
  ),
  atras: () => <Path d="M15 18l-6-6 6-6" />,
  adelante: () => <Path d="M9 18l6-6-6-6" />,
  check: () => <Path d="M5 12.5l4.5 4.5L19 7.5" />,
  camara: () => (
    <>
      <Path d="M4 8h3l2-3h6l2 3h3v11H4z" />
      <Circle cx={12} cy={13} r={3.5} />
    </>
  ),
  galeria: () => (
    <>
      <Rect x={3} y={4} width={18} height={16} rx={2} />
      <Circle cx={9} cy={10} r={2} />
      <Path d="M21 17l-5-5-9 8" />
    </>
  ),
  documento: () => (
    <>
      <Path d="M6 2h9l5 5v15H6z" />
      <Path d="M14 2v6h6M9 13h7M9 17h5" />
    </>
  ),
  energia: () => <Path d="M13 2L4 14h7l-1 8 9-12h-7z" />,
  agua: () => <Path d="M12 2s7 8 7 13a7 7 0 01-14 0c0-5 7-13 7-13z" />,
  casa: () => (
    <>
      <Path d="M3 10l9-6 9 6" />
      <Path d="M5 9v12h14V9M10 21v-6h4v6" />
    </>
  ),
  salir: () => <Path d="M15 4h4v16h-4M10 8l-4 4 4 4M6 12h10" />,
  candado: () => (
    <>
      <Rect x={4} y={10} width={16} height={11} rx={2} />
      <Path d="M8 10V7a4 4 0 018 0v3" />
    </>
  ),
  recibo: () => <Path d="M6 2h12v20l-3-2-3 2-3-2-3 2zM9 7h6M9 11h6M9 15h4" />,
  alquiler: () => (
    <>
      <Rect x={3} y={4} width={18} height={17} rx={2} />
      <Path d="M3 9h18M8 2v4M16 2v4" />
    </>
  ),
  reloj: () => (
    <>
      <Circle cx={12} cy={12} r={9} />
      <Path d="M12 7v5l3 2" />
    </>
  ),
  alerta: () => (
    <>
      <Path d="M12 3l10 18H2z" />
      <Path d="M12 10v5M12 18v.5" />
    </>
  ),
  cerrar: () => <Path d="M6 6l12 12M18 6L6 18" />,
  clima: () => <Path d="M3 12h3a3 3 0 100-6M2 16h13a3 3 0 110 6M4 9h11a3 3 0 100-6" />,
  casco: () => <Path d="M3 18h18M5 18v-3a7 7 0 0114 0v3M10 8V5h4v3" />,
  lupa: () => <Path d="M10 17a7 7 0 100-14 7 7 0 000 14zM15 15l6 6M7 10l2 2 4-4" />,
  barrera: () => <Path d="M4 21V8h3v13M7 10h14v4H7M12 10l-2 4M17 10l-2 4" />,
  pulso: () => <Path d="M3 12h4l3-8 4 16 3-8h4" />,
  gente: () => <Path d="M9 11a4 4 0 100-8 4 4 0 000 8zM2 21a7 7 0 0114 0M16 4a4 4 0 010 7M22 21a7 7 0 00-4-6" />,
  mapa: () => <Path d="M9 4L3 6v14l6-2 6 2 6-2V4l-6 2zM9 4v14M15 6v14" />,
  escudo: () => <Path d="M12 3l8 3v6c0 5-4 8-8 9-4-1-8-4-8-9V6zM9 12l2 2 4-4" />,
  libro: () => <Path d="M5 4h14v16H5zM9 8h6M9 12h6" />,
  puerta: () => <Path d="M5 21V4h14v17M3 21h18M9 12l2 2 4-4" />,
  llave: () => <Path d="M14 6a4 4 0 00-5 5l-6 6 3 3 6-6a4 4 0 005-5l-3 3-3-3z" />,
  hoja: () => <Path d="M5 20C5 10 11 4 20 4c0 10-6 16-15 16zM5 20l8-8" />,
  riesgo: () => <Path d="M12 3l10 18H2zM12 10v5M12 18v.1" />,
  suma: () => <Path d="M18 5H6l7 7-7 7h12" />,
  carpeta: () => <Path d="M3 6h6l2 2h10v11H3z" />,
  tabla: () => <Path d="M4 4h16v16H4zM4 9h16M9 9v11" />,
  grafico: () => <Path d="M5 21V11M12 21V4M19 21v-7" />,
  telefono: () => <Path d="M7 2h10v20H7zM11 18h2" />,
  web: () => (
    <>
      <Circle cx={12} cy={12} r={9} />
      <Path d="M3 12h18M12 3c3 3 3 15 0 18M12 3c-3 3-3 15 0 18" />
    </>
  ),
  pago: () => (
    <>
      <Rect x={2} y={6} width={20} height={12} rx={2} />
      <Circle cx={12} cy={12} r={2.5} />
      <Path d="M6 9v.01M18 15v.01" />
    </>
  )
};

export function Icono({ nombre, color, tam = 22, grosor = 1.8 }: { nombre: NombreIcono; color: string; tam?: number; grosor?: number }) {
  return (
    <Svg
      width={tam}
      height={tam}
      style={{ flexShrink: 0 }}
      viewBox="0 0 24 24"
      fill="none"
      stroke={color}
      strokeWidth={grosor}
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      {TRAZOS[nombre](color)}
    </Svg>
  );
}
