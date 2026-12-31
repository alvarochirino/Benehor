import { Redirect } from 'expo-router';
import { useSesion } from '../../src/sesion';
import { rutaDe } from '../../src/modulos';

/** Cada perfil abre en su pantalla: la define «inicio» en database/semillas/datos/roles-y-modulos.json. */
export default function Inicio() {
  const { permisos } = useSesion();
  return permisos ? <Redirect href={(rutaDe(permisos.rol.inicio) ?? '/mas') as never} /> : null;
}
