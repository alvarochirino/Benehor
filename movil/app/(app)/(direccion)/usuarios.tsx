import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { mensajeDe } from '@/api/cliente';
import { api } from '@/api/endpoints';
import type { UsuarioAdmin } from '@/api/tipos';
import { useColeccion } from '@/datos/colecciones';
import { useFormulario, type CampoDef } from '@/componentes/Formulario';
import { fechaHora } from '@/formato';
import { MODULOS } from '@/modulos';
import { usePermisos } from '@/sesion';
import { Boton, Campo, Vacio, useMensaje } from '@/componentes/ui';
import { Pestanas, Registro, confirmar } from '@/componentes/listas';
import { Vista } from '@/componentes/Vista';

const PERFILES: [string, string][] = [
  ['operativo', 'Administración'],
  ['contratista', 'Contratista'],
  ['fiscal', 'Fiscal de obra'],
  ['comercial', 'Comercial'],
  ['prop', 'Propietario'],
  ['portero', 'Portero'],
  ['inversor', 'Inversor o banco'],
  ['filantropo', 'Filántropo'],
  ['ambiental', 'Consultor ambiental'],
  ['tecnico', 'Consultor técnico'],
  ['fiduciario', 'Fiduciario'],
  ['socio', 'Socio saliente'],
  ['admin', 'Super usuario']
];

const bloqueado = (u: UsuarioAdmin) => !!u.bloqueado_hasta && new Date(u.bloqueado_hasta) > new Date();

/** Alta, edición y baja de usuarios y bitácora de cambios. Solo super usuario. */
export default function Usuarios() {
  const q = useQuery({ queryKey: ['usuarios'], queryFn: api.usuarios.lista }),
    bi = useColeccion('bitacora'),
    qc = useQueryClient(),
    abrir = useFormulario(),
    mostrar = useMensaje(),
    yo = usePermisos().usuario,
    [t, setT] = useState<'u' | 'b'>('u'),
    [busca, setBusca] = useState(''),
    nombre = Object.fromEntries(PERFILES);
  const recargar = () => qc.invalidateQueries({ queryKey: ['usuarios'] });
  const nuevo = () =>
    abrir({
      titulo: 'Nuevo usuario',
      listo: 'Usuario creado',
      campos: [
        { k: 'nombre', t: 'Nombre', req: true, h: 'Contratistas y socios: exactamente como figura en su paquete o adhesión' },
        { k: 'email', t: 'Correo', tipo: 'correo', req: true },
        { k: 'cargo', t: 'Cargo', req: true },
        { k: 'rol', t: 'Perfil', op: PERFILES },
        { k: 'password', t: 'Contraseña inicial', tipo: 'clave', req: true, h: '10 o más caracteres, letras y números' },
        { k: 'lote', t: 'Lote (solo propietario)', tipo: 'numero', min: 1, max: 208 }
      ],
      alEnviar: async d => {
        await api.usuarios.crear(d as any);
        await recargar();
      }
    });
  const editar = (u: UsuarioAdmin) => {
    const propio = u.email === yo.email;
    abrir({
      titulo: 'Editar usuario',
      listo: 'Cambios guardados',
      campos: [
        { k: 'nombre', t: 'Nombre', req: true, v: u.nombre, h: 'Contratistas y socios: exactamente como figura en su paquete o adhesión' },
        { k: 'email', t: 'Correo', tipo: 'correo', req: true, v: u.email },
        { k: 'cargo', t: 'Cargo', req: true, v: u.cargo },
        ...(propio
          ? []
          : ([
              { k: 'rol', t: 'Perfil', op: PERFILES, v: u.rol },
              { k: 'lote', t: 'Lote (solo propietario)', tipo: 'numero', min: 1, max: 208, v: u.lote },
              { k: 'password', t: 'Nueva contraseña', tipo: 'clave', h: 'Vacía: no cambia. 10 o más caracteres, letras y números' },
              ...(bloqueado(u) ? [{ k: 'desbloquear', t: 'Desbloquear la cuenta', tipo: 'casilla', v: true }] : []),
              { k: 'cerrar', t: 'Cerrar sus sesiones abiertas', tipo: 'casilla' }
            ] as CampoDef[]))
      ],
      alEnviar: async d => {
        // Solo lo que cambió: cambiar correo, perfil o contraseña cierra las sesiones de esa persona
        const c: Record<string, unknown> = {};
        for (const k of ['nombre', 'cargo', 'rol'] as const) if (k in d && d[k] !== u[k]) c[k] = d[k];
        if (String(d.email).trim().toLowerCase() !== u.email) c.email = d.email;
        if ((d.rol ?? u.rol) === 'prop' && (d.lote !== u.lote || c.rol)) c.lote = d.lote;
        if (d.password) c.password = d.password;
        if (d.desbloquear) c.desbloquear = true;
        if (Object.keys(c).length) await api.usuarios.editar(u.id, c);
        if (d.cerrar) await api.usuarios.cerrarSesiones(u.id);
        await recargar();
      }
    });
  };
  const activar = (u: UsuarioAdmin) =>
    confirmar(
      u.activo ? '¿Desactivar la cuenta?' : '¿Activar la cuenta?',
      u.activo ? `${u.nombre} no podrá ingresar y se cierran sus sesiones.` : `${u.nombre} podrá volver a ingresar.`,
      u.activo ? 'Desactivar' : 'Activar',
      () =>
        void api.usuarios
          .activar(u.id, !u.activo)
          .then(recargar)
          .then(() => mostrar('Listo'))
          .catch(e => mostrar(mensajeDe(e)))
    );
  const b = busca.trim().toLowerCase(),
    U = (q.data ?? []).filter(u => !b || `${u.nombre} ${u.email} ${u.cargo} ${nombre[u.rol]} lote ${u.lote ?? ''}`.toLowerCase().includes(b));
  const B = [...bi.docs].sort((a, b) => b.f.localeCompare(a.f));
  return (
    <Vista
      modulo="usuarios"
      consultas={[q, bi]}
      escena="bahia"
      titulo="Usuarios y bitácora"
      cifras={[
        [String(q.data?.filter(u => u.activo).length ?? 0), 'cuentas activas'],
        [String(B.length), 'cambios registrados']
      ]}
    >
      <Boton titulo="Nuevo usuario" icono="gente" onPress={nuevo} />
      <Pestanas
        valor={t}
        onCambio={setT}
        opciones={[
          ['u', `Usuarios (${q.data?.length ?? 0})`],
          ['b', 'Bitácora']
        ]}
      />
      {t === 'u' && <Campo etiqueta="Buscar usuario" value={busca} onChangeText={setBusca} placeholder="Nombre, correo, perfil o lote" />}
      {t === 'u' && !U.length && <Vacio icono="lupa" titulo="Sin coincidencias" />}
      {t === 'u' &&
        U.map(u => (
          <Registro
            key={u.id}
            titulo={u.nombre}
            detalle={`${nombre[u.rol] ?? u.rol}${u.lote ? `, lote ${u.lote}` : ''}. ${u.email}`}
            nota={u.ultimo_ingreso ? `Último ingreso ${fechaHora(u.ultimo_ingreso)}` : 'Nunca ingresó'}
            estado={bloqueado(u) ? 'Bloqueado' : u.activo ? 'Activo' : 'Inactivo'}
            acciones={[['Editar', () => editar(u)], u.email !== yo.email && [u.activo ? 'Desactivar' : 'Activar', () => activar(u)]]}
          />
        ))}
      {t === 'b' &&
        (B.length ? (
          B.slice(0, 100).map(x => <Registro key={x.id} titulo={x.t} detalle={`${fechaHora(x.f)}. ${x.por}. ${MODULOS[x.m]?.nombre ?? x.m}`} />)
        ) : (
          <Vacio icono="reloj" titulo="Aún no hay cambios" />
        ))}
    </Vista>
  );
}
