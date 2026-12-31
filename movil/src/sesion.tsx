import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { ErrorApi, sesionToken } from './api/cliente';
import { api } from './api/endpoints';
import type { Permisos, Usuario } from './api/tipos';
import { bajaPush, registrarPush } from './notificaciones/telefono';

interface EstadoSesion {
  listo: boolean;
  usuario: Usuario | null;
  permisos: Permisos | null;
  ingresar: (email: string, password: string) => Promise<void>;
  salir: () => Promise<void>;
}
const Ctx = createContext<EstadoSesion | null>(null);

/** Sesión de cualquiera de los 13 perfiles. Dura 30 días (JWT_EXPIRES_MOVIL) y el servidor puede revocarla. */
export function ProveedorSesion({ children }: { children: ReactNode }) {
  const qc = useQueryClient();
  const [listo, setListo] = useState(false);
  const [s, setS] = useState<{ usuario: Usuario; permisos: Permisos } | null>(null);

  const cerrarLocal = useCallback(async () => {
    await sesionToken.borrar();
    setS(null);
    qc.clear();
  }, [qc]);

  useEffect(() => {
    sesionToken.alExpirar(() => void cerrarLocal());
    (async () => {
      try {
        if (await sesionToken.cargar()) {
          setS(await api.auth.yo());
          void registrarPush();
        }
      } catch (e) {
        // Sin conexión se conserva la sesión y se reintenta al volver a abrir la app
        if (e instanceof ErrorApi && e.estado !== 0) await cerrarLocal();
      } finally {
        setListo(true);
      }
    })();
  }, [cerrarLocal]);

  const valor = useMemo<EstadoSesion>(
    () => ({
      listo,
      usuario: s?.usuario ?? null,
      permisos: s?.permisos ?? null,
      ingresar: async (email, password) => {
        const r = await api.auth.ingresar(email.trim().toLowerCase(), password);
        await sesionToken.guardar(r.token);
        setS({ usuario: r.usuario, permisos: r.permisos });
        void registrarPush();
      },
      salir: async () => {
        await bajaPush();
        await api.auth.salir().catch(() => undefined);
        await cerrarLocal();
      }
    }),
    [listo, s, cerrarLocal]
  );

  return <Ctx.Provider value={valor}>{children}</Ctx.Provider>;
}

export function useSesion() {
  const v = useContext(Ctx);
  if (!v) throw new Error('useSesion fuera de ProveedorSesion');
  return v;
}

/** Permisos del usuario, los mismos que en la web: ve() pantalla visible, puede() edición. */
export function usePermisos() {
  const { usuario, permisos } = useSesion();
  const m = permisos?.modulos ?? {};
  return {
    usuario: usuario as Usuario,
    rol: usuario?.rol,
    esAdmin: usuario?.rol === 'admin',
    ve: (k: string) => !!m[k],
    puede: (k: string) => m[k] === 'E'
  };
}
