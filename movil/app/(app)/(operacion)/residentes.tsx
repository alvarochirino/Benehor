import { useState } from 'react';
import { Image } from 'react-native';
import { useQueryClient } from '@tanstack/react-query';
import { API_URL, cabeceraAuth, mensajeDe } from '@/api/cliente';
import { api } from '@/api/endpoints';
import type { Doc } from '@/api/tipos';
import { uid, useColeccion, useGuardar } from '@/datos/colecciones';
import { useFormulario } from '@/componentes/Formulario';
import { fechaCorta, hoy, suma, usd } from '@/formato';
import { usePermisos } from '@/sesion';
import { Boton, Hoja, Texto, Vacio, useMensaje } from '@/componentes/ui';
import { Pestanas, Registro, confirmar } from '@/componentes/listas';
import { Vista } from '@/componentes/Vista';

/** Atención a propietarios: el super usuario valida pagos; administración programa servicios y publica avisos. */
export default function Residentes() {
  const pa = useColeccion('pagos'),
    so = useColeccion('solicitudes'),
    avi = useColeccion('avisos'),
    { puede, esAdmin } = usePermisos(),
    w = puede('residentes'),
    { guardar } = useGuardar(),
    abrir = useFormulario(),
    mostrar = useMensaje(),
    qc = useQueryClient();
  const [t, setT] = useState<'p' | 's' | 'a'>('p'),
    [ver, setVer] = useState<Doc<'pagos'> | null>(null),
    [pdf, setPdf] = useState(false);
  const orden = <T extends { f: string }>(L: T[]) => [...L].sort((a, b) => b.f.localeCompare(a.f)),
    P = orden(pa.docs),
    S = orden(so.docs),
    A = orden(avi.docs),
    rev = P.filter(p => p.estado === 'En revisión');
  const recargar = () => qc.invalidateQueries({ queryKey: ['db'] });

  const validar = (p: Doc<'pagos'>) =>
    confirmar(
      '¿Validar el pago?',
      `${p.con}, ${usd(p.m)}. Confirme antes el ingreso en la cuenta C1.`,
      'Validar',
      () =>
        void api.pagos
          .validar(p.id)
          .then(recargar)
          .then(() => mostrar('Pago validado'))
          .catch(e => mostrar(mensajeDe(e)))
    );
  const rechazar = (p: Doc<'pagos'>) =>
    abrir({
      titulo: 'Rechazar pago',
      nota: `${p.con}, lote ${p.lote}, ${usd(p.m)}`,
      listo: 'Pago rechazado',
      campos: [{ k: 'mot', t: 'Motivo', tipo: 'area', req: true }],
      alEnviar: async d => {
        if (d.mot.length < 5) return 'Explique el motivo en al menos 5 letras.';
        await api.pagos.rechazar(p.id, d.mot);
        await recargar();
      }
    });
  const pasar = (s: Doc<'solicitudes'>, estado: 'Programada' | 'Completada') =>
    void guardar('solicitudes', s.id, { ...s, estado }, `Solicitud ${s.id}: ${estado}`, 'residentes')
      .then(() => mostrar(`Solicitud ${estado.toLowerCase()}`))
      .catch(e => mostrar(mensajeDe(e)));
  const avisar = () =>
    abrir({
      titulo: 'Nuevo aviso',
      boton: 'Publicar',
      listo: 'Aviso enviado a los propietarios',
      campos: [
        {
          k: 'tipo',
          t: 'Tipo',
          op: [
            ['general', 'General'],
            ['servicio', 'Servicio'],
            ['clima', 'Clima'],
            ['pagos', 'Pagos']
          ]
        },
        { k: 't', t: 'Título', req: true },
        { k: 'x', t: 'Texto', tipo: 'area', req: true }
      ],
      alEnviar: d =>
        d.t.length > 120
          ? 'El título admite hasta 120 caracteres.'
          : guardar('avisos', uid('A'), { ...(d as any), f: hoy() }, `Aviso: ${d.t}`, 'residentes')
    });

  return (
    <Vista
      modulo="residentes"
      consultas={[pa, so, avi]}
      escena="villas"
      titulo="Residentes"
      cifras={[
        [String(rev.length), 'pagos por validar'],
        [
          usd(
            suma(rev, p => p.m),
            0
          ),
          'en revisión'
        ],
        [String(S.filter(s => s.estado === 'Solicitada').length), 'servicios por programar']
      ]}
    >
      {w && <Boton titulo="Nuevo aviso" icono="avisos" onPress={avisar} />}
      <Pestanas
        valor={t}
        onCambio={setT}
        opciones={[
          ['p', `Pagos (${P.length})`],
          ['s', `Solicitudes (${S.length})`],
          ['a', `Avisos (${A.length})`]
        ]}
      />
      {t === 'p' &&
        (P.length ? (
          P.map(p => (
            <Registro
              key={p.id}
              titulo={`Lote ${p.lote} · ${p.con}`}
              detalle={`${p.quien ?? ''}. ${p.medio}, ${p.ref}, ${fechaCorta(p.f)}`}
              monto={usd(p.m)}
              nota={p.recibo ?? p.mot}
              estado={p.estado}
              acciones={[
                !!p.comp && [
                  'Comprobante',
                  () => {
                    setPdf(false);
                    setVer(p);
                  }
                ],
                esAdmin && p.estado === 'En revisión' && ['Rechazar', () => rechazar(p), 'peligro'],
                esAdmin && p.estado === 'En revisión' && ['Validar', () => validar(p), 'primario']
              ]}
            />
          ))
        ) : (
          <Vacio icono="pago" titulo="Sin pagos declarados" texto="Aparecen aquí cuando un propietario declara uno." />
        ))}
      {t === 's' &&
        (S.length ? (
          S.map(s => (
            <Registro
              key={s.id}
              titulo={`Lote ${s.lote} · ${s.srv} × ${s.cant}`}
              detalle={`Desde ${fechaCorta(s.f)}`}
              nota={s.nota}
              monto={usd(s.m, 0)}
              estado={s.estado}
              acciones={[
                w && s.estado === 'Solicitada' && ['Programar', () => pasar(s, 'Programada'), 'primario'],
                w && s.estado === 'Programada' && ['Completar', () => pasar(s, 'Completada'), 'primario']
              ]}
            />
          ))
        ) : (
          <Vacio icono="servicios" titulo="Sin solicitudes" />
        ))}
      {t === 'a' &&
        (A.length ? (
          A.map(a => <Registro key={a.id} titulo={a.t} detalle={fechaCorta(a.f)} nota={a.x} />)
        ) : (
          <Vacio icono="avisos" titulo="Sin avisos" texto="Úselos para cortes programados, clima o reuniones." />
        ))}
      <Hoja visible={!!ver} onCerrar={() => setVer(null)} titulo="Comprobante">
        {ver &&
          (pdf ? (
            <Texto>El comprobante es un PDF: ábralo desde la plataforma web.</Texto>
          ) : (
            <Image
              source={{ uri: API_URL + api.pagos.comprobante(ver.id), headers: cabeceraAuth() }}
              onError={() => setPdf(true)}
              style={{ width: '100%', aspectRatio: 3 / 4 }}
              resizeMode="contain"
              accessibilityLabel={`Comprobante de ${ver.con}`}
            />
          ))}
      </Hoja>
    </Vista>
  );
}
