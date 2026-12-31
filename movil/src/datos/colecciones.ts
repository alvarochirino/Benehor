import { useCallback } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from '../api/endpoints';
import type { Archivos, Coleccion, Colecciones, Doc } from '../api/tipos';

/**
 * Lectura y escritura de la base compartida. Lo que se guarda en la app aparece al instante en la web abierta (SSE)
 * y lo que cambia en la web llega aquí por notificación, al volver a la app o, con la pantalla abierta, cada 20 segundos.
 */
const CADA = 20_000;

export function useColeccion<C extends Coleccion>(c: C, activa = true) {
  const q = useQuery({ queryKey: ['db', c], queryFn: () => api.db.lista(c), refetchInterval: CADA, enabled: activa });
  return { ...q, docs: (q.data ?? []) as Doc<C>[] };
}

/** Datos fijos del proyecto: se piden una vez por sesión. */
export function useDatos<K extends keyof Archivos>(k: K) {
  return useQuery({ queryKey: ['datos', k], queryFn: () => api.datos(k), staleTime: Infinity, gcTime: Infinity }).data;
}

/** Identificador corto, igual que uid() de la web. */
export const uid = (p: string) => p + Date.now().toString(36).slice(-6).toUpperCase() + Math.random().toString(36).slice(2, 4).toUpperCase();

/**
 * guardar(colección, id, documento, texto, módulo): escribe y anota en la bitácora, igual que guardar() de la web.
 * Lanza el error del servidor: el formulario lo muestra.
 */
export function useGuardar() {
  const qc = useQueryClient();
  const anotar = (t: string, m: string) =>
    void api.db.guardar('bitacora', uid('B'), { t, m, f: new Date().toISOString(), por: '' }).catch(() => undefined);
  const guardar = useCallback(
    async <C extends Coleccion>(c: C, id: string, doc: Colecciones[C] & { id?: string }, texto: string, modulo: string) => {
      const { id: _, ...datos } = doc;
      await api.db.guardar(c, id, datos as unknown as Colecciones[C]);
      anotar(texto, modulo);
      await qc.invalidateQueries({ queryKey: ['db', c] });
    },
    [qc]
  );
  const borrar = useCallback(
    async (c: Coleccion, id: string, texto: string, modulo: string) => {
      await api.db.borrar(c, id);
      anotar(texto, modulo);
      await qc.invalidateQueries({ queryKey: ['db', c] });
    },
    [qc]
  );
  return { guardar, borrar };
}
