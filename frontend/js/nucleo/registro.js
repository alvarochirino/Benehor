/* Registro de módulos (mod), acciones (A), íconos y supuestos editables (P). */
const MOD = {},
  A = {},
  CALC = {};
let vista = 'inicio',
  TAB = {};
/* mod(clave, {g:grupo, n:nombre, i:ícono, r:roles que leen, w:roles que editan, html:()=>…}) */
const mod = (k, o) => (MOD[k] = { r: ['admin'], w: ['admin'], ...o });
const ve = (k, r = rol) => r === 'admin' || MOD[k].r.includes(r),
  puede = (k = vista) => rol === 'admin' || MOD[k].w.includes(rol);
const GR = ['Dirección', 'Territorio', 'Comercial', 'Obra', 'Finanzas', 'Servicios urbanos', 'Clima e impacto', 'Mi propiedad'];
const IC = {
  barrera: 'M4 21V8h3v13M7 10h14v4H7M12 10l-2 4M17 10l-2 4',
  lupa: 'M10 17a7 7 0 100-14 7 7 0 000 14zM15 15l6 6M7 10l2 2 4-4',
  pulso: 'M3 12h4l3-8 4 16 3-8h4',
  casco: 'M3 18h18M5 18v-3a7 7 0 0114 0v3M10 8V5h4v3',
  mando: 'M3 12l9-8 9 8M6 10v10h12V10',
  puerta: 'M5 21V4h14v17M3 21h18M9 12l2 2 4-4',
  tel: 'M7 2h10v20H7zM11 18h2',
  gente: 'M9 11a4 4 0 100-8 4 4 0 000 8zM2 21a7 7 0 0114 0M16 4a4 4 0 010 7M22 21a7 7 0 00-4-6',
  foto: 'M3 5h18v14H3zM3 16l5-5 5 5 3-3 5 5',
  mapa: 'M9 4L3 6v14l6-2 6 2 6-2V4l-6 2zM9 4v14M15 6v14',
  regla: 'M3 17L17 3l4 4L7 21zM7 13l2 2M11 9l2 2M15 5l2 2',
  avion: 'M10 21l2-1 2 1v-4l7 2v-3l-7-4V6a2 2 0 00-4 0v6l-7 4v3l7-2z',
  casa: 'M3 11l9-7 9 7v10h-6v-6H9v6H3z',
  cal: 'M4 5h16v16H4zM4 10h16M8 3v4M16 3v4',
  obra: 'M3 21h18M5 21V10l7-5 7 5v11M10 21v-6h4v6',
  doc: 'M6 3h9l4 4v14H6zM9 12h7M9 16h7',
  carp: 'M3 6h6l2 2h10v11H3z',
  suma: 'M18 5H6l7 7-7 7h12',
  banco: 'M3 9l9-5 9 5zM5 10v8M10 10v8M14 10v8M19 10v8M3 20h18',
  poa: 'M4 4h16v16H4zM4 9h16M9 9v11',
  escudo: 'M12 3l8 3v6c0 5-4 8-8 9-4-1-8-4-8-9V6zM9 12l2 2 4-4',
  sale: 'M14 4H5v16h9M10 12h11M17 8l4 4-4 4',
  libro: 'M5 4h14v16H5zM9 8h6M9 12h6',
  sol: 'M12 8a4 4 0 100 8 4 4 0 000-8zM12 2v3M12 19v3M2 12h3M19 12h3M5 5l2 2M17 17l2 2M5 19l2-2M17 7l2-2',
  gota: 'M12 3s7 8 7 12a7 7 0 01-14 0c0-4 7-12 7-12z',
  llave: 'M14 6a4 4 0 00-5 5l-6 6 3 3 6-6a4 4 0 005-5l-3 3-3-3z',
  hoja: 'M5 20C5 10 11 4 20 4c0 10-6 16-15 16zM5 20l8-8',
  trabajo: 'M3 8h18v12H3zM8 8V5h8v3M3 13h18',
  riesgo: 'M12 3l10 18H2zM12 10v5M12 18v.1',
  yo: 'M12 12a4 4 0 100-8 4 4 0 000 8zM4 21a8 8 0 0116 0',
  chat: 'M4 5h16v11H9l-5 4z',
  rep: 'M5 21V11M12 21V4M19 21v-7'
};
const ico = k => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${IC[k] || IC.doc}"/></svg>`;

const P = {
  ltv: 45,
  tas: 7062063,
  tp: 12,
  pv: 682273,
  pr: 313307,
  ti: 9,
  dsc: 1.3,
  un: 5,
  clot: 'S3',
  cneto: 85,
  cden: 20,
  cpl: 2,
  cpis: 3,
  cm2: 85,
  kwp: 400,
  ykw: 1500,
  hog: 44,
  kwm: 650,
  agp: 3,
  agl: 180,
  agho: 0,
  kwa: 3.5,
  tar: 0.28,
  fe: 0.3,
  ocu: 45,
  adr: 150,
  vil: 24,
  com: 15,
  ges: 20,
  lim_: 55,
  noc: 4,
  cuo: 300,
  qtipo: 'credito',
  qini: 20,
  qtas: 10,
  qn: 120,
  qpre: 150000,
  wing: 250000,
  w1: 15000,
  w2: 66000,
  w3: 85000,
  w4: 0,
  w5: 40000,
  w6: 20000,
  w7: 15000,
  wds: 'no'
};
try {
  Object.assign(P, JSON.parse(localStorage.getItem('atlas-benehor-p') || '{}'));
} catch (_) {}
const inp = (k, t, o = {}) =>
  `<label>${t}${o.op ? `<select id="p-${k}" data-p="${k}">${o.op.map(([v, l]) => `<option value="${v}"${String(P[k]) === String(v) ? ' selected' : ''}>${l}</option>`).join('')}</select>` : `<input id="p-${k}" data-p="${k}" type="number" inputmode="decimal" step="${o.s || 'any'}" min="${o.a ?? 0}"${o.b ? ` max="${o.b}"` : ''} value="${esc(P[k])}">`}${o.h ? `<small>${o.h}</small>` : ''}</label>`;
const calc = (k, f) => {
  CALC[k] = f;
  return `<div data-calc="${k}">${f()}</div>`;
};
