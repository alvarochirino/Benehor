import { View } from 'react-native';
import { useRouter } from 'expo-router';
import { useDeclararPago, useResumen } from '@/datos/propietario';
import { usePermisos } from '@/sesion';
import { fechaCorta, numero, pct, suma, usd } from '@/formato';
import { Barra, Boton, EstadoDe, Fila, Seccion, Tarjeta, Texto } from '@/componentes/ui';
import { Vista } from '@/componentes/Vista';

/** Inicio del propietario: su lote, la próxima cuota, lo que debe y el último aviso. */
export default function MiLote() {
  const q = useResumen(),
    d = q.data,
    router = useRouter(),
    { usuario } = usePermisos(),
    declarar = useDeclararPago();
  const pend = d?.cargos.filter(c => c.est === 'Pendiente') ?? [],
    p = d?.plan,
    prox = p?.tienePlan ? p.proxima : null,
    aviso = d?.avisos[0];
  return (
    <Vista
      modulo="miunidad"
      consultas={[q]}
      escena="villas"
      titulo={d ? `Lote ${d.lote.numero}` : 'Mi lote'}
      subtitulo={d && `Hola, ${usuario.nombre.split(' ')[0]}. ${d.lote.uso}, ${numero(d.lote.acres, 2)} acres. ${d.lote.producto ?? ''}`}
      cifras={
        d &&
        (p?.tienePlan
          ? [
              [usd(p.saldoCapital), `saldo de capital, ${p.cuotasPagadas} de ${p.cuotasTotales} cuotas`],
              [pct(p.avance), 'del plan pagado'],
              [usd(suma(pend, c => c.m)), pend.length ? `en ${pend.length} cargos pendientes` : 'en cargos: está al día']
            ]
          : [[d.lote.estado === 'reservado' ? 'Lote reservado' : 'Pagado al contado', usd(d.lote.precio)]])
      }
    >
      {d && (
        <>
          {p?.tienePlan && (
            <Tarjeta>
              <Barra fraccion={p.avance} />
              {prox ? (
                <>
                  <Fila etiqueta={`Cuota ${prox.numero}${prox.vence ? `, vence ${fechaCorta(prox.vence)}` : ''}`} valor={usd(prox.monto)} fuerte />
                  {prox.enRevision ? (
                    <EstadoDe e="En revisión" />
                  ) : (
                    <Boton
                      titulo="Declarar pago"
                      icono="pago"
                      onPress={() => declarar({ concepto: `Cuota ${prox.numero} de ${p.cuotasTotales}`, monto: prox.monto, medios: d.medios })}
                    />
                  )}
                </>
              ) : (
                <Texto>El plan de pagos está completo.</Texto>
              )}
              <Boton titulo="Ver mi cuenta" variante="secundario" onPress={() => router.push('/cuenta')} />
            </Tarjeta>
          )}
          {aviso && (
            <Tarjeta tono="marca" onPress={() => router.push('/comunicados')}>
              <Texto negrita>{aviso.t}</Texto>
              <Texto tenue>{fechaCorta(aviso.f)}</Texto>
              <Texto>{aviso.x}</Texto>
            </Tarjeta>
          )}
          <Seccion>Para su casa</Seccion>
          <View style={{ gap: 8 }}>
            <Boton titulo="Pedir un servicio" variante="secundario" icono="servicios" onPress={() => router.push('/servicios')} />
            <Boton titulo="Mi renta vacacional" variante="secundario" icono="alquiler" onPress={() => router.push('/mi-renta')} />
          </View>
        </>
      )}
    </Vista>
  );
}
