import { useState } from 'react';
import { useColeccion, useDatos, useGuardar } from '@/datos/colecciones';
import type { Doc } from '@/api/tipos';
import { useFormulario } from '@/componentes/Formulario';
import { nombrePaquete } from '@/negocio/obra';
import { mesTexto, numero, pct, suma, usd } from '@/formato';
import { usePermisos } from '@/sesion';
import { Fila, Seccion, Tarjeta, Texto, Vacio } from '@/componentes/ui';
import { Barras, Meses, Pestanas, Registro } from '@/componentes/listas';
import { Vista } from '@/componentes/Vista';

/** Empleo real, según planillas validadas por el fiscal, frente a la proyección. */
export default function Empleo() {
  const q = useColeccion('empleos'),
    b = useDatos('benehor'),
    { puede, usuario } = usePermisos(),
    w = puede('empleo'),
    { guardar } = useGuardar(),
    abrir = useFormulario(),
    [t, setT] = useState<'r' | 'y' | 'c' | 'p'>('r');
  const V = q.docs.filter(e => e.estado === 'Validado'),
    M = [...new Set(V.map(e => e.per))].sort(),
    u = M.at(-1) ?? '',
    S = (k: 'tot' | 'loc' | 'cor' | 'muj' | 'jov' | 'pla', p?: string) =>
      suma(
        V.filter(e => !p || e.per === p),
        e => e[k]
      ),
    T = S('tot', u) || 1,
    anios = S('tot') / 12;
  const ultimos = V.filter(e => e.per === u),
    donde = Object.entries(ultimos.reduce<Record<string, number>>((o, e) => ({ ...o, [e.paq]: (o[e.paq] ?? 0) + e.tot }), {})).sort(
      (x, y) => y[1] - x[1]
    );
  const validar = (e: Doc<'empleos'>) =>
    abrir({
      titulo: 'Revisar planilla',
      nota: `${e.contratista}, ${mesTexto(e.per)}: ${e.tot} personas, ${e.loc} de Sarteneja.`,
      campos: [
        { k: 'estado', t: 'Resultado', op: ['Validado', 'Observado'] },
        { k: 'nota', t: 'Nota', tipo: 'area' }
      ],
      alEnviar: d =>
        d.estado === 'Observado' && !d.nota
          ? 'Explique qué debe corregir el contratista.'
          : guardar('empleos', e.id, { ...e, ...d, val: usuario.nombre }, `Planilla ${e.id}: ${d.estado}`, 'empleo')
    });
  return (
    <Vista
      modulo="empleo"
      consultas={[q]}
      escena="servicios"
      titulo="Empleo"
      subtitulo="Cuánta gente trabaja en Benehor y de dónde viene."
      cifras={
        V.length
          ? [
              [String(S('tot', u)), 'personas trabajando en ' + mesTexto(u)],
              [pct(S('loc', u) / T), 'de Sarteneja'],
              [pct((S('loc', u) + S('cor', u)) / T), 'del distrito de Corozal'],
              [pct(S('muj', u) / T), 'mujeres'],
              [pct(S('jov', u) / T), 'jóvenes de 18 a 29']
            ]
          : undefined
      }
    >
      <Pestanas
        valor={t}
        onCambio={setT}
        opciones={[
          ['r', 'Resultados'],
          ['y', 'Proyección'],
          ['c', 'Capacitación'],
          ['p', `Planillas (${q.docs.length})`]
        ]}
      />
      {t === 'r' &&
        (V.length ? (
          <>
            <Tarjeta>
              <Texto negrita>Personas por mes</Texto>
              <Meses etiquetas={M.map(m => mesTexto(m).slice(0, 3))} valores={M.map(m => S('tot', m))} linea={M.map(m => S('loc', m))} />
              <Texto tenue tam={12}>
                Barras: total. Línea: de Sarteneja.
              </Texto>
            </Tarjeta>
            <Tarjeta>
              <Texto negrita>Dónde trabajan</Texto>
              <Barras datos={donde.map(([k, n]) => [nombrePaquete(k, b), n])} />
            </Tarjeta>
            <Tarjeta>
              <Fila etiqueta="Pagado a trabajadores" valor={usd(S('pla'), 0)} />
              <Fila etiqueta="Años-persona acumulados" valor={numero(anios, 1)} />
              <Fila etiqueta="De la proyección de obra (7.485)" valor={pct(anios / 7485, 2)} />
            </Tarjeta>
          </>
        ) : (
          <Vacio icono="gente" titulo="Aún no hay empleo registrado" texto="Las cifras aparecen cuando el fiscal valida las planillas." />
        ))}
      {t === 'y' && (
        <>
          <Tarjeta>
            <Texto tenue>Empleo estimado a obra completa, no promesas de contratación.</Texto>
            <Fila etiqueta="Años-persona directos de obra" valor="7.485" />
            <Fila etiqueta="Puestos permanentes directos" valor="1.243" />
            <Fila etiqueta="Permanentes con indirectos e inducidos" valor="2.859" />
            <Fila etiqueta="Puestos cubribles en Corozal (67%)" valor="832" />
          </Tarjeta>
          <Seccion>Puestos permanentes de Benehor: 364</Seccion>
          <Tarjeta>
            <Barras datos={[...(b?.fte ?? [])].sort((x, y) => y[1] - x[1])} />
          </Tarjeta>
        </>
      )}
      {t === 'c' && b?.capac.map(c => <Registro key={c.n} titulo={c.n} detalle={c.m} />)}
      {t === 'p' &&
        [...q.docs]
          .sort((x, y) => y.per.localeCompare(x.per))
          .map(e => (
            <Registro
              key={e.id}
              titulo={`${mesTexto(e.per)} · ${e.paq}`}
              detalle={`${e.contratista}: ${e.tot} personas, ${e.loc} de Sarteneja, ${e.muj} mujeres`}
              nota={e.nota}
              estado={e.estado}
              acciones={[w && e.estado === 'Por validar' && ['Revisar', () => validar(e), 'primario']]}
            />
          ))}
    </Vista>
  );
}
