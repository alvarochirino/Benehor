import { useResumen } from '@/datos/propietario';
import { fechaCorta } from '@/formato';
import { Vacio } from '@/componentes/ui';
import { Registro } from '@/componentes/listas';
import { Vista } from '@/componentes/Vista';

const TIPO: Record<string, string> = { general: 'General', servicio: 'Servicio', clima: 'Clima', pagos: 'Pagos' };

/** Comunicados de la administración a todos los propietarios. */
export default function Comunicados() {
  const q = useResumen(),
    L = q.data?.avisos ?? [];
  return (
    <Vista modulo="miunidad" consultas={[q]} escena="bosque" titulo="Avisos" subtitulo="Cortes programados, clima, reuniones y pagos.">
      {L.length ? (
        L.map(a => <Registro key={a.id} titulo={a.t} detalle={`${TIPO[a.tipo] ?? a.tipo}, ${fechaCorta(a.f)}`} nota={a.x} />)
      ) : (
        <Vacio icono="avisos" titulo="Sin avisos" />
      )}
    </Vista>
  );
}
