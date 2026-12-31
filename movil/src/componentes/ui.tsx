import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from 'react';
import {
  ActivityIndicator,
  Animated,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  RefreshControl,
  ScrollView,
  Text,
  TextInput,
  View,
  type TextInputProps,
  type ViewStyle
} from 'react-native';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Icono, type NombreIcono } from './iconos';
import { ANCHO_MAX, BARRA, RADIO, etiqueta, texto, tinte, titulo, useTema } from '../tema';
import { Escena, Vidrio, type NombreEscena } from './escena';
import { mensajeDe } from '../api/cliente';
import { Campana } from '../notificaciones/Campana';

export { Icono, type NombreIcono };

/**
 * Pantalla en capas: escena a pantalla completa → título y cifras sobre la imagen → hoja de vidrio con el contenido.
 * `cifras`: la primera es la principal y se muestra más grande.
 */
export function Pantalla({
  antetitulo,
  titulo: t,
  subtitulo,
  volver,
  children,
  sinCampana,
  onRefrescar,
  refrescando,
  cifras,
  escena
}: {
  antetitulo?: string;
  titulo: string;
  subtitulo?: string;
  volver?: boolean;
  children: ReactNode;
  sinCampana?: boolean;
  onRefrescar?: () => void;
  refrescando?: boolean;
  cifras?: { valor: string; texto: string }[];
  escena?: NombreEscena;
}) {
  const router = useRouter();
  const ins = useSafeAreaInsets();
  const sombraTexto = { textShadowColor: 'rgba(2,22,24,0.6)', textShadowRadius: 12, textShadowOffset: { width: 0, height: 1 } };
  return (
    <View style={{ flex: 1, backgroundColor: '#06282B' }}>
      <Escena nombre={escena} />
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={{ flexGrow: 1, paddingTop: ins.top }}
          refreshControl={
            onRefrescar ? (
              <RefreshControl
                refreshing={!!refrescando}
                onRefresh={onRefrescar}
                tintColor="#FFFFFF"
                colors={['#0B7F79']}
                progressViewOffset={ins.top}
              />
            ) : undefined
          }
        >
          <View
            style={{
              width: '100%',
              maxWidth: ANCHO_MAX,
              alignSelf: 'center',
              paddingHorizontal: 24,
              paddingTop: volver ? 8 : 40,
              paddingBottom: 24,
              gap: 8
            }}
          >
            {volver && (
              <Pressable
                onPress={() => (router.canGoBack() ? router.back() : router.replace('/'))}
                accessibilityRole="button"
                accessibilityLabel="Volver"
                style={{
                  flexDirection: 'row',
                  alignItems: 'center',
                  gap: 4,
                  alignSelf: 'flex-start',
                  marginLeft: -8,
                  minHeight: 48,
                  paddingRight: 16
                }}
              >
                <Icono nombre="atras" color="#FFFFFF" />
                <Text style={[texto(16, 600), { color: '#FFFFFF' }]}>Volver</Text>
              </Pressable>
            )}
            {!volver && !sinCampana && <Campana />}
            {antetitulo && <Text style={[etiqueta(), { color: '#D2E7E4' }, sombraTexto]}>{antetitulo}</Text>}
            <Text accessibilityRole="header" style={[titulo(32), { color: '#FFFFFF' }, sombraTexto]}>
              {t}
            </Text>
            {subtitulo && <Text style={[texto(16), { color: '#E3F2F0' }, sombraTexto]}>{subtitulo}</Text>}
            {!!cifras?.length && (
              <Vidrio tipo="navegacion" estilo={{ borderRadius: RADIO.hoja, marginTop: 16, borderWidth: 1, borderColor: 'rgba(255,255,255,0.14)' }}>
                <View style={{ flexDirection: 'row', flexWrap: 'wrap', padding: 16, rowGap: 16 }}>
                  {cifras.map((x, i) => (
                    <View key={x.texto} style={i === 0 ? { width: '100%' } : { flexGrow: 1, flexBasis: '44%', paddingRight: 8 }}>
                      <Text
                        numberOfLines={1}
                        adjustsFontSizeToFit
                        style={[titulo(i === 0 ? 32 : 20), { color: '#FFFFFF', fontVariant: ['tabular-nums'] }]}
                      >
                        {x.valor}
                      </Text>
                      <Text style={[texto(14), { color: '#D2E7E4' }]}>{x.texto}</Text>
                    </View>
                  ))}
                </View>
              </Vidrio>
            )}
          </View>
          <Vidrio tipo="hoja" estilo={{ flexGrow: 1, borderTopLeftRadius: RADIO.hoja, borderTopRightRadius: RADIO.hoja }}>
            <View
              style={{
                width: '100%',
                maxWidth: ANCHO_MAX,
                alignSelf: 'center',
                padding: 16,
                paddingTop: 24,
                paddingBottom: ins.bottom + BARRA + 32,
                gap: 16
              }}
            >
              {children}
            </View>
          </Vidrio>
        </ScrollView>
      </KeyboardAvoidingView>
    </View>
  );
}

export function Tarjeta({
  children,
  estilo,
  tono,
  onPress
}: {
  children: ReactNode;
  estilo?: ViewStyle;
  tono?: 'aviso' | 'peligro' | 'ok' | 'marca';
  onPress?: () => void;
}) {
  const c = useTema();
  const bg =
    tono === 'aviso'
      ? tinte(c.warn, 10)
      : tono === 'peligro'
        ? tinte(c.bad, 9)
        : tono === 'ok'
          ? tinte(c.ok, 9)
          : tono === 'marca'
            ? c.navy100
            : c.surface;
  const caja: ViewStyle = {
    backgroundColor: bg,
    borderRadius: RADIO.tarjeta,
    borderWidth: 1,
    borderColor: c.line,
    padding: 16,
    gap: 8,
    ...c.sombra,
    ...estilo
  };
  if (!onPress) return <View style={caja}>{children}</View>;
  return (
    <Pressable onPress={onPress} accessibilityRole="button" style={({ pressed }) => [caja, pressed && { opacity: 0.85 }]}>
      {children}
    </Pressable>
  );
}

export function Seccion({ children }: { children: ReactNode }) {
  const c = useTema();
  return <Text style={[titulo(20), { color: c.ink, marginTop: 16 }]}>{children}</Text>;
}

export function Texto({
  children,
  tenue,
  negrita,
  tam,
  centro,
  color
}: {
  children: ReactNode;
  tenue?: boolean;
  negrita?: boolean;
  tam?: number;
  centro?: boolean;
  color?: string;
}) {
  const c = useTema();
  const s = tam ?? (tenue ? 14 : 16);
  return (
    <Text style={[texto(s, negrita ? 700 : 400), { color: color ?? (tenue ? c.muted : c.ink), textAlign: centro ? 'center' : 'left' }]}>
      {children}
    </Text>
  );
}

export function Etiqueta({ children, color }: { children: ReactNode; color?: string }) {
  const c = useTema();
  return <Text style={[etiqueta(), { color: color ?? c.muted }]}>{children}</Text>;
}

/** Fila «etiqueta : valor» (lista .kv de la web). */
export function Fila({ etiqueta: e, valor, fuerte }: { etiqueta: string; valor: ReactNode; fuerte?: boolean }) {
  const c = useTema();
  return (
    <View
      style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 16, paddingVertical: 8, borderBottomWidth: 1, borderBottomColor: c.line }}
    >
      <Text style={[texto(14), { color: c.muted, flexShrink: 1 }]}>{e}</Text>
      {typeof valor === 'string' || typeof valor === 'number' ? (
        <Text style={[texto(14, fuerte ? 700 : 600), { color: c.ink, textAlign: 'right', flexShrink: 1 }]}>{valor}</Text>
      ) : (
        valor
      )}
    </View>
  );
}

type Variante = 'primario' | 'secundario' | 'peligro' | 'fantasma' | 'dorado';
export function Boton({
  titulo: t,
  onPress,
  variante = 'primario',
  deshabilitado,
  cargando,
  pequeno,
  icono
}: {
  titulo: string;
  onPress: () => void;
  variante?: Variante;
  deshabilitado?: boolean;
  cargando?: boolean;
  pequeno?: boolean;
  icono?: NombreIcono;
}) {
  const c = useTema();
  const fondo = { primario: c.primary, dorado: c.gold, secundario: c.surface, peligro: c.surface, fantasma: 'transparent' }[variante];
  const tinta = { primario: c.onPrimary, dorado: '#FFFFFF', secundario: c.navy, peligro: c.bad, fantasma: c.navy }[variante];
  const borde = variante === 'secundario' || variante === 'peligro' ? c.line : 'transparent';
  const inactivo = deshabilitado || cargando;
  return (
    <Pressable
      onPress={onPress}
      disabled={inactivo}
      accessibilityRole="button"
      accessibilityState={{ disabled: !!inactivo, busy: !!cargando }}
      style={({ pressed }) => ({
        minHeight: pequeno ? 40 : 48,
        paddingHorizontal: pequeno ? 14 : 18,
        borderRadius: RADIO.boton,
        backgroundColor: fondo,
        borderWidth: 1,
        borderColor: borde,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 8,
        opacity: inactivo ? 0.5 : pressed ? 0.85 : 1
      })}
    >
      {cargando ? <ActivityIndicator color={tinta} /> : icono ? <Icono nombre={icono} color={tinta} tam={18} /> : null}
      <Text style={[texto(pequeno ? 13 : 15, 700), { color: tinta }]}>{t}</Text>
    </Pressable>
  );
}

export function Campo({ etiqueta: e, error, ayuda, ...props }: TextInputProps & { etiqueta: string; error?: string | null; ayuda?: string }) {
  const c = useTema();
  const [foco, setFoco] = useState(false);
  return (
    <View style={{ gap: 8 }}>
      <Text style={[texto(13, 600), { color: c.ink }]}>{e}</Text>
      <TextInput
        placeholderTextColor={c.muted}
        {...props}
        onFocus={ev => {
          setFoco(true);
          props.onFocus?.(ev);
        }}
        onBlur={ev => {
          setFoco(false);
          props.onBlur?.(ev);
        }}
        style={[
          texto(16),
          {
            minHeight: props.multiline ? 96 : 48,
            borderRadius: RADIO.boton,
            borderWidth: 1,
            paddingHorizontal: 16,
            paddingVertical: 8,
            borderColor: error ? c.bad : foco ? c.gold : c.line,
            backgroundColor: c.surface,
            color: c.ink,
            textAlignVertical: props.multiline ? 'top' : 'center'
          }
        ]}
      />
      {error ? (
        <Text style={[texto(13, 500), { color: c.bad }]}>{error}</Text>
      ) : ayuda ? (
        <Text style={[texto(12), { color: c.muted }]}>{ayuda}</Text>
      ) : null}
    </View>
  );
}

/** Opciones en chips (una sola elegida). */
export function Opciones<T extends string>({
  etiqueta: e,
  opciones,
  valor,
  onCambio
}: {
  etiqueta: string;
  opciones: { valor: T; texto: string }[];
  valor: T | null;
  onCambio: (v: T) => void;
}) {
  const c = useTema();
  return (
    <View style={{ gap: 8 }}>
      <Text style={[texto(13, 600), { color: c.ink }]}>{e}</Text>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
        {opciones.map(o => {
          const sel = o.valor === valor;
          return (
            <Pressable
              key={o.valor}
              onPress={() => onCambio(o.valor)}
              accessibilityRole="radio"
              accessibilityState={{ selected: sel }}
              style={{
                minHeight: 40,
                paddingHorizontal: 16,
                borderRadius: RADIO.chip,
                borderWidth: 1.5,
                justifyContent: 'center',
                borderColor: sel ? c.navy : c.line,
                backgroundColor: sel ? c.navy100 : c.surface
              }}
            >
              <Text style={[texto(14, sel ? 700 : 500), { color: sel ? c.navy : c.ink }]}>{o.texto}</Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

/** Píldora de estado con punto de color (pill de la web). */
export function Estado({ texto: t, color }: { texto: string; color: string }) {
  const c = useTema();
  return (
    <View
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        gap: 8,
        alignSelf: 'flex-start',
        paddingHorizontal: 8,
        paddingVertical: 4,
        borderRadius: RADIO.chip,
        backgroundColor: tinte(color, 12)
      }}
    >
      <View style={{ width: 7, height: 7, borderRadius: 4, backgroundColor: color }} />
      <Text style={[texto(12, 600), { color: c.ink }]}>{t}</Text>
    </View>
  );
}
/** Color de cualquier estado del sistema; el mismo criterio que la web (ok, av, mal). */
export function colorEstado(c: ReturnType<typeof useTema>, e: string): string {
  if (/Pagado|Validad|Completad|Certificad|Cerrad|Verificad|Hecha|Vendido|Reservó|Al día|Con respaldo|Elegible|Activo/.test(e)) return c.ok;
  if (/Rechazad|Vencid|mora|Observad|Crític|Atrasad|No asistió|Sin respaldo|Bajo/.test(e)) return c.bad;
  if (/Cancelad|Disponible|Inactivo|Bloqueado/.test(e)) return c.muted;
  return c.warn;
}
export function EstadoDe({ e }: { e: string }) {
  return <Estado texto={e} color={colorEstado(useTema(), e)} />;
}

export function Barra({ fraccion, color, alto = 10 }: { fraccion: number; color?: string; alto?: number }) {
  const c = useTema();
  return (
    <View
      style={{ height: alto, borderRadius: alto, backgroundColor: c.sunken, overflow: 'hidden' }}
      accessibilityRole="progressbar"
      accessibilityValue={{ min: 0, max: 100, now: Math.round(fraccion * 100) }}
    >
      <View style={{ width: `${Math.max(0, Math.min(1, fraccion)) * 100}%`, height: '100%', backgroundColor: color ?? c.gold, borderRadius: alto }} />
    </View>
  );
}

/** Indicador (kpi de la web). */
export function Indicador({ titulo: t, valor, detalle, color }: { titulo: string; valor: string; detalle?: string; color?: string }) {
  const c = useTema();
  return (
    <View
      style={{
        flex: 1,
        minWidth: 140,
        backgroundColor: c.surface,
        borderRadius: RADIO.tarjeta,
        borderWidth: 1,
        borderColor: c.line,
        padding: 16,
        gap: 4
      }}
    >
      <Text style={[etiqueta(), { color: c.muted }]}>{t}</Text>
      <Text style={[texto(20, 700), { color: color ?? c.ink }]}>{valor}</Text>
      {detalle && <Text style={[texto(12), { color: c.muted }]}>{detalle}</Text>}
    </View>
  );
}

export function Cargando({ texto: t = 'Cargando…' }: { texto?: string }) {
  return (
    <View style={{ flex: 1, minHeight: 200, alignItems: 'center', justifyContent: 'center', gap: 16, backgroundColor: '#06282B' }}>
      <Escena />
      <ActivityIndicator size="large" color="#FFFFFF" />
      <Text style={[texto(16), { color: '#FFFFFF' }]}>{t}</Text>
    </View>
  );
}

export function ErrorVista({ error, reintentar }: { error: unknown; reintentar?: () => void }) {
  return (
    <Tarjeta tono="peligro">
      <Texto negrita>No se pudo cargar.</Texto>
      <Texto tenue>{mensajeDe(error)}</Texto>
      {reintentar && <Boton titulo="Reintentar" variante="secundario" pequeno onPress={reintentar} />}
    </Tarjeta>
  );
}

export function Vacio({ icono, titulo: t, texto: d }: { icono: NombreIcono; titulo: string; texto?: string }) {
  const c = useTema();
  return (
    <View style={{ alignItems: 'center', gap: 8, paddingVertical: 32 }}>
      <View style={{ width: 56, height: 56, borderRadius: 28, backgroundColor: c.navy100, alignItems: 'center', justifyContent: 'center' }}>
        <Icono nombre={icono} color={c.navy} tam={26} />
      </View>
      <Text style={[texto(15, 700), { color: c.ink }]}>{t}</Text>
      {d && <Text style={[texto(13), { color: c.muted, textAlign: 'center', maxWidth: 300 }]}>{d}</Text>}
    </View>
  );
}

// ---------- Mensaje emergente (toast) ----------
const CtxMensaje = createContext<(m: string) => void>(() => undefined);
export const useMensaje = () => useContext(CtxMensaje);

export function ProveedorMensajes({ children }: { children: ReactNode }) {
  const c = useTema();
  const ins = useSafeAreaInsets();
  const [msg, setMsg] = useState<string | null>(null);
  const op = useRef(new Animated.Value(0)).current;
  const t = useRef<ReturnType<typeof setTimeout> | null>(null);
  const mostrar = useCallback(
    (m: string) => {
      setMsg(m);
      Animated.timing(op, { toValue: 1, duration: 160, useNativeDriver: Platform.OS !== 'web' }).start();
      if (t.current) clearTimeout(t.current);
      t.current = setTimeout(
        () => Animated.timing(op, { toValue: 0, duration: 200, useNativeDriver: Platform.OS !== 'web' }).start(() => setMsg(null)),
        3200
      );
    },
    [op]
  );
  useEffect(
    () => () => {
      if (t.current) clearTimeout(t.current);
    },
    []
  );
  return (
    <CtxMensaje.Provider value={mostrar}>
      {children}
      {msg && (
        <Animated.View
          pointerEvents="none"
          accessibilityLiveRegion="polite"
          style={{
            position: 'absolute',
            left: 16,
            right: 16,
            bottom: ins.bottom + BARRA + 24,
            opacity: op,
            backgroundColor: c.navy900,
            borderRadius: 8,
            paddingHorizontal: 16,
            paddingVertical: 16,
            ...c.sombra
          }}
        >
          <Text style={[texto(14, 600), { color: '#FFFFFF', textAlign: 'center' }]}>{msg}</Text>
        </Animated.View>
      )}
    </CtxMensaje.Provider>
  );
}

// ---------- Hoja inferior ----------
export function Hoja({ visible, onCerrar, titulo: t, children }: { visible: boolean; onCerrar: () => void; titulo: string; children: ReactNode }) {
  const c = useTema();
  const ins = useSafeAreaInsets();
  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onCerrar}>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <Pressable style={{ flex: 1, backgroundColor: 'rgba(2,20,22,.6)' }} onPress={onCerrar} accessibilityLabel="Cerrar" />
        <View
          style={{
            width: '100%',
            maxWidth: ANCHO_MAX,
            alignSelf: 'center',
            backgroundColor: c.bg,
            borderTopLeftRadius: 24,
            borderTopRightRadius: 24,
            padding: 24,
            paddingBottom: ins.bottom + 24,
            gap: 16,
            maxHeight: '88%'
          }}
        >
          <View style={{ alignSelf: 'center', width: 40, height: 4, borderRadius: 2, backgroundColor: c.line }} />
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
            <Text style={[titulo(24), { color: c.ink, flexShrink: 1 }]}>{t}</Text>
            <Pressable onPress={onCerrar} hitSlop={10} accessibilityRole="button" accessibilityLabel="Cerrar">
              <Icono nombre="cerrar" color={c.muted} />
            </Pressable>
          </View>
          <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ gap: 16 }}>
            {children}
          </ScrollView>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}
