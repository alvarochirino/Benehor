import { useRouter } from 'expo-router';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { mensajeDe } from '@/api/cliente';
import { api } from '@/api/endpoints';
import type { Notificacion } from '@/api/tipos';
import { useBandeja } from '@/notificaciones/Campana';
import { fechaHora } from '@/formato';
import { rutaDe } from '@/modulos';
import { usePermisos } from '@/sesion';
import { Boton, Cargando, ErrorVista, Pantalla, Tarjeta, Texto, Vacio, useMensaje } from '@/componentes/ui';

/** Bandeja: la misma que la campana de la web. Al tocar un mensaje se abre su módulo. */
export default function Notificaciones() {
  const q = useBandeja(),
    qc = useQueryClient(),
    router = useRouter(),
    { ve } = usePermisos(),
    mostrar = useMensaje(),
    L = q.data?.mensajes ?? [];
  const leer = useMutation({ mutationFn: api.notificaciones.leidas, onSuccess: () => qc.invalidateQueries({ queryKey: ['notificaciones'] }) });
  const destino = (m: Notificacion) => (m.modulo && ve(m.modulo) ? rutaDe(m.modulo) : null);
  const probar = () =>
    void api.notificaciones
      .prueba()
      .then(r =>
        mostrar(r.telefonos ? `Enviada a ${r.telefonos} teléfono(s)` : 'Este teléfono todavía no está registrado para recibir notificaciones')
      )
      .catch(e => mostrar(mensajeDe(e)));
  if (q.isPending) return <Cargando />;
  return (
    <Pantalla
      volver
      escena="bahia"
      titulo="Notificaciones"
      subtitulo={q.data?.sinLeer ? `${q.data.sinLeer} sin leer` : 'Está al día'}
      onRefrescar={() => void q.refetch()}
    >
      {q.isError && <ErrorVista error={q.error} reintentar={() => void q.refetch()} />}
      {!!q.data?.sinLeer && (
        <Boton titulo="Marcar todas como leídas" variante="secundario" icono="check" cargando={leer.isPending} onPress={() => leer.mutate()} />
      )}
      {L.map(m => {
        const r = destino(m);
        return (
          <Tarjeta
            key={m.id}
            tono={m.leida ? undefined : 'marca'}
            onPress={
              r
                ? () => {
                    if (!m.leida) leer.mutate();
                    router.push(r as never);
                  }
                : undefined
            }
          >
            <Texto negrita>{m.titulo}</Texto>
            <Texto>{m.cuerpo}</Texto>
            <Texto tenue tam={12}>
              {fechaHora(m.creada)}
            </Texto>
          </Tarjeta>
        );
      })}
      {!L.length && !q.isError && <Vacio icono="avisos" titulo="Sin notificaciones" texto="Aquí llegan los cambios que le tocan a su perfil." />}
      <Boton titulo="Enviar una de prueba a este teléfono" variante="fantasma" pequeno onPress={probar} />
    </Pantalla>
  );
}
