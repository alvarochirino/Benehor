import type { ReactNode } from 'react';
import type { UseQueryResult } from '@tanstack/react-query';
import { usePermisos } from '../sesion';
import type { NombreEscena } from './escena';
import { Cargando, ErrorVista, Pantalla, Vacio } from './ui';

/**
 * Marco de una pantalla de módulo: comprueba el permiso, espera los datos y muestra el error si falla la carga.
 * El servidor vuelve a comprobar el permiso en cada petición.
 */
export function Vista({
  modulo,
  consultas,
  titulo,
  subtitulo,
  cifras,
  escena,
  volver,
  children
}: {
  modulo: string;
  consultas: UseQueryResult<any, any>[];
  titulo: string;
  subtitulo?: string;
  cifras?: [string, string][];
  escena?: NombreEscena;
  volver?: boolean;
  children: ReactNode;
}) {
  const { ve } = usePermisos();
  if (!ve(modulo))
    return (
      <Pantalla titulo={titulo} escena={escena} volver>
        <Vacio icono="candado" titulo="Sin acceso" texto="Su perfil no ve este módulo." />
      </Pantalla>
    );
  if (consultas.some(q => q.isPending)) return <Cargando />;
  const e = consultas.find(q => q.isError),
    refrescar = () => consultas.forEach(q => void q.refetch());
  return (
    <Pantalla
      titulo={titulo}
      subtitulo={subtitulo}
      escena={escena}
      volver={volver}
      cifras={cifras?.map(([valor, texto]) => ({ valor, texto }))}
      onRefrescar={refrescar}
    >
      {e ? <ErrorVista error={e.error} reintentar={refrescar} /> : children}
    </Pantalla>
  );
}
