/* Utilidades: formato de cifras y fechas, fórmulas financieras y datos cargados de data/*.json. */
const $ = (s, r = document) => r.querySelector(s),
  $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const nf = (n, d = 0) => (Number(n) || 0).toLocaleString('es-BO', { minimumFractionDigits: d, maximumFractionDigits: d, useGrouping: 'always' });
const usd = (n, d = 0) => 'US$ ' + nf(n, d),
  mus = (n, d = 2) => 'US$ ' + nf(n / 1e6, d) + ' M',
  pct = (n, d = 0) => nf(n * 100, d) + '%';
const sum = (a, f = x => x) => a.reduce((s, x) => s + (Number(f(x)) || 0), 0),
  lim = (n, a, b) => Math.min(b, Math.max(a, n));
/* Fecha en Belice (AAAA-MM-DD), como el servidor y la app: así no se rechaza una fecha por la zona horaria del equipo */
const diaB = d => new Date(d).toLocaleDateString('en-CA', { timeZone: 'America/Belize' }),
  hoy = () => diaB(Date.now());
const fch = s => (s ? String(s).slice(0, 10).split('-').reverse().join('-') : '—'),
  dias = s => Math.round((new Date(hoy()) - new Date(String(s).slice(0, 10))) / 864e5);
const uid = p => p + Date.now().toString(36).slice(-6).toUpperCase() + Math.random().toString(36).slice(2, 4).toUpperCase();
const FT2 = 43560,
  r50 = n => Math.round(n / 50) * 50;
const cuota = (P, i, n) => (i ? (P * i) / (1 - (1 + i) ** -n) : P / n),
  saldo = (P, i, n, k) => (i ? P * (1 + i) ** k - (cuota(P, i, n) * ((1 + i) ** k - 1)) / i : P - (P / n) * k);
const drv = (id, k) => (k === 'carpeta' ? 'https://drive.google.com/drive/folders/' + id : 'https://drive.google.com/file/d/' + id + '/view');
let D = {},
  CAP = [],
  LOT = [],
  PLA = {},
  DR = [],
  SEC = {};
