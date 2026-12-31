import { uid, useColeccion, useDatos, useGuardar } from '@/datos/colecciones';
import { useFormulario } from '@/componentes/Formulario';
import { CANALES } from '@/negocio/lotes';
import { fechaCorta, hoy, plural, suma, usd } from '@/formato';
import { usePermisos } from '@/sesion';
import { Boton, Vacio } from '@/componentes/ui';
import { Registro, confirmar } from '@/componentes/listas';
import { Vista } from '@/componentes/Vista';

const noches = (r: { ini: string; fin: string }) => Math.round((Date.parse(r.fin) - Date.parse(r.ini)) / 864e5);

/** Pool de renta: un lote no admite dos reservas en las mismas noches, sin importar el canal. */
export default function Renta() {
  const q = useColeccion('reservas'),
    base = useDatos('lotes'),
    w = usePermisos().puede('alquiler'),
    { guardar, borrar } = useGuardar(),
    abrir = useFormulario(),
    L = [...q.docs].sort((a, b) => b.ini.localeCompare(a.ini));
  const nueva = () =>
    abrir({
      titulo: 'Nueva reserva',
      listo: 'Reserva registrada',
      campos: [
        { k: 'lote', t: 'Lote', tipo: 'numero', min: 1, max: 208, req: true },
        { k: 'huesped', t: 'Huésped', req: true },
        { k: 'ini', t: 'Entrada', tipo: 'fecha', req: true, v: hoy() },
        { k: 'fin', t: 'Salida', tipo: 'fecha', req: true },
        { k: 'canal', t: 'Canal', op: Object.entries(CANALES).map(([k, v]) => [k, `${v[0]} (${v[1]}%)`] as [string, string]) },
        { k: 'tarifa', t: 'Tarifa por noche (US$)', tipo: 'numero', min: 1, req: true, v: 150 }
      ],
      alEnviar: d =>
        d.fin <= d.ini
          ? 'La salida debe ser posterior a la entrada.'
          : !['S2', 'S3'].includes(base?.find(l => l.n === d.lote)?.s ?? '')
            ? 'Solo lotes de S2 y S3 entran al pool de renta.'
            : L.some(r => r.lote === d.lote && d.ini < r.fin && d.fin > r.ini)
              ? 'Ese lote ya tiene una reserva en esas noches.'
              : guardar('reservas', uid('R'), d as any, `Reserva del lote ${d.lote}, ${fechaCorta(d.ini)} a ${fechaCorta(d.fin)}`, 'alquiler')
    });
  return (
    <Vista
      modulo="alquiler"
      consultas={[q]}
      escena="villas"
      titulo="Pool de renta"
      cifras={[
        [
          usd(
            suma(L, r => r.tarifa * noches(r)),
            0
          ),
          'ingreso bruto reservado'
        ],
        [String(suma(L, noches)), 'noches'],
        [String(new Set(L.map(r => r.lote)).size), 'villas con reservas']
      ]}
    >
      {w && <Boton titulo="Nueva reserva" icono="alquiler" onPress={nueva} />}
      {L.length ? (
        L.map(r => (
          <Registro
            key={r.id}
            titulo={`Lote ${r.lote} · ${r.huesped}`}
            detalle={`${fechaCorta(r.ini)} al ${fechaCorta(r.fin)}, ${plural(noches(r), 'noche', 'noches')}. ${CANALES[r.canal]?.[0] ?? r.canal}`}
            monto={usd(r.tarifa * noches(r), 0)}
            acciones={[
              w && [
                'Cancelar',
                () =>
                  confirmar(
                    '¿Cancelar la reserva?',
                    'Las noches quedan libres en todos los canales.',
                    'Cancelar reserva',
                    () => void borrar('reservas', r.id, `Reserva ${r.id} cancelada`, 'alquiler')
                  )
              ]
            ]}
          />
        ))
      ) : (
        <Vacio icono="alquiler" titulo="Sin reservas" texto="Cuando haya villas entregadas, registre aquí las de todos los canales." />
      )}
    </Vista>
  );
}
