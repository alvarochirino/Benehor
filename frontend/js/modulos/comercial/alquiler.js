/* Pool de renta de villas. */
const CAN = {
  directo: ['Web directa', 3],
  booking: ['Booking', 15],
  airbnb: ['Airbnb', 15],
  expedia: ['Expedia / Vrbo', 18],
  google: ['Google Hotel Ads', 8]
};
const calren = () => {
  const no = (365 * P.ocu) / 100,
    br = P.vil * no * P.adr,
    co = (br * P.com) / 100,
    ge = ((br - co) * P.ges) / 100,
    li = ((P.vil * no) / Math.max(P.noc, 1)) * P.lim_,
    ne = br - co - ge - li;
  return `<div class="res">${usd(ne / Math.max(P.vil, 1))}</div><p>neto anual por villa para el propietario, antes de cuota de condominio, impuestos y mantenimiento.</p>${tabla(['Concepto', { n: 'US$ al año' }], [['Ingreso bruto', nf(br)], ['Comisión de canales', '−' + nf(co)], ['Gestión del operador', '−' + nf(ge)], ['Limpieza', '−' + nf(li)], { at: 'class="tot"', c: ['Neto del pool', nf(ne)] }])}<p class="m" style="margin-top:8px">RevPAR ${usd((P.adr * P.ocu) / 100, 2)}. ${P.ocu < 40 ? '<b>Bajo 40% dos trimestres seguidos, el contrato exige un plan de corrección.</b>' : P.ocu <= 55 ? 'Dentro de la meta del año 1 (45–55%) o cerca de ella.' : 'En la meta estabilizada (55–60%) o por encima: valídelo con mercado.'}</p>`;
};
mod('alquiler', {
  g: 'Comercial',
  n: 'Pool de renta',
  i: 'cal',
  r: ['operativo', 'inversor', 'comercial'],
  w: ['operativo', 'comercial'],
  html: () => {
    const d0 = new Date(hoy() + 'T12:00'),
      y = d0.getFullYear(),
      m = d0.getMonth(),
      dn = new Date(y, m + 1, 0).getDate(),
      pre = `${y}-${String(m + 1).padStart(2, '0')}-`,
      U = [...new Set(ST.reservas.map(r => r.lote))].sort((a, b) => a - b),
      w = puede('alquiler');
    return (
      cab(
        'Pool de renta de villas',
        'En la Fase 1 un operador renta las villas como hotel distribuido. Un lote no admite dos reservas en las mismas noches, sin importar el canal.',
        w ? bt('reserva', 'Nueva reserva', { c: 'p' }) : ''
      ) +
      tabs('ren', [
        [
          'sim',
          'Simulador',
          () =>
            `<div class="g g2"><div class="c"><h2>Supuestos</h2><div class="f">${inp('vil', 'Villas en el pool', { s: 1 })}${inp('adr', 'Tarifa media (US$)', { h: 'Referencia del data room: US$ 100–150' })}${inp('ocu', 'Ocupación (%)', { b: 100 })}${inp('com', 'Comisión media de canal (%)')}${inp('ges', 'Gestión del operador (%)')}${inp('lim_', 'Limpieza por reserva (US$)')}${inp('noc', 'Noches por reserva', { a: 1 })}</div></div><div class="c">${calc('ren', calren)}</div></div>`
        ],
        [
          'cal',
          'Calendario',
          () =>
            U.length
              ? `<div class="scroll"><div class="cal" style="--d:${dn}"><span class="h">Lote</span>${Array.from({ length: dn }, (_, i) => `<span class="h">${i + 1}</span>`).join('')}${U.map(
                  u =>
                    `<b>Lote ${esc(u)}</b>${Array.from({ length: dn }, (_, i) => {
                      const f = pre + String(i + 1).padStart(2, '0'),
                        r = ST.reservas.find(x => x.lote === u && f >= x.ini && f < x.fin);
                      return `<span${r ? ` class="r" title="${esc(r.huesped)} · ${CAN[r.canal]?.[0] || ''}"` : ''}></span>`;
                    }).join('')}`
                ).join('')}</div></div><h2 style="margin:24px 0 8px">Reservas</h2>${tabla(
                  ['Lote', 'Huésped', 'Entrada', 'Salida', 'Canal', { n: 'Total' }, ''],
                  ST.reservas.map(r => [
                    r.lote,
                    esc(r.huesped),
                    fch(r.ini),
                    fch(r.fin),
                    CAN[r.canal]?.[0],
                    usd(r.tarifa * (dias(r.ini) - dias(r.fin))),
                    w ? bt('borrares', 'Cancelar', { v: r.id, c: 's' }) : ''
                  ])
                )}`
              : vac(
                  'Sin reservas',
                  'Cuando haya villas entregadas, registre aquí las reservas de todos los canales.',
                  w ? bt('reserva', 'Nueva reserva', { c: 'p' }) : ''
                )
        ],
        ['kpi', 'Metas del operador', () => tabla(['Indicador', 'Año 1', 'Estabilizado', 'Consecuencia contractual'], D.kpi)]
      ])
    );
  }
});
A.reserva = () =>
  forma(
    'Nueva reserva',
    [
      { k: 'lote', t: 'Lote', tipo: 'number', min: 1, max: 208, req: 1 },
      { k: 'huesped', t: 'Huésped', req: 1 },
      { k: 'ini', t: 'Entrada', tipo: 'date', req: 1, v: hoy() },
      { k: 'fin', t: 'Salida', tipo: 'date', req: 1 },
      { k: 'canal', t: 'Canal', op: Object.entries(CAN).map(([k, v]) => [k, `${v[0]} (${v[1]}%)`]) },
      { k: 'tarifa', t: 'Tarifa por noche (US$)', tipo: 'number', min: 1, req: 1, v: P.adr }
    ],
    d =>
      d.fin <= d.ini
        ? 'La salida debe ser posterior a la entrada.'
        : !/S2|S3/.test(lote(d.lote)?.s)
          ? 'Solo lotes de S2 y S3 entran al pool de renta.'
          : ST.reservas.some(r => r.lote === d.lote && d.ini < r.fin && d.fin > r.ini)
            ? 'Ese lote ya tiene una reserva en esas noches.'
            : guardar('reservas', uid('R'), d, `Reserva del lote ${d.lote}, ${fch(d.ini)} a ${fch(d.fin)}`)
  );
A.borrares = id =>
  conf('¿Cancelar la reserva?', 'Las noches quedan libres en todos los canales.', () => borrar('reservas', id, 'Reserva ' + id + ' cancelada'));
