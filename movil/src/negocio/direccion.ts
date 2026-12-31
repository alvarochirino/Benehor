import type { Benehor, Doc } from '../api/tipos';
import { diasDesde, numero } from '../formato';
import { evm } from './obra';

/** Puertas y alertas del centro de mando: igual que frontend/js/modulos/direccion/inicio.js. */
export const estadoVerif = (id: string, V: Doc<'verif'>[]) => V.find(v => v.id === id)?.estado || 'Pendiente';
export const puerta = (g: string, b: Benehor, V: Doc<'verif'>[]): [number, number] => {
  const L = b.verif.filter(v => v.g === g);
  return [L.filter(v => estadoVerif(v.id, V) === 'Verificado').length, L.length];
};
export const ESTADOS_VERIF = ['Pendiente', 'En gestión', 'Obtenido', 'Verificado', 'Rechazado'];
export const PUERTAS: [string, string][] = [
  ['G1', 'Bancabilidad, abre la Fase 1B'],
  ['G1-A', 'Posición aeronáutica, abre la Fase 1C'],
  ['G2', 'Núcleo entregado, abre los Tramos 2 y 3']
];

export interface Alerta {
  grave: boolean;
  texto: string;
  modulo: string;
}
export function alertas(
  b: Benehor,
  d: {
    verif: Doc<'verif'>[];
    cotiza: Doc<'cotiza'>[];
    desemb: Doc<'desemb'>[];
    pagos: Doc<'pagos'>[];
    avance: Doc<'avance'>[];
    lotes: Doc<'lotes'>[];
    tareas: Doc<'tareas'>[];
  }
): Alerta[] {
  const a: Alerta[] = [],
    si = (c: unknown, grave: boolean, texto: string, modulo: string) => {
      if (c) a.push({ grave, texto, modulo });
    };
  const [g, G] = puerta('G1', b, d.verif),
    sin = (i: number) => estadoVerif(b.verif[i].id, d.verif) !== 'Verificado';
  si(g < G, true, `Puerta G1: ${G - g} de ${G} condiciones sin verificar. La Fase 1B no puede recibir fondos.`, 'decisiones');
  si(sin(0), true, 'La exención fiscal del 100% por 25 años no está acreditada. Sin ella el costo tiende a la banda alta (US$ 280 M).', 'decisiones');
  si(sin(1), true, 'No hay tasación independiente: el monto del crédito puente depende de ella.', 'decisiones');
  si(sin(3), true, 'Relleno y excavación aparecen en m³ y en ft² con la misma cifra: la diferencia de costo es de unas 35 veces.', 'costos');
  const q = b.paq.filter(p => d.cotiza.filter(x => x.paq === p.id).length < 3).length;
  si(q, false, `${q} de ${b.paq.length} paquetes de obra tienen menos de tres cotizaciones.`, 'tdr');
  const s = d.desemb.filter(x => x.estado === 'Solicitado').length;
  si(s, false, `${s} desembolsos esperan revisión del fiduciario.`, 'fideicomiso');
  const p = d.pagos.filter(x => x.estado === 'En revisión').length;
  si(p, false, `${p} pagos de propietarios por validar.`, 'residentes');
  for (const v of d.avance) {
    const m = evm(v, b);
    si(m && m.spi < 0.9, true, `${v.id}: SPI ${numero(m?.spi ?? 0, 2)}. Se exige plan de recuperación en 10 días.`, 'avance');
    si(v.f && diasDesde(v.f) > 30 && v.fis < 100, false, `${v.id}: sin informe de avance hace ${v.f ? diasDesde(v.f) : 0} días.`, 'avance');
  }
  const mo = d.lotes.filter(l => l.estado === 'mora').length;
  si(mo, true, `${mo} lotes en mora.`, 'ventas');
  const t = d.tareas.filter(x => x.estado !== 'Hecha' && x.f && diasDesde(x.f) > 0).length;
  si(t, false, `${t} tareas de mantenimiento vencidas.`, 'operacion');
  return a;
}
