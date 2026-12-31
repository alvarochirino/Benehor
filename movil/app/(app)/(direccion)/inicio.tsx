import { Pressable, View } from 'react-native';
import { useRouter } from 'expo-router';
import { useQuery } from '@tanstack/react-query';
import { api } from '@/api/endpoints';
import { useColeccion, useDatos } from '@/datos/colecciones';
import { PUERTAS, alertas, puerta } from '@/negocio/direccion';
import { mus, suma } from '@/formato';
import { MODULOS, rutaDe } from '@/modulos';
import { usePermisos } from '@/sesion';
import { useTema } from '@/tema';
import { Barra, Fila, Icono, Seccion, Tarjeta, Texto, Vacio } from '@/componentes/ui';
import { Vista } from '@/componentes/Vista';

/** Centro de mando: puertas de decisión y lo que requiere atención, en el orden de la web. */
export default function Mando() {
  const { ve } = usePermisos(),
    b = useDatos('benehor'),
    router = useRouter(),
    c = useTema();
  const verif = useColeccion('verif'),
    cotiza = useColeccion('cotiza'),
    desemb = useColeccion('desemb'),
    avance = useColeccion('avance'),
    lotes = useColeccion('lotes'),
    tareas = useColeccion('tareas'),
    pagos = useColeccion('pagos', ve('residentes'));
  const capex = useQuery({ queryKey: ['datos', 'capex'], queryFn: () => api.datos('capex'), staleTime: Infinity });
  const A = b
      ? alertas(b, {
          verif: verif.docs,
          cotiza: cotiza.docs,
          desemb: desemb.docs,
          avance: avance.docs,
          lotes: lotes.docs,
          tareas: tareas.docs,
          pagos: pagos.docs
        }).filter(a => ve(a.modulo))
      : [],
    [g, G] = b ? puerta('G1', b, verif.docs) : [0, 0];
  return (
    <Vista
      modulo="inicio"
      consultas={[verif, cotiza, desemb, avance, lotes, tareas, capex]}
      escena="bahia"
      titulo={g < G ? `Benehor está a ${G - g} verificaciones de la Fase 1B` : 'La puerta G1 está cerrada: la Fase 1B puede empezar'}
      cifras={[
        [
          mus(
            suma(capex.data ?? [], x => x.b),
            0
          ),
          'capital de Benehor, caso base'
        ],
        ['US$ 45,8 M', 'Fase 1 completa (1A + 1B)'],
        [`${lotes.docs.filter(l => /vendido|mora/.test(l.estado)).length} / 208`, 'lotes vendidos']
      ]}
    >
      <Seccion>Requiere decisión</Seccion>
      {A.length ? (
        A.slice(0, 8).map(a => (
          <Pressable
            key={a.texto}
            onPress={() => {
              const r = rutaDe(a.modulo);
              if (r) router.push(r as never);
            }}
            accessibilityRole="button"
          >
            <Tarjeta tono={a.grave ? 'peligro' : 'aviso'}>
              <View style={{ flexDirection: 'row', gap: 16, alignItems: 'center' }}>
                <Icono nombre="riesgo" color={a.grave ? c.bad : c.warn} />
                <View style={{ flex: 1 }}>
                  <Texto>{a.texto}</Texto>
                  <Texto tenue tam={12}>
                    {MODULOS[a.modulo]?.nombre}
                  </Texto>
                </View>
                <Icono nombre="adelante" color={c.muted} tam={18} />
              </View>
            </Tarjeta>
          </Pressable>
        ))
      ) : (
        <Vacio icono="check" titulo="Nada pendiente" />
      )}
      <Seccion>Puertas</Seccion>
      <Tarjeta onPress={ve('decisiones') ? () => router.push('/puertas') : undefined}>
        {b &&
          PUERTAS.map(([k, n]) => {
            const [x, y] = puerta(k, b, verif.docs);
            return (
              <View key={k} style={{ gap: 4 }}>
                <Fila etiqueta={`${k} · ${n}`} valor={`${x}/${y}`} fuerte />
                <Barra fraccion={x / (y || 1)} alto={6} />
              </View>
            );
          })}
      </Tarjeta>
    </Vista>
  );
}
