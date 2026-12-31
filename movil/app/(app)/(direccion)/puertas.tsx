import { useState } from 'react';
import { useColeccion, useDatos, useGuardar } from '@/datos/colecciones';
import type { Benehor } from '@/api/tipos';
import { useFormulario } from '@/componentes/Formulario';
import { ESTADOS_VERIF, estadoVerif, puerta } from '@/negocio/direccion';
import { PIDE_ENLACE, esEnlace } from '@/negocio/obra';
import { fechaCorta } from '@/formato';
import { usePermisos } from '@/sesion';
import { Pestanas, Registro, abrirEnlace } from '@/componentes/listas';
import { Vista } from '@/componentes/Vista';

/** Lo que falta comprobar antes de que un banco, un operador o una autoridad reciba cifras de Benehor. */
export default function Puertas() {
  const q = useColeccion('verif'),
    b = useDatos('benehor'),
    w = usePermisos().puede('decisiones'),
    { guardar } = useGuardar(),
    abrir = useFormulario(),
    [g, setG] = useState('G1'),
    n = (k: string) => (b ? puerta(k, b, q.docs).join('/') : '');
  const actualizar = (v: Benehor['verif'][number]) => {
    const x = q.docs.find(d => d.id === v.id);
    abrir({
      titulo: 'Actualizar verificación',
      nota: v.t,
      campos: [
        { k: 'estado', t: 'Estado', op: ESTADOS_VERIF, v: x?.estado },
        { k: 'resp', t: 'Responsable', v: x?.resp },
        { k: 'lim', t: 'Fecha límite', tipo: 'fecha', v: x?.lim },
        { k: 'url', t: 'Enlace a la evidencia', v: x?.url, h: 'Obligatorio para «Verificado»' },
        { k: 'nota', t: 'Nota', tipo: 'area', v: x?.nota }
      ],
      alEnviar: d =>
        d.estado === 'Verificado' && !d.url
          ? 'Para marcar «Verificado» adjunte un enlace https:// al documento que lo prueba.'
          : !esEnlace(d.url)
            ? PIDE_ENLACE
            : guardar('verif', v.id, { ...x, ...d }, `${v.id} pasó a «${d.estado}»`, 'decisiones')
    });
  };
  return (
    <Vista
      modulo="decisiones"
      consultas={[q]}
      escena="bahia"
      titulo="Puertas y permisos"
      cifras={[
        [n('G1'), 'condiciones de bancabilidad (G1)'],
        [n('G1-A'), 'posición aeronáutica'],
        [n('G2'), 'núcleo entregado']
      ]}
    >
      <Pestanas
        valor={g}
        onCambio={setG}
        opciones={[
          ['G1', `G1 (${n('G1')})`],
          ['G1-A', `G1-A (${n('G1-A')})`],
          ['G2', `G2 (${n('G2')})`],
          ['Datos', `Datos (${n('Datos')})`]
        ]}
      />
      {b?.verif
        .filter(v => v.g === g)
        .map(v => {
          const x = q.docs.find(d => d.id === v.id);
          return (
            <Registro
              key={v.id}
              titulo={v.t}
              detalle={v.r}
              nota={[x?.resp, x?.lim && `límite ${fechaCorta(x.lim)}`].filter(Boolean).join(', ') || `Fuente: ${v.f}`}
              estado={estadoVerif(v.id, q.docs)}
              acciones={[!!x?.url && ['Evidencia', () => abrirEnlace(x.url!)], w && ['Actualizar', () => actualizar(v)]]}
            />
          );
        })}
    </Vista>
  );
}
