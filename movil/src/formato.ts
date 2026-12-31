/** Formatos de la app: dólares, porcentajes y fechas en la zona horaria de Belice (UTC−6, sin horario de verano). */
export const ZONA = 'America/Belize';
const MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];

/** Miles con «.» y decimales con «,», sin depender de Intl (igual en Hermes y en web). */
export function numero(n: number, dec = 0): string {
  const neg = n < 0;
  const [ent, d] = Math.abs(n || 0)
    .toFixed(dec)
    .split('.');
  return (neg ? '−' : '') + ent.replace(/\B(?=(\d{3})+(?!\d))/g, '.') + (d ? ',' + d : '');
}
export const usd = (n: number, dec = 2) => 'US$ ' + numero(n, dec);
/** Millones: «US$ 4,15 M». */
export const mus = (n: number, dec = 2) => 'US$ ' + numero(n / 1e6, dec) + ' M';
export const pct = (f: number, dec = 0) => numero(f * 100, dec) + '%';
/** «nov 2026» a partir de «2026-11». */
export const mesTexto = (p: string) => `${MESES[Number(p.slice(5, 7)) - 1]?.slice(0, 3)} ${p.slice(0, 4)}`;
export const mesActual = () => hoy().slice(0, 7);
/** Días transcurridos desde una fecha (negativo si es futura). */
export const diasDesde = (s: string) => Math.round((Date.parse(hoy()) - Date.parse(s.slice(0, 10))) / 864e5);
/** «31/12, 07:25» en hora de Belice. */
export const fechaHora = (iso: string) =>
  new Intl.DateTimeFormat('es', { timeZone: ZONA, day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit', hour12: false }).format(
    new Date(iso)
  );
export const suma = <T>(a: T[], f: (x: T) => number | null | undefined) => a.reduce((s, x) => s + (Number(f(x)) || 0), 0);

/** Hoy en Belice como AAAA-MM-DD. */
export function hoy(): string {
  const p = new Intl.DateTimeFormat('en-CA', { timeZone: ZONA, year: 'numeric', month: '2-digit', day: '2-digit' }).formatToParts(new Date());
  const g = (t: string) => p.find(x => x.type === t)?.value ?? '00';
  return `${g('year')}-${g('month')}-${g('day')}`;
}
export function sumarDias(s: string, n: number): string {
  const d = new Date(s + 'T00:00:00Z');
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}
const partes = (s: string) => s.slice(0, 10).split('-').map(Number);
/** «20 oct 2026» */
export function fechaCorta(s: string | null | undefined): string {
  if (!s) return '—';
  const [a, m, d] = partes(s.length > 10 ? fechaDeInstante(s) : s);
  return `${d} ${MESES[m - 1].slice(0, 3)} ${a}`;
}
/** «20 de octubre de 2026» */
export function fechaLarga(s: string): string {
  const [a, m, d] = partes(s.length > 10 ? fechaDeInstante(s) : s);
  return `${d} de ${MESES[m - 1]} de ${a}`;
}
/** Fecha en Belice de un instante ISO. */
export function fechaDeInstante(iso: string): string {
  const p = new Intl.DateTimeFormat('en-CA', { timeZone: ZONA, year: 'numeric', month: '2-digit', day: '2-digit' }).formatToParts(new Date(iso));
  const g = (t: string) => p.find(x => x.type === t)?.value ?? '00';
  return `${g('year')}-${g('month')}-${g('day')}`;
}
/** «hace 3 días», «hoy» */
export function haceCuanto(iso: string): string {
  const dias = Math.floor((Date.parse(hoy() + 'T00:00:00Z') - Date.parse(fechaDeInstante(iso) + 'T00:00:00Z')) / 86_400_000);
  if (dias <= 0) return 'hoy';
  if (dias === 1) return 'ayer';
  if (dias < 30) return `hace ${dias} días`;
  return fechaCorta(iso);
}
export const plural = (n: number, uno: string, varios: string) => `${n} ${n === 1 ? uno : varios}`;
