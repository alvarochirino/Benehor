import { useState } from 'react';
import { useRouter } from 'expo-router';
import { useDeclararPago, useResumen } from '@/datos/propietario';
import { fechaCorta, numero, suma, usd } from '@/formato';
import { Fila, Tarjeta, Texto, Vacio } from '@/componentes/ui';
import { Pestanas, Registro } from '@/componentes/listas';
import { Vista } from '@/componentes/Vista';

/** Estado de cuenta: cuotas del plan, cargos y pagos declarados. */
export default function Cuenta() {
  const q = useResumen(),
    d = q.data,
    router = useRouter(),
    declarar = useDeclararPago(),
    [t, setT] = useState<'c' | 'g' | 'p'>('c');
  const p = d?.plan,
    pend = d?.cargos.filter(c => c.est === 'Pendiente') ?? [];
  return (
    <Vista
      modulo="miunidad"
      consultas={[q]}
      escena="bahia"
      titulo="Mi cuenta"
      cifras={
        d && [
          [usd(p?.tienePlan ? p.saldoCapital : 0), 'saldo de capital'],
          [usd(suma(pend, c => c.m)), 'en cargos pendientes'],
          [String(d.pagos.filter(x => x.estado === 'En revisión').length), 'pagos en revisión']
        ]
      }
    >
      {d && (
        <>
          <Pestanas
            valor={t}
            onCambio={setT}
            opciones={[
              ['c', 'Cuotas'],
              ['g', `Cargos (${d.cargos.length})`],
              ['p', `Pagos (${d.pagos.length})`]
            ]}
          />
          {t === 'c' &&
            (p?.tienePlan ? (
              <>
                <Tarjeta>
                  <Fila etiqueta="Precio" valor={usd(p.precio)} />
                  <Fila etiqueta="Inicial" valor={usd(p.inicial)} />
                  <Fila etiqueta="Financiado" valor={usd(p.financiado)} />
                  <Fila etiqueta="Plan" valor={`${p.cuotasTotales} cuotas de ${usd(p.cuota)}`} />
                  <Fila etiqueta="Tasa anual" valor={numero(p.tasaAnual, 1) + '%'} />
                </Tarjeta>
                {p.cuotas.map(k => (
                  <Registro
                    key={k.numero}
                    titulo={`Cuota ${k.numero}`}
                    detalle={k.vence ? `Vence ${fechaCorta(k.vence)}` : null}
                    monto={usd(k.monto)}
                    estado={k.estado}
                    acciones={[
                      p.proxima?.numero === k.numero &&
                        k.estado === 'Pendiente' && [
                          'Declarar pago',
                          () => declarar({ concepto: `Cuota ${k.numero} de ${p.cuotasTotales}`, monto: k.monto, medios: d.medios }),
                          'primario'
                        ]
                    ]}
                  />
                ))}
                <Texto tenue tam={12}>
                  Las cuotas se pagan en orden. Aquí ve las últimas pagadas y las próximas seis.
                </Texto>
              </>
            ) : (
              <Vacio
                icono="check"
                titulo="Sin cuotas"
                texto={p?.modo === 'contado' ? 'Su lote está pagado al contado.' : 'La venta todavía no está confirmada.'}
              />
            ))}
          {t === 'g' &&
            (d.cargos.length ? (
              d.cargos.map(c => (
                <Registro
                  key={c.id}
                  titulo={c.con}
                  detalle={fechaCorta(c.f)}
                  monto={usd(c.m)}
                  estado={c.est}
                  acciones={[
                    c.est === 'Pendiente' && [
                      'Declarar pago',
                      () => declarar({ concepto: c.con, monto: c.m, cargo: c.id, medios: d.medios }),
                      'primario'
                    ]
                  ]}
                />
              ))
            ) : (
              <Vacio icono="recibo" titulo="Sin cargos" texto="Aquí verá condominio, consumos y servicios." />
            ))}
          {t === 'p' &&
            (d.pagos.length ? (
              d.pagos.map(x => (
                <Registro
                  key={x.id}
                  titulo={x.con}
                  detalle={`${x.medio}, ${fechaCorta(x.f)}`}
                  monto={usd(x.m)}
                  estado={x.estado}
                  nota={x.mot}
                  onPress={() => router.push(`/pago/${x.id}`)}
                />
              ))
            ) : (
              <Vacio icono="pago" titulo="Sin pagos declarados" texto="Cuando declare uno, podrá seguir aquí su validación." />
            ))}
        </>
      )}
    </Vista>
  );
}
