import { useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { api } from '@/api/endpoints';
import type { Servicio } from '@/api/tipos';
import { useResumen } from '@/datos/propietario';
import { useFormulario } from '@/componentes/Formulario';
import { mensajeDe } from '@/api/cliente';
import { fechaCorta, hoy, usd } from '@/formato';
import { Vacio, useMensaje } from '@/componentes/ui';
import { Pestanas, Registro, confirmar } from '@/componentes/listas';
import { Vista } from '@/componentes/Vista';

/** Pedir servicios y seguir las solicitudes. Cada pedido crea un cargo pendiente. */
export default function Servicios() {
  const q = useResumen(),
    d = q.data,
    abrir = useFormulario(),
    qc = useQueryClient(),
    mostrar = useMensaje(),
    [t, setT] = useState<'s' | 'm'>('s');
  const recargar = () => qc.invalidateQueries({ queryKey: ['resumen'] });
  const pedir = (s: Servicio) =>
    abrir({
      titulo: s.nombre,
      nota: `${usd(s.precio)} por ${s.unidad}. Precio de ejemplo, por confirmar por la administración. Se agrega a su cuenta como cargo pendiente.`,
      boton: 'Pedir',
      listo: 'Solicitud enviada',
      campos: [
        { k: 'cant', t: `Cantidad (${s.unidad})`, tipo: 'numero', min: 1, max: 60, req: true, v: 1 },
        { k: 'f', t: 'Desde', tipo: 'fecha', req: true, v: hoy() },
        { k: 'nota', t: 'Nota para el equipo', tipo: 'area' }
      ],
      alEnviar: async x => {
        if (x.f < hoy()) return 'Elija una fecha desde hoy.';
        if (!Number.isInteger(x.cant)) return 'La cantidad debe ser un número entero.';
        await api.propietario.solicitar({ srv: s.nombre, cant: x.cant, f: x.f, nota: x.nota });
        await recargar();
        setT('m');
      }
    });
  const cancelar = (id: string) =>
    confirmar(
      '¿Cancelar la solicitud?',
      'También se quita el cargo pendiente.',
      'Cancelar solicitud',
      () =>
        void api.propietario
          .cancelar(id)
          .then(recargar)
          .then(() => mostrar('Solicitud cancelada'))
          .catch(e => mostrar(mensajeDe(e)))
    );
  return (
    <Vista modulo="miunidad" consultas={[q]} escena="servicios" titulo="Servicios" subtitulo="Limpieza, mantenimiento, traslados y más para su casa.">
      {d && (
        <>
          <Pestanas
            valor={t}
            onCambio={setT}
            opciones={[
              ['s', 'Pedir'],
              ['m', `Mis solicitudes (${d.solicitudes.length})`]
            ]}
          />
          {t === 's' &&
            d.servicios.map(s => (
              <Registro
                key={s.nombre}
                titulo={s.nombre}
                detalle={`por ${s.unidad}`}
                monto={usd(s.precio, 0)}
                acciones={[['Pedir', () => pedir(s), 'primario']]}
              />
            ))}
          {t === 'm' &&
            (d.solicitudes.length ? (
              d.solicitudes.map(s => (
                <Registro
                  key={s.id}
                  titulo={`${s.srv} × ${s.cant}`}
                  detalle={`Desde ${fechaCorta(s.f)}`}
                  nota={s.nota}
                  monto={usd(s.m, 0)}
                  estado={s.estado}
                  acciones={[s.estado === 'Solicitada' && !!s.cargo && ['Cancelar', () => cancelar(s.id)]]}
                />
              ))
            ) : (
              <Vacio icono="servicios" titulo="Sin solicitudes" texto="Pida el primero desde la pestaña «Pedir»." />
            ))}
        </>
      )}
    </Vista>
  );
}
