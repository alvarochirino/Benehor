import { View } from 'react-native';
import { uid, useColeccion, useDatos, useGuardar } from '@/datos/colecciones';
import { useFormulario } from '@/componentes/Formulario';
import { CRITERIOS, puntaje } from '@/negocio/finanzas';
import { hoy, mus, numero, pct, usd } from '@/formato';
import { usePermisos } from '@/sesion';
import { Boton, EstadoDe, Fila, Seccion, Tarjeta, Texto } from '@/componentes/ui';
import { Registro, confirmar } from '@/componentes/listas';
import { Vista } from '@/componentes/Vista';

/** Ofertas por paquete: tres comparables y 70 puntos como mínimo para adjudicar. */
export default function Cotizaciones() {
  const q = useColeccion('cotiza'),
    b = useDatos('benehor'),
    w = usePermisos().puede('tdr'),
    { guardar, borrar } = useGuardar(),
    abrir = useFormulario();
  const registrar = (paq: string) =>
    abrir({
      titulo: `Oferta para ${paq}`,
      campos: [
        { k: 'of', t: 'Oferente', req: true },
        { k: 'monto', t: 'Monto (US$)', tipo: 'numero', min: 1, req: true },
        { k: 'plazo', t: 'Plazo (meses)', tipo: 'numero', min: 1, req: true },
        { k: 'f', t: 'Fecha', tipo: 'fecha', req: true, v: hoy() },
        ...CRITERIOS.map(([k, t, p]) => ({ k, t: `${t} (0 a 100)`, tipo: 'numero' as const, min: 0, max: 100, v: 70, h: `Peso ${p}` }))
      ],
      alEnviar: d => guardar('cotiza', uid('Q'), { ...(d as any), paq }, `Oferta de ${d.of} para ${paq}: ${usd(d.monto, 0)}`, 'tdr')
    });
  return (
    <Vista
      modulo="tdr"
      consultas={[q]}
      escena="plano"
      titulo="Cotizaciones"
      subtitulo="Tres ofertas comparables por paquete y puntaje mínimo de 70 sobre 100."
    >
      {(b?.paq ?? []).map(p => {
        const L = q.docs.filter(x => x.paq === p.id);
        return (
          <View key={p.id} style={{ gap: 8 }}>
            <Seccion>
              {p.id} · {p.n}
            </Seccion>
            <Tarjeta>
              <Texto tenue>
                {p.m}. Referencia {mus((p.b ?? 0) * 1e6)}.
              </Texto>
              <EstadoDe e={L.length >= 3 ? 'Completado: 3 ofertas' : `${L.length} de 3 ofertas`} />
              {w && <Boton titulo="Registrar oferta" pequeno variante="secundario" onPress={() => registrar(p.id)} />}
            </Tarjeta>
            {L.map(x => {
              const s = puntaje(x, L),
                r = p.b ? x.monto / p.b / 1e6 - 1 : 0;
              return (
                <Registro
                  key={x.id}
                  titulo={x.of}
                  detalle={`${x.plazo} meses, ${r >= 0 ? '+' : ''}${pct(r, 1)} sobre la referencia`}
                  monto={usd(x.monto, 0)}
                  estado={s >= 70 ? 'Elegible' : 'Bajo 70'}
                  acciones={[
                    w && [
                      'Quitar',
                      () =>
                        confirmar(
                          '¿Quitar la oferta?',
                          'Quedará registrado en la bitácora.',
                          'Quitar',
                          () => void borrar('cotiza', x.id, `Oferta ${x.id} retirada`, 'tdr')
                        )
                    ]
                  ]}
                >
                  <Fila etiqueta="Puntaje" valor={numero(s, 1)} fuerte />
                </Registro>
              );
            })}
          </View>
        );
      })}
    </Vista>
  );
}
