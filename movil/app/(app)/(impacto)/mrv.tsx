import { useState } from 'react';
import { useColeccion, useGuardar } from '@/datos/colecciones';
import type { Doc } from '@/api/tipos';
import { useFormulario } from '@/componentes/Formulario';
import { INDICADORES, atrasados, atraso, respaldo, toneladas } from '@/negocio/ambiente';
import { mesActual, mesTexto, numero } from '@/formato';
import { usePermisos } from '@/sesion';
import { Boton, EstadoDe, Tarjeta, Texto, Vacio } from '@/componentes/ui';
import { Meses, Pestanas, Registro } from '@/componentes/listas';
import { Vista } from '@/componentes/Vista';

/** Monitoreo, reporte y verificación. Es un balance de gestión: no genera créditos de carbono por sí mismo. */
export default function Mrv() {
  const q = useColeccion('mrv'),
    ev = useColeccion('evidencias'),
    { puede, usuario } = usePermisos(),
    w = puede('mrv'),
    { guardar, borrar } = useGuardar(),
    abrir = useFormulario(),
    [t, setT] = useState<'t' | 'r'>('t'),
    [k, setK] = useState('sol');
  const M = q.docs,
    i = INDICADORES.find(x => x.k === k)!,
    S = M.filter(m => m.ind === k).sort((a, b) => a.per.localeCompare(b.per));
  const medir = (m?: Doc<'mrv'>) =>
    abrir({
      titulo: m ? 'Editar medición' : 'Registrar medición',
      listo: 'Medición guardada',
      campos: [
        { k: 'ind', t: 'Indicador', op: INDICADORES.map(x => [x.k, `${x.n} (${x.u})`] as [string, string]), v: m?.ind ?? k },
        { k: 'per', t: 'Mes', tipo: 'mes', req: true, v: m?.per ?? mesActual() },
        { k: 'v', t: 'Valor', tipo: 'numero', min: 0, req: true, v: m?.v },
        { k: 'fuente', t: 'Cómo se midió', req: true, v: m?.fuente },
        { k: 'ev', t: 'Prueba que lo respalda', op: [['', 'Sin prueba todavía'], ...ev.docs.map(e => [e.id, e.t] as [string, string])], v: m?.ev }
      ],
      alEnviar: async d => {
        const id = `${d.ind}-${d.per}`;
        if (d.per > mesActual()) return 'Elija un mes que ya haya empezado.';
        if (id !== m?.id && M.some(x => x.id === id)) return 'Ya hay una medición de ese indicador en ese mes: edítela.';
        await guardar('mrv', id, { ...(d as any), resp: usuario.nombre }, `Medición ${id}: ${d.v}`, 'mrv');
        if (m && m.id !== id) await borrar('mrv', m.id, `Medición ${m.id} movida a ${id}`, 'mrv');
        setK(d.ind);
      }
    });
  return (
    <Vista
      modulo="mrv"
      consultas={[q, ev]}
      escena="bosque"
      titulo="Monitoreo MRV"
      subtitulo="Mediciones mes a mes, con la prueba que las respalda."
      cifras={[
        [numero(toneladas('sol', M), 1) + ' t', 'CO₂e evitado con energía solar'],
        [numero(toneladas('red', M) + toneladas('die', M), 1) + ' t', 'CO₂e emitido (red y diésel)'],
        [String(atrasados(M).length), 'indicadores atrasados']
      ]}
    >
      {w && <Boton titulo="Registrar medición" icono="pulso" onPress={() => medir()} />}
      <Pestanas
        valor={t}
        onCambio={setT}
        opciones={[
          ['t', 'Tablero'],
          ['r', `Mediciones (${M.length})`]
        ]}
      />
      {t === 't' && (
        <>
          <Pestanas valor={k} onCambio={setK} opciones={INDICADORES.map(x => [x.k, x.n])} />
          <Tarjeta>
            <Texto negrita>
              {i.n}, {i.u}
            </Texto>
            {S.length ? (
              <Meses etiquetas={S.map(m => mesTexto(m.per).slice(0, 3))} valores={S.map(m => m.v)} minimo={i.mn} formato={n => numero(n, i.d ?? 0)} />
            ) : (
              <Texto tenue>Sin mediciones todavía.</Texto>
            )}
            {i.mn && (
              <Texto tenue tam={12}>
                Línea roja: mínimo de trabajo de {i.mn} {i.u}, por confirmar con el DOE.
              </Texto>
            )}
          </Tarjeta>
          {INDICADORES.map(x => {
            const L = M.filter(m => m.ind === x.k).sort((a, b) => a.per.localeCompare(b.per)),
              u = L.at(-1),
              a = atraso(x, M);
            return (
              <Registro
                key={x.k}
                titulo={x.n}
                detalle={u ? mesTexto(u.per) : `Prueba exigida: ${x.ev}`}
                monto={u ? `${numero(u.v, x.d ?? 0)} ${x.u}` : undefined}
                estado={a === null ? 'Sin datos' : a > 0 ? `Atrasado ${a} ${a === 1 ? 'mes' : 'meses'}` : 'Al día'}
                onPress={() => setK(x.k)}
              >
                {u && <EstadoDe e={respaldo(u, ev.docs)} />}
                {u && x.mn && u.v < x.mn ? <EstadoDe e="Bajo el mínimo" /> : null}
              </Registro>
            );
          })}
        </>
      )}
      {t === 'r' &&
        (M.length ? (
          [...M]
            .sort((a, b) => b.per.localeCompare(a.per) || a.ind.localeCompare(b.ind))
            .map(m => {
              const x = INDICADORES.find(y => y.k === m.ind);
              return (
                <Registro
                  key={m.id}
                  titulo={x?.n ?? m.ind}
                  detalle={`${mesTexto(m.per)}. ${m.fuente}`}
                  monto={`${numero(m.v, x?.d ?? 0)} ${x?.u ?? ''}`}
                  estado={respaldo(m, ev.docs)}
                  acciones={[w && ['Editar', () => medir(m)]]}
                />
              );
            })
        ) : (
          <Vacio icono="pulso" titulo="Sin mediciones" texto="Empiece por la línea base: consumo de red y diésel del último mes." />
        ))}
    </Vista>
  );
}
