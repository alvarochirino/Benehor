import { useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { api } from '@/api/endpoints';
import { useDatos } from '@/datos/colecciones';
import { mus, numero, suma } from '@/formato';
import { Campo, Fila, Tarjeta, Texto, Vacio } from '@/componentes/ui';
import { Barras, Pestanas, Registro } from '@/componentes/listas';
import { Vista } from '@/componentes/Vista';

/** Costos partida por partida, con banda baja, base y alta (estimación Rev. 2). */
export default function Costos() {
  const q = useQuery({ queryKey: ['datos', 'capex'], queryFn: () => api.datos('capex'), staleTime: Infinity }),
    b = useDatos('benehor'),
    [g, setG] = useState('todos'),
    [t, setT] = useState('');
  const C = q.data ?? [],
    L = useMemo(() => C.filter(c => (g === 'todos' || c.g === g) && (!t || c.n.toLowerCase().includes(t.toLowerCase()))), [C, g, t]),
    G = Object.entries(b?.grupos ?? {});
  return (
    <Vista
      modulo="costos"
      consultas={[q]}
      escena="bahia"
      titulo="Costos"
      subtitulo={`${C.length} partidas del capital de Benehor.`}
      cifras={[
        [mus(suma(L, c => c.b)), g === 'todos' ? 'caso base' : (b?.grupos[g] ?? '')],
        [mus(suma(L, c => c.lo)), 'banda baja'],
        [mus(suma(L, c => c.hi)), 'banda alta']
      ]}
    >
      <Pestanas valor={g} onCambio={setG} opciones={[['todos', 'Todos'], ...G.map(([k, n]) => [k, n] as [string, string])]} />
      {g === 'todos' && !t && (
        <Tarjeta>
          <Barras
            formato={n => mus(n, 1)}
            datos={G.map(
              ([k, n]) =>
                [
                  n,
                  suma(
                    C.filter(c => c.g === k),
                    c => c.b
                  )
                ] as [string, number]
            ).sort((a, z) => z[1] - a[1])}
          />
        </Tarjeta>
      )}
      <Campo etiqueta="Buscar partida" value={t} onChangeText={setT} />
      {(g !== 'todos' || t) &&
        (L.length ? (
          L.map(c => (
            <Registro key={c.id} titulo={c.n} detalle={`${c.id}, ${numero(c.q)} ${c.u}`} monto={mus(c.b)}>
              <Fila etiqueta="Banda" valor={`${mus(c.lo)} a ${mus(c.hi)}`} />
            </Registro>
          ))
        ) : (
          <Vacio icono="suma" titulo="Sin resultados" />
        ))}
      {g === 'todos' && !t && (
        <Texto tenue tam={12}>
          Elija un grupo o busque una partida para ver el detalle.
        </Texto>
      )}
    </Vista>
  );
}
