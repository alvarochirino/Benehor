import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { api } from '@/api/endpoints';
import { Campo, Texto, Vacio } from '@/componentes/ui';
import { Registro, abrirEnlace } from '@/componentes/listas';
import { Vista } from '@/componentes/Vista';

/** Índice de la carpeta de Drive. Quién puede abrir cada archivo lo decide Google Drive. */
export default function DataRoom() {
  const q = useQuery({ queryKey: ['datos', 'dataroom'], queryFn: () => api.datos('dataroom'), staleTime: Infinity }),
    [t, setT] = useState(''),
    L = (q.data ?? []).filter(x => (t ? (x.t + x.p).toLowerCase().includes(t.toLowerCase()) : x.k === 'carpeta'));
  return (
    <Vista modulo="dataroom" consultas={[q]} escena="plano" titulo="Data room" subtitulo={`${q.data?.length ?? 0} elementos indexados.`}>
      <Campo etiqueta="Buscar documento" value={t} onChangeText={setT} placeholder="Tasación, desalinización…" />
      {L.length ? (
        L.slice(0, 50).map(x => (
          <Registro
            key={x.id}
            titulo={x.t}
            detalle={x.p || 'Carpeta principal'}
            acciones={[
              [
                'Abrir en Drive',
                () =>
                  abrirEnlace(x.k === 'carpeta' ? `https://drive.google.com/drive/folders/${x.id}` : `https://drive.google.com/file/d/${x.id}/view`)
              ]
            ]}
          />
        ))
      ) : (
        <Vacio icono="carpeta" titulo="Sin resultados" texto="Pruebe con otra palabra." />
      )}
      {L.length > 50 && <Texto tenue>Se muestran 50 de {L.length}.</Texto>}
    </Vista>
  );
}
