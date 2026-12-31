import { Alert, Linking, Platform, Pressable, ScrollView, Text, View } from 'react-native';
import Svg, { Line, Polyline, Rect, Text as SvgText } from 'react-native-svg';
import { type ReactNode } from 'react';
import { numero } from '../formato';
import { FUENTES, texto, titulo, useTema } from '../tema';
import { Boton, EstadoDe, Tarjeta, Texto } from './ui';

/** Pestañas dentro de una pantalla, con la cantidad de elementos. */
export function Pestanas<T extends string>({ opciones, valor, onCambio }: { opciones: [T, string][]; valor: T; onCambio: (v: T) => void }) {
  const c = useTema();
  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      style={{ flexGrow: 0, marginHorizontal: -16 }}
      contentContainerStyle={{ paddingHorizontal: 16, gap: 8 }}
    >
      {opciones.map(([k, t]) => (
        <Pressable
          key={k}
          onPress={() => onCambio(k)}
          accessibilityRole="tab"
          accessibilityState={{ selected: k === valor }}
          style={{
            minHeight: 48,
            justifyContent: 'center',
            paddingHorizontal: 16,
            borderRadius: 24,
            backgroundColor: k === valor ? c.primary : c.sunken
          }}
        >
          <Text style={[texto(14, 600), { color: k === valor ? c.onPrimary : c.ink }]}>{t}</Text>
        </Pressable>
      ))}
    </ScrollView>
  );
}

/** Ficha de un registro: título, detalle, estado y acciones. Reemplaza la fila de tabla de la web. */
export function Registro({
  titulo: t,
  detalle,
  nota,
  monto,
  estado,
  acciones,
  onPress,
  children
}: {
  titulo: string;
  detalle?: string | null;
  nota?: string | null;
  monto?: string;
  estado?: string;
  onPress?: () => void;
  children?: ReactNode;
  acciones?: ([string, () => void, ('primario' | 'secundario' | 'peligro')?] | false | null | undefined)[];
}) {
  const c = useTema(),
    A = (acciones ?? []).filter(Boolean) as [string, () => void, ('primario' | 'secundario' | 'peligro')?][];
  return (
    <Tarjeta onPress={onPress}>
      <View style={{ flexDirection: 'row', gap: 16, alignItems: 'flex-start' }}>
        <View style={{ flex: 1, gap: 4 }}>
          <Text style={[texto(16, 700), { color: c.ink }]}>{t}</Text>
          {detalle ? <Texto tenue>{detalle}</Texto> : null}
        </View>
        {monto ? <Text style={[titulo(16), { color: c.ink, fontVariant: ['tabular-nums'] }]}>{monto}</Text> : null}
      </View>
      {children}
      {nota ? <Texto tam={14}>{nota}</Texto> : null}
      {(estado || A.length > 0) && (
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 8, marginTop: 4 }}>
          {estado && <EstadoDe e={estado} />}
          <View style={{ flex: 1 }} />
          {A.map(([n, f, v]) => (
            <Boton key={n} titulo={n} pequeno variante={v ?? 'secundario'} onPress={f} />
          ))}
        </View>
      )}
    </Tarjeta>
  );
}

/** Barras horizontales con su valor. */
export function Barras({ datos, formato = n => numero(n) }: { datos: [string, number][]; formato?: (n: number) => string }) {
  const c = useTema(),
    mx = Math.max(...datos.map(d => d[1]), 1);
  return (
    <View style={{ gap: 16 }}>
      {datos.map(([n, v]) => (
        <View key={n} style={{ gap: 4 }}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 8 }}>
            <View style={{ flex: 1 }}>
              <Texto tam={14}>{n}</Texto>
            </View>
            <Texto tam={14} negrita>
              {formato(v)}
            </Texto>
          </View>
          <View style={{ height: 8, borderRadius: 4, backgroundColor: c.sunken }}>
            <View style={{ height: 8, borderRadius: 4, width: `${Math.max(1, (v / mx) * 100)}%`, backgroundColor: c.primary }} />
          </View>
        </View>
      ))}
    </View>
  );
}

/** Barras por mes; «linea» dibuja una segunda serie y «minimo» un límite. */
export function Meses({
  etiquetas,
  valores,
  linea,
  minimo,
  formato = n => numero(n)
}: {
  etiquetas: string[];
  valores: number[];
  linea?: number[];
  minimo?: number;
  formato?: (n: number) => string;
}) {
  const c = useTema(),
    W = 320,
    H = 180,
    B = 24,
    T = 20,
    mx = Math.max(...valores, minimo ?? 0, 1) * 1.1,
    paso = W / Math.max(valores.length, 1),
    y = (v: number) => T + (H - T - B) * (1 - v / mx);
  const txt = { fontFamily: FUENTES.texto[600], fontSize: 11, textAnchor: 'middle' as const };
  return (
    <View accessible accessibilityRole="image" accessibilityLabel={etiquetas.map((e, i) => `${e}: ${formato(valores[i])}`).join(', ')}>
      <Svg width="100%" viewBox={`0 0 ${W} ${H}`} style={{ aspectRatio: W / H }}>
        <Line x1={0} x2={W} y1={H - B} y2={H - B} stroke={c.line} />
        {valores.map((v, i) => (
          <Rect key={i} x={i * paso + paso * 0.2} width={paso * 0.6} y={y(v)} height={Math.max(1, H - B - y(v))} rx={4} fill={c.primary} />
        ))}
        {valores.map((v, i) => (
          <SvgText key={'v' + i} {...txt} x={(i + 0.5) * paso} y={y(v) - 6} fill={c.ink}>
            {formato(v)}
          </SvgText>
        ))}
        {etiquetas.map((e, i) => (
          <SvgText key={'e' + i} {...txt} x={(i + 0.5) * paso} y={H - 8} fill={c.muted}>
            {e}
          </SvgText>
        ))}
        {linea && <Polyline points={linea.map((v, i) => `${(i + 0.5) * paso},${y(v)}`).join(' ')} fill="none" stroke={c.gold} strokeWidth={3} />}
        {minimo != null && <Line x1={0} x2={W} y1={y(minimo)} y2={y(minimo)} stroke={c.bad} strokeWidth={2} strokeDasharray="6 4" />}
      </Svg>
    </View>
  );
}

/** Pide confirmación antes de una acción. */
export const confirmar = (t: string, detalle: string, boton: string, f: () => void) =>
  Platform.OS === 'web'
    ? void (globalThis.confirm?.(`${t}\n${detalle}`) && f())
    : Alert.alert(t, detalle, [
        { text: 'Cancelar', style: 'cancel' },
        { text: boton, onPress: f }
      ]);

export const abrirEnlace = (u: string) => void Linking.openURL(u).catch(() => undefined);
