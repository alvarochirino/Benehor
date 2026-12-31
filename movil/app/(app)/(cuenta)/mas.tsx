import { useState } from 'react';
import { Text, View } from 'react-native';
import Constants from 'expo-constants';
import { useRouter } from 'expo-router';
import { urlSitio } from '@/api/cliente';
import { MODULOS, SOLO_WEB, pestanas } from '@/modulos';
import { usePermisos, useSesion } from '@/sesion';
import { cambiarApariencia, texto, useApariencia, useTema } from '@/tema';
import { Boton, Icono, Pantalla, Seccion, Tarjeta, Texto, type NombreIcono } from '@/componentes/ui';
import { Pestanas, abrirEnlace, confirmar } from '@/componentes/listas';

function Opcion({ icono, titulo, onPress, fuera }: { icono: NombreIcono; titulo: string; onPress: () => void; fuera?: boolean }) {
  const c = useTema();
  return (
    <Tarjeta onPress={onPress} estilo={{ flexDirection: 'row', alignItems: 'center', gap: 16 }}>
      <Icono nombre={icono} color={c.navy} />
      <Text style={[texto(16, 600), { color: c.ink, flex: 1 }]}>{titulo}</Text>
      <Icono nombre={fuera ? 'web' : 'adelante'} color={c.muted} tam={20} />
    </Tarjeta>
  );
}

/** Resto de módulos del perfil, los que se trabajan en la web y la cuenta. */
export default function Mas() {
  const c = useTema(),
    router = useRouter(),
    { permisos, salir } = useSesion(),
    { usuario, rol, ve } = usePermisos(),
    apariencia = useApariencia(),
    [saliendo, setSaliendo] = useState(false);
  if (!rol || !permisos) return null;
  const visibles = pestanas(rol, permisos.rol.inicio, ve).map(m => m.ruta),
    otros = Object.entries(MODULOS).filter(([k, m]) => k !== 'miunidad' && ve(k) && !visibles.includes(m.ruta)),
    web = Object.entries(SOLO_WEB).filter(([k]) => ve(k));
  return (
    <Pantalla escena="bosque" titulo="Más">
      <Tarjeta estilo={{ flexDirection: 'row', alignItems: 'center', gap: 16 }}>
        <View style={{ width: 56, height: 56, borderRadius: 28, backgroundColor: usuario.color, alignItems: 'center', justifyContent: 'center' }}>
          <Text style={[texto(20, 700), { color: '#FFFFFF' }]}>{usuario.ini}</Text>
        </View>
        <View style={{ flex: 1 }}>
          <Texto negrita>{usuario.nombre}</Texto>
          <Texto tenue>
            {permisos.rol.nombre}
            {usuario.lote ? `, lote ${usuario.lote}` : ''}
          </Texto>
          <Texto tenue tam={12}>
            {usuario.email}
          </Texto>
        </View>
      </Tarjeta>
      {rol === 'prop' && <Opcion icono="alquiler" titulo="Mi renta vacacional" onPress={() => router.push('/mi-renta')} />}
      {otros.map(([k, m]) => (
        <Opcion key={k} icono={m.icono} titulo={m.nombre} onPress={() => router.push(('/' + m.ruta) as never)} />
      ))}
      {web.length > 0 && (
        <>
          <Seccion>En la plataforma web</Seccion>
          {web.map(([k, n]) => (
            <Opcion key={k} icono="grafico" titulo={n} fuera onPress={() => abrirEnlace(urlSitio('/#' + k))} />
          ))}
        </>
      )}
      <Seccion>Apariencia</Seccion>
      <Pestanas
        valor={apariencia}
        onCambio={cambiarApariencia}
        opciones={[
          ['auto', 'Automática'],
          ['light', 'Clara'],
          ['dark', 'Oscura']
        ]}
      />
      <Seccion>Su cuenta</Seccion>
      <Opcion icono="avisos" titulo="Notificaciones" onPress={() => router.push('/notificaciones')} />
      <Opcion icono="candado" titulo="Cambiar contraseña" onPress={() => router.push('/contrasena')} />
      <Boton
        titulo="Cerrar sesión"
        variante="peligro"
        icono="salir"
        cargando={saliendo}
        onPress={() =>
          confirmar('Cerrar sesión', 'Este teléfono dejará de recibir notificaciones.', 'Cerrar sesión', () => {
            setSaliendo(true);
            void salir();
          })
        }
      />
      <Texto tenue tam={12} centro>
        Atlas Benehor {Constants.expoConfig?.version ?? ''}
      </Texto>
    </Pantalla>
  );
}
