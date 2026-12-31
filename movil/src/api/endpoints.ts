import { Platform } from 'react-native';
import { pedir } from './cliente';
import type {
  ArchivoLocal,
  Archivos,
  Coleccion,
  Colecciones,
  Doc,
  Notificacion,
  PerfilDePrueba,
  Permisos,
  Renta,
  Resumen,
  Usuario,
  UsuarioAdmin
} from './tipos';

/** Agrega un archivo del teléfono a un formulario (en la web de pruebas hay que convertirlo a Blob). */
async function adjuntar(f: FormData, campo: string, a: ArchivoLocal) {
  if (Platform.OS === 'web') f.append(campo, await (await fetch(a.uri)).blob(), a.nombre);
  else f.append(campo, { uri: a.uri, name: a.nombre, type: a.tipo } as unknown as Blob);
}

/** Todas las rutas de la API que usa la app. Los permisos los aplica el servidor en cada una. */
export const api = {
  auth: {
    perfiles: () => pedir<{ modoDemo: boolean; perfiles: PerfilDePrueba[] }>('/auth/perfiles'),
    ingresar: (email: string, password: string) =>
      pedir<{ token: string; usuario: Usuario; permisos: Permisos }>('/auth/ingresar', {
        metodo: 'POST',
        cuerpo: { email, password, dispositivo: 'movil' },
        sinCerrarSesion: true
      }),
    yo: () => pedir<{ usuario: Usuario; permisos: Permisos }>('/auth/yo'),
    salir: () => pedir<void>('/auth/salir', { metodo: 'POST', cuerpo: {}, sinCerrarSesion: true }),
    cambiarContrasena: (actual: string, nueva: string) => pedir<void>('/auth/cambiar-contrasena', { metodo: 'POST', cuerpo: { actual, nueva } })
  },

  /** Base compartida con la web. */
  db: {
    lista: <C extends Coleccion>(c: C) =>
      pedir<{ docs: { id: string; data: Colecciones[C] }[] }>(`/db/${c}`).then(r => r.docs.map(d => ({ ...d.data, id: d.id }) as Doc<C>)),
    guardar: <C extends Coleccion>(c: C, id: string, datos: Colecciones[C]) =>
      pedir<unknown>(`/db/${c}/${encodeURIComponent(id)}`, { metodo: 'PUT', cuerpo: datos }),
    borrar: (c: Coleccion, id: string) => pedir<void>(`/db/${c}/${encodeURIComponent(id)}`, { metodo: 'DELETE' })
  },
  /** Costos, plano, permisos y data room: el servidor entrega a cada perfil su extracto. */
  datos: <K extends keyof Archivos>(k: K) => pedir<Archivos[K]>(`/data/${k}.json`),

  propietario: {
    resumen: () => pedir<Resumen>('/propietario/resumen'),
    renta: () => pedir<Renta>('/propietario/renta'),
    declararPago: async (d: { cargo?: string; medio: string; ref: string; f: string; comprobante: ArchivoLocal }) => {
      const f = new FormData();
      if (d.cargo) f.append('cargo', d.cargo);
      f.append('medio', d.medio);
      f.append('ref', d.ref);
      f.append('f', d.f);
      await adjuntar(f, 'comprobante', d.comprobante);
      return pedir<Doc<'pagos'>>('/propietario/pagos', { metodo: 'POST', formulario: f });
    },
    comprobante: (id: string) => `/propietario/pagos/${id}/comprobante`,
    solicitar: (s: { srv: string; cant: number; f: string; nota?: string }) =>
      pedir<Doc<'solicitudes'>>('/propietario/solicitudes', { metodo: 'POST', cuerpo: s }),
    cancelar: (id: string) => pedir<unknown>(`/propietario/solicitudes/${id}/cancelar`, { metodo: 'POST', cuerpo: {} })
  },

  pagos: {
    validar: (id: string) => pedir<unknown>(`/pagos/${id}/validar`, { metodo: 'POST', cuerpo: {} }),
    rechazar: (id: string, motivo: string) => pedir<unknown>(`/pagos/${id}/rechazar`, { metodo: 'POST', cuerpo: { motivo } }),
    comprobante: (id: string) => `/pagos/${id}/comprobante`
  },

  subirArchivo: async (a: ArchivoLocal) => {
    const f = new FormData();
    await adjuntar(f, 'archivo', a);
    f.append('tipo', a.tipo);
    return pedir<{ id: string; url: string; sha256: string }>('/archivos', { metodo: 'POST', formulario: f });
  },

  notificaciones: {
    lista: () => pedir<{ mensajes: Notificacion[]; sinLeer: number }>('/notificaciones'),
    leidas: () => pedir<void>('/notificaciones/leidas', { metodo: 'POST', cuerpo: {} }),
    prueba: () => pedir<{ telefonos: number; aceptadas: number }>('/notificaciones/prueba', { metodo: 'POST', cuerpo: {} }),
    registrar: (token: string, plataforma: 'ios' | 'android') =>
      pedir<void>('/notificaciones/dispositivos', { metodo: 'POST', cuerpo: { token, plataforma } }),
    baja: (token: string) => pedir<void>('/notificaciones/dispositivos/baja', { metodo: 'POST', cuerpo: { token }, sinCerrarSesion: true })
  },

  usuarios: {
    lista: () => pedir<{ usuarios: UsuarioAdmin[] }>('/usuarios').then(r => r.usuarios),
    crear: (u: { nombre: string; email: string; cargo: string; rol: string; password: string; lote?: number | null }) =>
      pedir<UsuarioAdmin>('/usuarios', { metodo: 'POST', cuerpo: u }),
    editar: (id: string, cambios: Record<string, unknown>) => pedir<UsuarioAdmin>('/usuarios/' + id, { metodo: 'PATCH', cuerpo: cambios }),
    cerrarSesiones: (id: string) => pedir<{ cerradas: number }>(`/usuarios/${id}/cerrar-sesiones`, { metodo: 'POST', cuerpo: {} }),
    activar: (id: string, activo: boolean) => pedir<UsuarioAdmin>('/usuarios/' + id, { metodo: 'PATCH', cuerpo: { activo } })
  }
};
