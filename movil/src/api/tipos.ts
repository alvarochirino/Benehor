/** Formas de los datos. Son los mismos documentos que usa la web (tablas del esquema «operacion»). */

export type Rol =
  | 'admin'
  | 'operativo'
  | 'contratista'
  | 'fiscal'
  | 'comercial'
  | 'prop'
  | 'portero'
  | 'inversor'
  | 'filantropo'
  | 'ambiental'
  | 'tecnico'
  | 'fiduciario'
  | 'socio';
export interface Usuario {
  email: string;
  nombre: string;
  cargo: string;
  rol: Rol;
  lote: number | null;
  ini: string;
  color: string;
}
export interface Permisos {
  rol: { codigo: Rol; nombre: string; descripcion: string; inicio: string };
  /** L = solo lectura · E = lectura y edición */
  modulos: Record<string, 'L' | 'E' | undefined>;
  menu: { modulo: string; nombre: string; grupo: string; acceso: 'L' | 'E' }[];
  archivos: boolean;
}
export interface PerfilDePrueba {
  email: string;
  pass?: string;
  nombre: string;
  cargo: string;
  rol: Rol;
  ini: string;
  color: string;
  desc?: string;
}

// ---------- Colecciones compartidas ----------
export interface Colecciones {
  lotes: {
    estado: 'disponible' | 'reservado' | 'vendido' | 'mora' | 'bloqueado';
    comprador?: string;
    producto?: string;
    precio?: number;
    modo?: 'credito' | 'contado';
    inicial?: number;
    tasa?: number;
    nc?: number;
    pag?: number;
    fase?: string;
    fecha?: string;
  };
  visitas: { nombre: string; contacto?: string; f: string; h: string; lote?: number | null; canal?: string; estado: string };
  reservas: { lote: number; huesped: string; ini: string; fin: string; canal: string; tarifa: number };
  cargos: { lote: number; con: string; m: number; f: string; est: 'Pendiente' | 'En revisión' | 'Pagado'; medio?: string; ref?: string; fp?: string };
  pagos: {
    lote: number;
    quien?: string;
    con: string;
    m: number;
    medio: string;
    ref: string;
    f: string;
    k?: number;
    cargo?: string;
    estado: 'En revisión' | 'Validado' | 'Rechazado';
    recibo?: string;
    mot?: string;
    comp?: string | boolean;
  };
  solicitudes: {
    lote: number;
    srv: string;
    cant: number;
    m: number;
    f: string;
    nota?: string;
    estado: 'Solicitada' | 'Programada' | 'Completada' | 'Cancelada';
    cargo?: string;
  };
  avisos: { tipo: string; t: string; x: string; f: string };
  verif: { estado?: string; resp?: string; lim?: string; url?: string; nota?: string };
  avance: {
    contratista?: string;
    contrato?: number;
    fis: number;
    prog: number;
    costo?: number;
    f?: string;
    cert?: boolean;
    estado?: string;
    url?: string;
    nota?: string;
    notaF?: string;
    fcert?: string;
    fiscal?: string;
  };
  inspec: {
    paq: string;
    contratista?: string;
    t: string;
    sev: 'Menor' | 'Mayor' | 'Crítica';
    f: string;
    lim: string;
    estado: 'Abierta' | 'Respondida' | 'Cerrada';
    resp?: string;
    url?: string;
    nota?: string;
    fc?: string;
  };
  empleos: {
    paq: string;
    contratista: string;
    per: string;
    tot: number;
    loc: number;
    cor: number;
    muj: number;
    jov: number;
    cap: number;
    hh: number;
    pla: number;
    estado: 'Por validar' | 'Validado' | 'Observado';
    nota?: string;
    f?: string;
    val?: string;
  };
  cotiza: { paq: string; of: string; monto: number; plazo: number; f?: string; exp?: number; sol?: number; cap?: number; loc?: number; esg?: number };
  movs: { p: string; t: 'comp' | 'gasto' | 'pago'; m: number; f: string; prov?: string; ref?: string };
  desemb: { tipo: string; cta: string; ben: string; m: number; con: string; f: string; estado: string; docs: number[]; com?: string };
  salidas: {
    nombre: string;
    un: number;
    acc?: number | null;
    kyc?: boolean;
    f: string;
    pagos: { t: string; m: number; fu: string; f: string; aut?: boolean }[];
  };
  riesgos: { p: number; i: number; r?: string; estado?: string };
  evidencias: {
    t: string;
    ind: string;
    f: string;
    arch: string;
    sha: string;
    url?: string;
    estado: 'Cargada' | 'Verificada' | 'Observada';
    por?: string;
    nota?: string;
  };
  tareas: { t: string; s: string; f: string; r: string; estado: string; fh?: string };
  bitacora: { t: string; f: string; por: string; m: string };
  accesos: { tipo: string; nombre: string; placa?: string; dest?: string; aut?: string; ent: string; sal: string | null; vis?: string };
  mrv: { ind: string; per: string; v: number; fuente: string; ev?: string; resp?: string };
}
export type Coleccion = keyof Colecciones;
export type Doc<C extends Coleccion> = Colecciones[C] & { id: string };

// ---------- Datos fijos (frontend/data) ----------
export interface Benehor {
  meta: { nombre: string; lugar: string; ac: number; drive?: string };
  sectores: { id: string; n: string; u: number; ac: number; por: string; color: string; pft: number | null; uso: string }[];
  paq: { id: string; n: string; b?: number; m?: string; nota?: string }[];
  verif: { id: string; g: string; t: string; f: string; r: string; c: string }[];
  f1a: [string, string, number, number, number, string, string][];
  ctas: [string, string, string, string, string][];
  pdoc: Record<string, string[]>;
  om: [string, string, string][];
  riesgos: [string, string, number, number, string][];
  fte: [string, number][];
  capac: { n: string; m: string }[];
  grupos: Record<string, string>;
}
export interface LotePlano {
  n: number;
  s: string;
  ac: number;
  c: [number, number];
  d: string;
}
export interface Plano {
  perim: string;
  water: string;
  deep: string;
  green: string;
  strip: string;
}
export interface Partida {
  id: string;
  g: string;
  n: string;
  q: number;
  u: string;
  lo: number;
  b: number;
  hi: number;
  bs: string;
}
export interface Documento {
  id: string;
  t: string;
  r: number;
  p: string;
  k: string;
  kb: number | null;
}
export interface Archivos {
  benehor: Benehor;
  lotes: LotePlano[];
  plano: Plano;
  capex: Partida[];
  dataroom: Documento[];
}

// ---------- Cuenta del propietario ----------
export interface Cuota {
  numero: number;
  vence: string | null;
  monto: number;
  estado: 'Pagado' | 'Pendiente' | 'En revisión';
}
export type Plan =
  | { tienePlan: false; modo?: string; estado: string; precio: number }
  | {
      tienePlan: true;
      precio: number;
      inicial: number;
      financiado: number;
      tasaAnual: number;
      cuotasTotales: number;
      cuotasPagadas: number;
      avance: number;
      cuota: number;
      saldoCapital: number;
      proxima: { numero: number; vence: string | null; monto: number; enRevision: boolean } | null;
      cuotas: Cuota[];
    };
export interface Servicio {
  nombre: string;
  precio: number;
  unidad: string;
}
export interface Resumen {
  lote: {
    numero: number;
    sector: string;
    uso: string;
    acres: number;
    producto: string | null;
    comprador: string;
    precio: number;
    modo: string;
    estado: string;
    tramo: string | null;
  };
  plan: Plan;
  cargos: Doc<'cargos'>[];
  pagos: Doc<'pagos'>[];
  solicitudes: Doc<'solicitudes'>[];
  avisos: Doc<'avisos'>[];
  servicios: Servicio[];
  medios: string[];
}
export interface ReservaRenta {
  id: string;
  ini: string;
  fin: string;
  canal: string;
  tarifa: number;
  noches: number;
  bruto: number;
  comision: number;
  gestion: number;
  limpieza: number;
  neto: number;
}
export interface Renta {
  elegible: boolean;
  supuestos: { gestion: number; limpieza: number };
  reservas: ReservaRenta[];
  total: Omit<ReservaRenta, 'id' | 'ini' | 'fin' | 'canal' | 'tarifa'>;
}

export interface Notificacion {
  id: number;
  tipo: string;
  titulo: string;
  cuerpo: string;
  modulo: string | null;
  creada: string;
  leida: boolean;
}
/** Archivo elegido en el teléfono (foto o PDF). */
export interface ArchivoLocal {
  uri: string;
  nombre: string;
  tipo: 'image/jpeg' | 'image/png' | 'image/webp' | 'application/pdf';
}
export interface UsuarioAdmin {
  id: string;
  email: string;
  nombre: string;
  cargo: string;
  rol: Rol;
  lote: number | null;
  activo: boolean;
  ultimo_ingreso: string | null;
  bloqueado_hasta: string | null;
}
