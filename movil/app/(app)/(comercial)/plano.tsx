import { useMemo, useState } from 'react';
import { ScrollView, View, useWindowDimensions } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { useLocalSearchParams } from 'expo-router';
import { useColeccion, useDatos } from '@/datos/colecciones';
import { FichaLote } from '@/componentes/FichaLote';
import { COLOR_LOTE, ESTADO_LOTE, unirLotes } from '@/negocio/lotes';
import { numero, usd } from '@/formato';
import { ANCHO_MAX } from '@/tema';
import { Boton, Campo, Hoja, Tarjeta, Texto } from '@/componentes/ui';
import { Pestanas, Registro } from '@/componentes/listas';
import { Vista } from '@/componentes/Vista';

/** Plano maestro: toque un lote para ver su ficha y, si su perfil puede, reservarlo o venderlo. */
export default function Plano() {
  const q = useColeccion('lotes'),
    base = useDatos('lotes'),
    pl = useDatos('plano'),
    b = useDatos('benehor'),
    ancho = Math.min(useWindowDimensions().width, ANCHO_MAX) - 32;
  const { lote } = useLocalSearchParams<{ lote?: string }>();
  const [sel, setSel] = useState<number | null>(Number(lote) || null),
    [zoom, setZoom] = useState(1),
    [capa, setCapa] = useState<'sector' | 'estado'>('sector'),
    [t, setT] = useState(''),
    [f, setF] = useState('todos');
  const L = useMemo(() => unirLotes(base, q.docs), [base, q.docs]),
    color = Object.fromEntries((b?.sectores ?? []).map(s => [s.id, s.color]));
  const V = L.filter(
      l => (f === 'todos' || l.estado === f) && (!t || String(l.n).startsWith(t) || (l.comprador ?? '').toLowerCase().includes(t.toLowerCase()))
    ),
    W = Math.min(ancho, 900) * zoom,
    x = L.find(l => l.n === sel);
  const cuenta = (e: string) => L.filter(l => l.estado === e).length;
  return (
    <Vista
      modulo="plano"
      consultas={[q]}
      escena="plano"
      titulo="Plano y lotes"
      subtitulo="208 lotes georreferenciados en UTM 16N."
      cifras={[
        [String(cuenta('disponible')), 'lotes disponibles'],
        [String(cuenta('reservado')), 'reservados'],
        [String(cuenta('vendido') + cuenta('mora')), 'vendidos']
      ]}
    >
      <Pestanas
        valor={capa}
        onCambio={setCapa}
        opciones={[
          ['sector', 'Por uso'],
          ['estado', 'Por estado']
        ]}
      />
      <View style={{ height: 380, borderRadius: 16, overflow: 'hidden', backgroundColor: '#DCEBE9' }}>
        <ScrollView nestedScrollEnabled maximumZoomScale={1}>
          <ScrollView horizontal nestedScrollEnabled>
            <Svg width={W} height={(W * 1262) / 1470} viewBox="118 66 1470 1262">
              {pl && (
                <>
                  <Path d={pl.water} fill="#A9D3D6" fillRule="evenodd" />
                  <Path d={pl.deep} fill="#7FBFC6" fillRule="evenodd" />
                  <Path d={pl.green} fill="#BCD6B4" fillRule="evenodd" />
                  <Path d={pl.strip} fill="#B9BFC0" fillRule="evenodd" />
                  <Path d={pl.perim} stroke="#0B2427" strokeWidth={2.5} strokeDasharray="10 6" fill="none" />
                </>
              )}
              {L.map(l => (
                <Path
                  key={l.n}
                  d={l.d}
                  fill={capa === 'estado' ? COLOR_LOTE[l.estado] : (color[l.s] ?? '#9ed0c9')}
                  stroke={l.n === sel ? '#C8451D' : '#FFFFFF'}
                  strokeWidth={l.n === sel ? 6 : 1.5}
                  onPress={() => setSel(l.n)}
                  accessibilityLabel={`Lote ${l.n}`}
                />
              ))}
            </Svg>
          </ScrollView>
        </ScrollView>
        <View style={{ position: 'absolute', right: 8, bottom: 8, flexDirection: 'row', gap: 8 }}>
          <Boton titulo="−" pequeno variante="secundario" deshabilitado={zoom <= 1} onPress={() => setZoom(Math.max(1, zoom / 1.6))} />
          <Boton titulo="+" pequeno variante="secundario" deshabilitado={zoom >= 6} onPress={() => setZoom(Math.min(6.6, zoom * 1.6))} />
        </View>
      </View>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 16 }}>
        {(capa === 'estado'
          ? (Object.keys(ESTADO_LOTE) as (keyof typeof ESTADO_LOTE)[]).map(e => [ESTADO_LOTE[e], COLOR_LOTE[e]])
          : (b?.sectores ?? []).filter(s => s.id !== 'S8').map(s => [s.n, s.color])
        ).map(([n, k]) => (
          <View key={n} style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
            <View style={{ width: 12, height: 12, borderRadius: 3, backgroundColor: k }} />
            <Texto tam={12}>{n}</Texto>
          </View>
        ))}
      </View>
      <Campo etiqueta="Buscar lote o comprador" value={t} onChangeText={setT} placeholder="101" />
      <Pestanas
        valor={f}
        onCambio={setF}
        opciones={[
          ['todos', 'Todos'],
          ['disponible', 'Disponibles'],
          ['reservado', 'Reservados'],
          ['vendido', 'Vendidos'],
          ['mora', 'En mora']
        ]}
      />
      {V.slice(0, 40).map(l => (
        <Registro
          key={l.n}
          titulo={`Lote ${l.n}`}
          detalle={`${b?.sectores.find(s => s.id === l.s)?.n ?? l.s}, ${numero(l.ac, 2)} acres${l.comprador ? `. ${l.comprador}` : ''}`}
          monto={l.precio ? usd(l.precio, 0) : undefined}
          estado={ESTADO_LOTE[l.estado]}
          onPress={() => setSel(l.n)}
        />
      ))}
      {V.length > 40 && (
        <Tarjeta>
          <Texto tenue>Se muestran 40 de {V.length}. Use el buscador para acotar.</Texto>
        </Tarjeta>
      )}
      {!!sel && (
        <Hoja visible titulo={`Lote ${sel}`} onCerrar={() => setSel(null)}>
          {x && <FichaLote l={x} b={b} cerrar={() => setSel(null)} />}
        </Hoja>
      )}
    </Vista>
  );
}
