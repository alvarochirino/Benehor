import { useState } from 'react';
import { mensajeDe } from '@/api/cliente';
import { uid, useColeccion, useDatos, useGuardar } from '@/datos/colecciones';
import type { Doc } from '@/api/tipos';
import { useFormulario } from '@/componentes/Formulario';
import { diasDesde, fechaCorta, hoy } from '@/formato';
import { usePermisos } from '@/sesion';
import { Boton, Vacio, useMensaje } from '@/componentes/ui';
import { Pestanas, Registro } from '@/componentes/listas';
import { Vista } from '@/componentes/Vista';

/** Plan de mantenimiento de los servicios del desarrollo. */
export default function Mantenimiento() {
  const q = useColeccion('tareas'),
    b = useDatos('benehor'),
    w = usePermisos().puede('operacion'),
    { guardar } = useGuardar(),
    abrir = useFormulario(),
    mostrar = useMensaje(),
    [t, setT] = useState<'t' | 'm'>('t');
  const L = [...q.docs].sort((x, y) => Number(x.estado === 'Hecha') - Number(y.estado === 'Hecha') || x.f.localeCompare(y.f)),
    est = (x: Doc<'tareas'>) => (x.estado === 'Hecha' ? 'Hecha' : diasDesde(x.f) > 0 ? 'Vencida' : 'Programada'),
    de = (e: string) => String(L.filter(x => est(x) === e).length);
  const nueva = () =>
    abrir({
      titulo: 'Nueva tarea',
      campos: [
        { k: 't', t: 'Tarea', req: true },
        { k: 's', t: 'Servicio', op: (b?.om ?? []).map(o => o[0]) },
        { k: 'f', t: 'Fecha', tipo: 'fecha', req: true, v: hoy() },
        { k: 'r', t: 'Responsable', req: true }
      ],
      alEnviar: d => guardar('tareas', uid('T'), { ...(d as any), estado: 'Programada' }, `Tarea: ${d.t}`, 'operacion')
    });
  const hecha = (x: Doc<'tareas'>) =>
    void guardar('tareas', x.id, { ...x, estado: 'Hecha', fh: hoy() }, `Tarea ${x.id} hecha`, 'operacion')
      .then(() => mostrar('Tarea hecha'))
      .catch(e => mostrar(mensajeDe(e)));
  return (
    <Vista
      modulo="operacion"
      consultas={[q]}
      escena="servicios"
      titulo="Mantenimiento"
      cifras={[
        [de('Vencida'), 'tareas vencidas'],
        [de('Programada'), 'programadas'],
        [de('Hecha'), 'hechas']
      ]}
    >
      {w && <Boton titulo="Nueva tarea" icono="llave" onPress={nueva} />}
      <Pestanas
        valor={t}
        onCambio={setT}
        opciones={[
          ['t', `Tareas (${L.length})`],
          ['m', 'Servicios y metas']
        ]}
      />
      {t === 't' &&
        (L.length ? (
          L.map(x => (
            <Registro
              key={x.id}
              titulo={x.t}
              detalle={`${x.s}, ${fechaCorta(x.f)}. ${x.r}`}
              estado={est(x)}
              acciones={[w && x.estado !== 'Hecha' && ['Marcar hecha', () => hecha(x)]]}
            />
          ))
        ) : (
          <Vacio icono="llave" titulo="Sin tareas" texto="Cargue primero las que vencen antes del 1 de junio, inicio de la temporada de huracanes." />
        ))}
      {t === 'm' && b?.om.map(o => <Registro key={o[0]} titulo={o[0]} detalle={o[1]} nota={`Meta: ${o[2]}`} />)}
    </Vista>
  );
}
