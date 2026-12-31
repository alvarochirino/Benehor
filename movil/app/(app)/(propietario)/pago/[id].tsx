import { useState } from 'react';
import { Image } from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import { API_URL, cabeceraAuth } from '@/api/cliente';
import { api } from '@/api/endpoints';
import { useResumen } from '@/datos/propietario';
import { compartirRecibo, filaFecha, filaMonto } from '@/recibo';
import { fechaCorta, usd } from '@/formato';
import { Boton, EstadoDe, Fila, Tarjeta, Texto, Vacio } from '@/componentes/ui';
import { Vista } from '@/componentes/Vista';

/** Detalle de un pago: estado, comprobante enviado y recibo en PDF cuando se valida. */
export default function Pago() {
  const { id } = useLocalSearchParams<{ id: string }>(),
    q = useResumen(),
    d = q.data,
    p = d?.pagos.find(x => x.id === id),
    [ver, setVer] = useState(false),
    [error, setError] = useState(false);
  return (
    <Vista modulo="miunidad" consultas={[q]} escena="bahia" volver titulo={p?.con ?? 'Pago'} cifras={p && [[usd(p.m), 'monto declarado']]}>
      {!p || !d ? (
        <Vacio icono="recibo" titulo="No se encontró el pago" />
      ) : (
        <>
          <Tarjeta tono={p.estado === 'Validado' ? 'ok' : p.estado === 'Rechazado' ? 'peligro' : 'aviso'}>
            <EstadoDe e={p.estado} />
            <Texto>
              {p.estado === 'Validado'
                ? 'La administración confirmó el ingreso.'
                : p.estado === 'Rechazado'
                  ? `Motivo: ${p.mot} Puede declararlo de nuevo desde «Mi cuenta».`
                  : 'La administración está verificando el ingreso. Le avisaremos cuando lo valide.'}
            </Texto>
          </Tarjeta>
          <Tarjeta>
            <Fila etiqueta="Medio" valor={p.medio} />
            <Fila etiqueta="Referencia" valor={p.ref} />
            <Fila etiqueta="Fecha del pago" valor={fechaCorta(p.f)} />
            {p.recibo && <Fila etiqueta="Recibo" valor={p.recibo} fuerte />}
          </Tarjeta>
          {p.estado === 'Validado' && (
            <Boton
              titulo="Compartir recibo en PDF"
              icono="recibo"
              onPress={() =>
                compartirRecibo({
                  titulo: 'Recibo de pago',
                  numero: p.recibo ?? p.id,
                  total: usd(p.m),
                  filas: [
                    ['Propietario', d.lote.comprador],
                    ['Lote', String(d.lote.numero)],
                    ['Concepto', p.con],
                    ['Medio', p.medio],
                    ['Referencia', p.ref],
                    filaFecha('Fecha del pago', p.f),
                    filaMonto('Monto', p.m)
                  ]
                })
              }
            />
          )}
          {p.comp && !ver && <Boton titulo="Ver comprobante enviado" icono="galeria" variante="secundario" onPress={() => setVer(true)} />}
          {ver &&
            (error ? (
              <Texto tenue>El comprobante es un PDF: se abre desde la plataforma web.</Texto>
            ) : (
              <Image
                source={{ uri: API_URL + api.propietario.comprobante(p.id), headers: cabeceraAuth() }}
                onError={() => setError(true)}
                style={{ width: '100%', aspectRatio: 3 / 4, borderRadius: 16 }}
                resizeMode="contain"
                accessibilityLabel="Comprobante del pago"
              />
            ))}
        </>
      )}
    </Vista>
  );
}
