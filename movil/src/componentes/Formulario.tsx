import { createContext, useContext, useState, type ReactNode } from 'react';
import { Pressable, Text, View } from 'react-native';
import { mensajeDe } from '../api/cliente';
import type { ArchivoLocal } from '../api/tipos';
import { fechaLarga, hoy, mesActual, mesTexto, sumarDias } from '../formato';
import { elegirFoto, elegirPdf } from '../datos/archivos';
import { texto, titulo, useTema } from '../tema';
import { Boton, Campo, Hoja, Icono, Opciones, Texto, useMensaje } from './ui';

/**
 * Formularios en una hoja inferior, con la misma idea que forma() de la web:
 *   const abrir = useFormulario();
 *   abrir({ titulo, campos: [{ k, t, tipo, v, op, req }], alEnviar: async (d) => 'mensaje de error' | undefined, listo: 'Guardado' })
 */
export interface CampoDef {
  k: string;
  t: string;
  tipo?: 'texto' | 'numero' | 'fecha' | 'mes' | 'hora' | 'area' | 'casilla' | 'archivo' | 'clave' | 'correo';
  v?: string | number | boolean | null;
  op?: (string | [string, string])[];
  req?: boolean;
  h?: string;
  min?: number;
  max?: number;
}
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export type Valores = Record<string, any>;
interface Definicion {
  titulo: string;
  nota?: string;
  campos: CampoDef[];
  boton?: string;
  listo?: string;
  alEnviar: (d: Valores) => Promise<string | void> | string | void;
}

const Ctx = createContext<(d: Definicion) => void>(() => undefined);
export const useFormulario = () => useContext(Ctx);

export function ProveedorFormulario({ children }: { children: ReactNode }) {
  const [d, setD] = useState<(Definicion & { n: number }) | null>(null);
  return (
    <Ctx.Provider value={x => setD({ ...x, n: Date.now() })}>
      {children}
      <Hoja visible={!!d} onCerrar={() => setD(null)} titulo={d?.titulo ?? ''}>
        {d && <Cuerpo key={d.n} d={d} cerrar={() => setD(null)} />}
      </Hoja>
    </Ctx.Provider>
  );
}

const inicial = (c: CampoDef) =>
  c.tipo === 'casilla'
    ? !!c.v
    : c.op
      ? String(c.v ?? (Array.isArray(c.op[0]) ? c.op[0][0] : c.op[0]) ?? '')
      : c.v == null
        ? ''
        : c.tipo === 'numero'
          ? String(c.v).replace('.', ',')
          : String(c.v);

function Cuerpo({ d, cerrar }: { d: Definicion; cerrar: () => void }) {
  const c = useTema(),
    mostrar = useMensaje();
  const [v, setV] = useState<Valores>(() => Object.fromEntries(d.campos.map(x => [x.k, x.tipo === 'archivo' ? null : inicial(x)])));
  const [error, setError] = useState<string | null>(null),
    [enviando, setEnviando] = useState(false);
  const poner = (k: string, x: unknown) => {
    setV(s => ({ ...s, [k]: x }));
    setError(null);
  };

  const enviar = async () => {
    const s: Valores = {};
    for (const x of d.campos) {
      let y = v[x.k];
      if (x.tipo === 'numero') {
        y = String(y).trim() === '' ? null : Number(String(y).replace(/\s/g, '').replace(',', '.'));
        if (Number.isNaN(y)) return setError(`«${x.t}» debe ser un número.`);
        if (y != null && x.min != null && y < x.min) return setError(`«${x.t}»: el mínimo es ${x.min}.`);
        if (y != null && x.max != null && y > x.max) return setError(`«${x.t}»: el máximo es ${x.max}.`);
      } else if (typeof y === 'string') y = y.trim();
      if (x.req && (y == null || y === '')) return setError(`Complete «${x.t}».`);
      if (x.tipo === 'fecha' && y && Number.isNaN(Date.parse(y))) return setError(`«${x.t}» no es una fecha válida.`);
      if (x.tipo === 'hora' && y && !/^([01]\d|2[0-3]):[0-5]\d$/.test(y)) return setError(`Escriba «${x.t}» como 09:30.`);
      s[x.k] = y;
    }
    setEnviando(true);
    try {
      const m = await d.alEnviar(s);
      if (typeof m === 'string') return setError(m);
      cerrar();
      mostrar(d.listo ?? 'Guardado');
    } catch (e) {
      setError(mensajeDe(e));
    } finally {
      setEnviando(false);
    }
  };

  return (
    <>
      {d.nota && (
        <View style={{ backgroundColor: c.navy100, borderRadius: 8, padding: 16 }}>
          <Texto tam={14}>{d.nota}</Texto>
        </View>
      )}
      {d.campos.map(x => {
        const p = { etiqueta: x.t, valor: v[x.k], onCambio: (y: unknown) => poner(x.k, y), ayuda: x.h };
        if (x.tipo === 'casilla') return <Casilla key={x.k} texto={x.t} marcada={v[x.k]} onCambio={p.onCambio} />;
        if (x.tipo === 'fecha') return <CampoFecha key={x.k} {...p} />;
        if (x.tipo === 'mes') return <CampoMes key={x.k} {...p} />;
        if (x.tipo === 'archivo') return <CampoArchivo key={x.k} {...p} />;
        if (x.op) return <CampoOpciones key={x.k} {...p} op={x.op} />;
        return (
          <Campo
            key={x.k}
            etiqueta={x.t}
            value={v[x.k]}
            onChangeText={p.onCambio}
            ayuda={x.h}
            multiline={x.tipo === 'area'}
            secureTextEntry={x.tipo === 'clave'}
            autoCapitalize={x.tipo === 'clave' || x.tipo === 'correo' ? 'none' : 'sentences'}
            keyboardType={
              x.tipo === 'numero' ? 'decimal-pad' : x.tipo === 'correo' ? 'email-address' : x.tipo === 'hora' ? 'numbers-and-punctuation' : 'default'
            }
          />
        );
      })}
      {error && (
        <Text accessibilityLiveRegion="polite" style={[texto(14, 600), { color: c.bad }]}>
          {error}
        </Text>
      )}
      <Boton titulo={d.boton ?? 'Guardar'} onPress={enviar} cargando={enviando} />
    </>
  );
}

export function Casilla({
  texto: t,
  marcada,
  onCambio,
  detalle
}: {
  texto: string;
  marcada: boolean;
  onCambio?: (v: boolean) => void;
  detalle?: string;
}) {
  const c = useTema();
  return (
    <Pressable
      onPress={() => onCambio?.(!marcada)}
      disabled={!onCambio}
      accessibilityRole="checkbox"
      accessibilityState={{ checked: marcada, disabled: !onCambio }}
      style={{ flexDirection: 'row', gap: 16, alignItems: 'center', minHeight: 48 }}
    >
      <View
        style={{
          width: 24,
          height: 24,
          borderRadius: 6,
          borderWidth: 2,
          borderColor: marcada ? c.primary : c.line,
          backgroundColor: marcada ? c.primary : c.surface,
          alignItems: 'center',
          justifyContent: 'center'
        }}
      >
        {marcada && <Icono nombre="check" color={c.onPrimary} tam={16} grosor={2.6} />}
      </View>
      <View style={{ flex: 1 }}>
        <Texto>{t}</Texto>
        {detalle && (
          <Texto tenue tam={12}>
            {detalle}
          </Texto>
        )}
      </View>
    </Pressable>
  );
}

type Props = { etiqueta: string; valor: any; onCambio: (v: any) => void; ayuda?: string };

/** Hasta seis opciones cortas se ven como fichas; si son más, como lista desplegable. */
function CampoOpciones({ etiqueta, valor, onCambio, op, ayuda }: Props & { op: (string | [string, string])[] }) {
  const c = useTema(),
    [abierto, setAbierto] = useState(false);
  const L = op.map(o => (Array.isArray(o) ? { valor: String(o[0]), texto: o[1] } : { valor: o, texto: o }));
  if (L.length <= 6 && L.every(o => o.texto.length <= 26))
    return (
      <View style={{ gap: 4 }}>
        <Opciones etiqueta={etiqueta} opciones={L} valor={String(valor)} onCambio={onCambio} />
        {ayuda && (
          <Texto tenue tam={12}>
            {ayuda}
          </Texto>
        )}
      </View>
    );
  return (
    <View style={{ gap: 8 }}>
      <Text style={[texto(13, 600), { color: c.ink }]}>{etiqueta}</Text>
      <Pressable
        onPress={() => setAbierto(!abierto)}
        accessibilityRole="button"
        accessibilityState={{ expanded: abierto }}
        style={{
          minHeight: 48,
          borderRadius: 8,
          borderWidth: 1,
          borderColor: abierto ? c.gold : c.line,
          backgroundColor: c.surface,
          paddingHorizontal: 16,
          flexDirection: 'row',
          alignItems: 'center',
          gap: 8
        }}
      >
        <View style={{ flex: 1 }}>
          <Texto>{L.find(o => o.valor === String(valor))?.texto ?? 'Elegir'}</Texto>
        </View>
        <Icono nombre={abierto ? 'cerrar' : 'adelante'} color={c.muted} tam={18} />
      </Pressable>
      {abierto && (
        <View style={{ borderRadius: 8, borderWidth: 1, borderColor: c.line, backgroundColor: c.surface, overflow: 'hidden' }}>
          {L.map(o => (
            <Pressable
              key={o.valor}
              onPress={() => {
                onCambio(o.valor);
                setAbierto(false);
              }}
              accessibilityRole="menuitem"
              style={{
                minHeight: 48,
                justifyContent: 'center',
                paddingHorizontal: 16,
                paddingVertical: 8,
                backgroundColor: o.valor === String(valor) ? c.navy100 : undefined
              }}
            >
              <Texto negrita={o.valor === String(valor)}>{o.texto}</Texto>
            </Pressable>
          ))}
        </View>
      )}
      {ayuda && (
        <Texto tenue tam={12}>
          {ayuda}
        </Texto>
      )}
    </View>
  );
}

const DIAS = ['L', 'M', 'M', 'J', 'V', 'S', 'D'];
const moverMes = (p: string, n: number) => {
  const [a, m] = p.split('-').map(Number);
  return new Date(Date.UTC(a, m - 1 + n, 1)).toISOString().slice(0, 7);
};

/** Calendario propio: se ve igual en iOS, Android y web, sin módulos nativos. */
export function CampoFecha({ etiqueta, valor, onCambio, ayuda }: Props) {
  const c = useTema(),
    [abierto, setAbierto] = useState(false),
    [mes, setMes] = useState((valor || hoy()).slice(0, 7));
  const [a, m] = mes.split('-').map(Number),
    primero = (new Date(Date.UTC(a, m - 1, 1)).getUTCDay() + 6) % 7,
    dias = new Date(Date.UTC(a, m, 0)).getUTCDate();
  const elegir = (f: string) => {
    onCambio(f);
    setMes(f.slice(0, 7));
    setAbierto(false);
  };
  return (
    <View style={{ gap: 8 }}>
      <Text style={[texto(13, 600), { color: c.ink }]}>{etiqueta}</Text>
      <Pressable
        onPress={() => setAbierto(!abierto)}
        accessibilityRole="button"
        accessibilityLabel={`${etiqueta}: ${valor ? fechaLarga(valor) : 'sin fecha'}`}
        style={{
          minHeight: 48,
          borderRadius: 8,
          borderWidth: 1,
          borderColor: abierto ? c.gold : c.line,
          backgroundColor: c.surface,
          paddingHorizontal: 16,
          flexDirection: 'row',
          alignItems: 'center'
        }}
      >
        <View style={{ flex: 1 }}>
          <Texto>{valor ? fechaLarga(valor) : 'Elegir fecha'}</Texto>
        </View>
        <Icono nombre="alquiler" color={c.muted} tam={20} />
      </Pressable>
      {abierto && (
        <View style={{ borderRadius: 16, borderWidth: 1, borderColor: c.line, backgroundColor: c.surface, padding: 8 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center' }}>
            <Boton titulo="‹" variante="fantasma" pequeno onPress={() => setMes(moverMes(mes, -1))} />
            <Text style={[titulo(16), { flex: 1, textAlign: 'center', color: c.ink }]}>{mesTexto(mes)}</Text>
            <Boton titulo="›" variante="fantasma" pequeno onPress={() => setMes(moverMes(mes, 1))} />
          </View>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap' }}>
            {DIAS.map((d, i) => (
              <Text key={i} style={[texto(12, 600), { width: `${100 / 7}%`, textAlign: 'center', color: c.muted, paddingVertical: 4 }]}>
                {d}
              </Text>
            ))}
            {Array.from({ length: primero }, (_, i) => (
              <View key={'v' + i} style={{ width: `${100 / 7}%` }} />
            ))}
            {Array.from({ length: dias }, (_, i) => {
              const f = `${mes}-${String(i + 1).padStart(2, '0')}`,
                sel = f === valor;
              return (
                <Pressable
                  key={f}
                  onPress={() => elegir(f)}
                  accessibilityRole="button"
                  accessibilityLabel={fechaLarga(f)}
                  accessibilityState={{ selected: sel }}
                  style={{
                    width: `${100 / 7}%`,
                    height: 40,
                    alignItems: 'center',
                    justifyContent: 'center',
                    borderRadius: 8,
                    backgroundColor: sel ? c.primary : undefined,
                    borderWidth: f === hoy() ? 1 : 0,
                    borderColor: c.primary
                  }}
                >
                  <Text style={[texto(14, sel ? 700 : 500), { color: sel ? c.onPrimary : c.ink }]}>{i + 1}</Text>
                </Pressable>
              );
            })}
          </View>
          <View style={{ flexDirection: 'row', gap: 8, paddingTop: 8 }}>
            {[
              ['Ayer', -1],
              ['Hoy', 0],
              ['Mañana', 1]
            ].map(([t, n]) => (
              <View key={t} style={{ flex: 1 }}>
                <Boton titulo={String(t)} variante="secundario" pequeno onPress={() => elegir(sumarDias(hoy(), Number(n)))} />
              </View>
            ))}
          </View>
        </View>
      )}
      {ayuda && (
        <Texto tenue tam={12}>
          {ayuda}
        </Texto>
      )}
    </View>
  );
}

function CampoMes({ etiqueta, valor, onCambio }: Props) {
  const c = useTema(),
    v = valor || mesActual();
  return (
    <View style={{ gap: 8 }}>
      <Text style={[texto(13, 600), { color: c.ink }]}>{etiqueta}</Text>
      <View style={{ flexDirection: 'row', alignItems: 'center', borderRadius: 8, borderWidth: 1, borderColor: c.line, backgroundColor: c.surface }}>
        <Boton titulo="‹" variante="fantasma" onPress={() => onCambio(moverMes(v, -1))} />
        <Text style={[texto(16, 600), { flex: 1, textAlign: 'center', color: c.ink }]}>{mesTexto(v)}</Text>
        <Boton titulo="›" variante="fantasma" deshabilitado={v >= mesActual()} onPress={() => onCambio(moverMes(v, 1))} />
      </View>
    </View>
  );
}

function CampoArchivo({ etiqueta, valor, onCambio, ayuda }: Props) {
  const c = useTema(),
    mostrar = useMensaje(),
    a = valor as ArchivoLocal | null;
  const elegir = async (o: 'camara' | 'galeria' | 'pdf') => {
    try {
      const r = o === 'pdf' ? await elegirPdf() : await elegirFoto(o);
      if (r) onCambio(r);
    } catch (e) {
      mostrar(mensajeDe(e));
    }
  };
  return (
    <View style={{ gap: 8 }}>
      <Text style={[texto(13, 600), { color: c.ink }]}>{etiqueta}</Text>
      {a ? (
        <View
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            gap: 8,
            borderRadius: 8,
            borderWidth: 1,
            borderColor: c.ok,
            padding: 8,
            paddingLeft: 16
          }}
        >
          <Icono nombre={a.tipo === 'application/pdf' ? 'documento' : 'galeria'} color={c.ok} />
          <View style={{ flex: 1 }}>
            <Texto tam={14}>{a.tipo === 'application/pdf' ? a.nombre : 'Foto lista para enviar'}</Texto>
          </View>
          <Boton titulo="Cambiar" variante="fantasma" pequeno onPress={() => onCambio(null)} />
        </View>
      ) : (
        <View style={{ flexDirection: 'row', gap: 8 }}>
          {(
            [
              ['camara', 'Cámara', 'camara'],
              ['galeria', 'Galería', 'galeria'],
              ['pdf', 'PDF', 'documento']
            ] as const
          ).map(([o, t, i]) => (
            <View key={o} style={{ flex: 1 }}>
              <Boton titulo={t} icono={i} variante="secundario" pequeno onPress={() => elegir(o)} />
            </View>
          ))}
        </View>
      )}
      {ayuda && (
        <Texto tenue tam={12}>
          {ayuda}
        </Texto>
      )}
    </View>
  );
}
