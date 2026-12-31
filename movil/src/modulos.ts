import type { NombreIcono } from './componentes/iconos';
import type { Rol } from './api/tipos';

/**
 * Módulos con pantalla en la app. La clave es la misma que en la web (mod() de frontend/js/modulos), así los permisos
 * y las notificaciones sirven para los dos. El orden decide qué cuatro pestañas ve cada perfil: primero su pantalla
 * de inicio y luego las que tenga permitidas. Las demás quedan en «Más».
 */
export interface Modulo {
  ruta: string;
  nombre: string;
  corto: string;
  icono: NombreIcono;
}
export const MODULOS: Record<string, Modulo> = {
  inicio: { ruta: 'inicio', nombre: 'Centro de mando', corto: 'Mando', icono: 'inicio' },
  miunidad: { ruta: 'mi-lote', nombre: 'Mi lote', corto: 'Mi lote', icono: 'casa' },
  micontrato: { ruta: 'contrato', nombre: 'Mi contrato', corto: 'Contrato', icono: 'casco' },
  fiscal: { ruta: 'fiscal', nombre: 'Fiscalización', corto: 'Fiscal', icono: 'lupa' },
  accesos: { ruta: 'porteria', nombre: 'Portería y accesos', corto: 'Portería', icono: 'barrera' },
  residentes: { ruta: 'residentes', nombre: 'Pagos, servicios y avisos', corto: 'Pagos', icono: 'telefono' },
  ventas: { ruta: 'ventas', nombre: 'Ventas y visitas', corto: 'Ventas', icono: 'casa' },
  plano: { ruta: 'plano', nombre: 'Plano y lotes', corto: 'Plano', icono: 'mapa' },
  avance: { ruta: 'avance', nombre: 'Avance de obra', corto: 'Obra', icono: 'casco' },
  empleo: { ruta: 'empleo', nombre: 'Empleo y capacitación', corto: 'Empleo', icono: 'gente' },
  mrv: { ruta: 'mrv', nombre: 'Monitoreo MRV', corto: 'MRV', icono: 'pulso' },
  fideicomiso: { ruta: 'fideicomiso', nombre: 'Fideicomiso', corto: 'Fondos', icono: 'escudo' },
  socios: { ruta: 'socios', nombre: 'Salida de socios', corto: 'Socios', icono: 'salir' },
  carbono: { ruta: 'evidencias', nombre: 'Evidencias y carbono', corto: 'Evidencias', icono: 'hoja' },
  costos: { ruta: 'costos', nombre: 'Costos', corto: 'Costos', icono: 'suma' },
  alquiler: { ruta: 'renta', nombre: 'Pool de renta', corto: 'Renta', icono: 'alquiler' },
  decisiones: { ruta: 'puertas', nombre: 'Puertas y permisos', corto: 'Puertas', icono: 'puerta' },
  riesgos: { ruta: 'riesgos', nombre: 'Riesgos', corto: 'Riesgos', icono: 'riesgo' },
  operacion: { ruta: 'mantenimiento', nombre: 'Mantenimiento', corto: 'Tareas', icono: 'llave' },
  poa: { ruta: 'presupuesto', nombre: 'Presupuesto Fase 1A', corto: 'Fase 1A', icono: 'tabla' },
  conta: { ruta: 'contabilidad', nombre: 'Contabilidad', corto: 'Cargos', icono: 'libro' },
  tdr: { ruta: 'cotizaciones', nombre: 'Cotizaciones', corto: 'TDR', icono: 'documento' },
  dataroom: { ruta: 'dataroom', nombre: 'Data room', corto: 'Archivos', icono: 'carpeta' },
  galeria: { ruta: 'imagenes', nombre: 'Imágenes del proyecto', corto: 'Imágenes', icono: 'galeria' },
  usuarios: { ruta: 'usuarios', nombre: 'Usuarios y bitácora', corto: 'Usuarios', icono: 'gente' }
};

/** Trabajo de escritorio: calculadoras, reportes e informes. En la app se abren en el navegador. */
export const SOLO_WEB: Record<string, string> = {
  fase1: 'Fase 1 y crédito',
  normativa: 'Normativa y capacidad',
  aereo: 'Aeródromo y marina',
  energia: 'Energía',
  agua: 'Agua y saneamiento',
  reportes: 'Reportes',
  asistente: 'Asistente'
};

export const rutaDe = (modulo: string) => (MODULOS[modulo] ? '/' + MODULOS[modulo].ruta : null);

/** Perfiles que ven muchos módulos: se eligen a mano los cuatro más usados en el teléfono. */
const FIJAS: Partial<Record<Rol, string[]>> = {
  admin: ['inicio', 'residentes', 'ventas', 'avance'],
  operativo: ['inicio', 'avance', 'residentes', 'accesos'],
  tecnico: ['inicio', 'plano', 'avance', 'tdr'],
  fiduciario: ['inicio', 'fideicomiso', 'socios', 'avance']
};

/** Las cuatro pestañas de cada perfil. El propietario tiene las suyas, porque su módulo «Mi lote» se reparte en tres. */
export function pestanas(rol: Rol, inicio: string, ve: (m: string) => boolean): Modulo[] {
  if (rol === 'prop')
    return [
      MODULOS.miunidad,
      { ruta: 'cuenta', nombre: 'Mi cuenta', corto: 'Cuenta', icono: 'cuenta' },
      { ruta: 'servicios', nombre: 'Servicios', corto: 'Servicios', icono: 'servicios' },
      { ruta: 'comunicados', nombre: 'Avisos', corto: 'Avisos', icono: 'avisos' }
    ];
  return (FIJAS[rol] ?? [inicio, ...Object.keys(MODULOS).filter(k => k !== inicio && k !== 'miunidad' && ve(k))]).slice(0, 4).map(k => MODULOS[k]);
}
