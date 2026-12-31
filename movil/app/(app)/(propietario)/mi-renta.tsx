import { useQuery } from '@tanstack/react-query';
import { api } from '@/api/endpoints';
import { fechaCorta, plural, usd } from '@/formato';
import { Fila, Tarjeta, Texto, Vacio } from '@/componentes/ui';
import { Registro } from '@/componentes/listas';
import { Vista } from '@/componentes/Vista';

/** Reservas de su villa en el pool de renta y cuánto queda para el propietario. */
export default function MiRenta() {
  const q = useQuery({ queryKey: ['renta'], queryFn: api.propietario.renta }),
    d = q.data;
  return (
    <Vista
      modulo="miunidad"
      consultas={[q]}
      escena="bahia"
      volver
      titulo="Mi renta vacacional"
      cifras={
        d?.reservas.length
          ? [
              [usd(d.total.neto), 'neto estimado para usted'],
              [String(d.total.noches), 'noches reservadas'],
              [usd(d.total.bruto), 'ingreso bruto']
            ]
          : undefined
      }
    >
      {d && !d.elegible ? (
        <Vacio
          icono="alquiler"
          titulo="Su lote no entra al pool de renta"
          texto="El pool admite lotes de S2 (apartamentos en renta) y S3 (villas)."
        />
      ) : d && !d.reservas.length ? (
        <Vacio icono="alquiler" titulo="Sin reservas" texto="Le avisaremos cuando reserven su villa." />
      ) : (
        d?.reservas.map(r => (
          <Registro
            key={r.id}
            titulo={`${fechaCorta(r.ini)} al ${fechaCorta(r.fin)}`}
            detalle={`${r.canal}, ${plural(r.noches, 'noche', 'noches')} a ${usd(r.tarifa, 0)}`}
            monto={usd(r.neto)}
          >
            <Fila etiqueta="Bruto" valor={usd(r.bruto)} />
            <Fila etiqueta="Comisión del canal" valor={'−' + usd(r.comision)} />
            <Fila etiqueta="Gestión del operador" valor={'−' + usd(r.gestion)} />
            <Fila etiqueta="Limpieza" valor={'−' + usd(r.limpieza)} />
          </Registro>
        ))
      )}
      {!!d?.reservas.length && (
        <Tarjeta>
          <Texto tenue>
            Estimación con gestión de {d.supuestos.gestion}% y limpieza de {usd(d.supuestos.limpieza, 0)} por reserva. No incluye cuota de condominio,
            impuestos ni mantenimiento.
          </Texto>
        </Tarjeta>
      )}
    </Vista>
  );
}
