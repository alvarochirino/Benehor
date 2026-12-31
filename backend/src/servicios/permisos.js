// =====================================================================
// Permisos por perfil. Fuente única: database/semillas/datos/{roles-y-modulos,permisos}.json,
// cargados en seguridad.*. Se guardan en memoria y se releen cada minuto.
//   1. Módulos      qué pantallas ve el perfil: L (lectura) o E (edición)
//   2. Colecciones  qué datos lee y escribe en /api/db
//   3. Filas        PROPIO: contratista, socio y propietario solo tocan lo suyo
//   4. Capacidades  subir archivos, administrar usuarios, ver la auditoría
// =====================================================================
import { q } from '../db/pool.js';

/** Colecciones de la interfaz → tablas del esquema «operacion». */
export const COLECCIONES = [
  'lotes',
  'verif',
  'movs',
  'avance',
  'cotiza',
  'reservas',
  'cargos',
  'pagos',
  'solicitudes',
  'avisos',
  'visitas',
  'desemb',
  'salidas',
  'riesgos',
  'evidencias',
  'tareas',
  'bitacora',
  'accesos',
  'inspec',
  'empleos',
  'mrv'
];

const mismo = campo => (u, d) => d[campo] === u.nombre,
  miLote = (u, d) => Number(d.lote) === u.lote;
const PROPIO = {
  contratista: { avance: mismo('contratista'), inspec: mismo('contratista'), empleos: mismo('contratista') },
  socio: { salidas: mismo('nombre') },
  prop: { lotes: (u, _d, id) => Number(id) === u.lote, cargos: miLote, pagos: miLote, solicitudes: miLote, reservas: miLote }
};
/** ¿El documento le pertenece? Los perfiles sin filtro ven todas las filas. */
export const esSuyo = (u, coleccion, id, datos) => PROPIO[u.rol]?.[coleccion]?.(u, datos || {}, id) ?? true;

let cache = null,
  leido = 0;
async function cargar() {
  if (cache && Date.now() - leido < 60_000) return cache;
  const [roles, modulos, rm, col, cap] = await Promise.all([
    q('SELECT * FROM seguridad.roles ORDER BY orden'),
    q('SELECT * FROM seguridad.modulos ORDER BY orden'),
    q('SELECT * FROM seguridad.rol_modulos'),
    q('SELECT * FROM seguridad.permisos_coleccion'),
    q('SELECT * FROM seguridad.capacidades_rol')
  ]);
  const c = { roles: roles.rows, modulos: modulos.rows, acceso: {}, col: {}, cap: {} };
  for (const r of roles.rows) {
    c.acceso[r.codigo] = {};
    c.col[r.codigo] = {};
    c.cap[r.codigo] = [];
  }
  for (const r of rm.rows) c.acceso[r.rol][r.modulo] = r.acceso;
  for (const r of col.rows) c.col[r.rol][r.coleccion] = { lectura: r.lectura, escritura: r.escritura };
  for (const r of cap.rows) c.cap[r.rol].push(r.capacidad);
  leido = Date.now();
  return (cache = c);
}
export const invalidarPermisos = () => {
  cache = null;
};

export const listaRoles = async () => (await cargar()).roles;
export const rolExiste = async rol => (await cargar()).roles.some(r => r.codigo === rol);
export const puedeLeer = async (rol, coleccion) => !!(await cargar()).col[rol]?.[coleccion]?.lectura;
export const puedeEscribir = async (rol, coleccion) => !!(await cargar()).col[rol]?.[coleccion]?.escritura;
export const tieneCapacidad = async (rol, capacidad) => !!(await cargar()).cap[rol]?.includes(capacidad);

/** Lo que reciben la web y la app al ingresar. */
export async function resumenPermisos(rol) {
  const c = await cargar(),
    r = c.roles.find(x => x.codigo === rol),
    a = c.acceso[rol] || {};
  return {
    rol: r && { codigo: r.codigo, nombre: r.nombre, descripcion: r.descripcion, inicio: r.inicio },
    archivos: !!c.cap[rol]?.includes('archivos'),
    usuarios: !!c.cap[rol]?.includes('usuarios'),
    auditoria: !!c.cap[rol]?.includes('auditoria'),
    colecciones: c.col[rol] || {},
    modulos: a,
    menu: c.modulos.filter(m => a[m.codigo]).map(m => ({ modulo: m.codigo, nombre: m.nombre, grupo: m.grupo, acceso: a[m.codigo] }))
  };
}
export async function matrizPermisos() {
  const c = await cargar();
  return { roles: c.roles, modulos: c.modulos, acceso: c.acceso, colecciones: c.col, capacidades: c.cap };
}
