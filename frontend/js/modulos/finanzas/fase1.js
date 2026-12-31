/* Fase 1 y crédito puente. */
const PUE = 3073000;
const calpue = () => {
  const mx = (P.tas * P.ltv) / 100,
    m = Math.min(PUE, mx),
    f = PUE - m;
  return `<div class="res">${mus(m)}</div><p>puente máximo: el menor entre ${mus(PUE)} y ${nf(P.ltv)}% de la tasación.</p>${f > 1 ? `<p class="no" style="margin-top:16px">Faltan ${usd(f)} de la Fase 1A. Orden de recorte: porción de salida de socios, PMO y diseño. Nunca estudios, permisos ni contingencia. La diferencia se cubre con más capital en el primer cierre.</p>` : `<p style="margin-top:8px">Cobertura completa. El puente equivale al ${nf((m / P.tas) * 100, 1)}% de la tasación.</p>`}<p class="m" style="margin-top:8px">Intereses a ${nf(P.tp, 1)}% con 60% de uso medio y 12 meses: ${usd(((m * P.tp) / 100) * 0.6)}. La reserva presupuestada es ${usd(221000)}.</p>`;
};
const calrep = () => {
  const ing = 24 * P.pv + 20 * P.pr,
    co = 17.02e6,
    it = 1.05e6,
    mg = ing - co - it,
    an = cuota(25.44e6, P.ti / 100, 10),
    rq = an * P.dsc;
  return `${tabla(['Prueba', { n: 'US$ M' }], [['Venta de 24 villas y 20 residencias', nf(ing / 1e6, 2)], ['Costo vertical con blandos', '−17,02'], ['Intereses del crédito vertical', '−1,05'], { at: 'class="tot"', c: ['Margen antes de infraestructura', nf(mg / 1e6, 2)] }, ['Servicio anual de la facilidad de US$ 25,44 M a 10 años', nf(an / 1e6, 2)], ['Flujo anual requerido con DSCR ' + nf(P.dsc, 2) + '×', nf(rq / 1e6, 2)]])}<p class="no" style="margin-top:16px">${mg <= 0 ? 'A estos precios las viviendas no pagan su propio costo.' : `El margen de toda la Fase 1 cubre ${nf(mg / an, 1)} años de servicio de la facilidad.`} El repago depende de los Tramos 2 y 3, de lotes servidos y de lotes hoteleros. Mientras tanto no hay utilidades que repartir.</p>`;
};
mod('fase1', {
  g: 'Finanzas',
  n: 'Fase 1 y crédito',
  i: 'banco',
  r: ['inversor', 'fiduciario'],
  html: () =>
    cab(
      'Fase 1 y crédito',
      'US$ 4,15 M para volver bancable el proyecto (1A) y US$ 41,62 M para entregar 44 viviendas con sus servicios (1B).',
      `<a class="b" target="_blank" rel="noopener" href="${D.meta.docs.fase1}">Propuesta operativa</a>`
    ) +
    tabs('fas', [
      [
        'f',
        'Fuentes y usos',
        () =>
          `<div class="g g2"><div><h2 style="margin-bottom:16px">Usos de Fase 1B</h2>${barras(
            D.f1b.map(x => [x[1], x[2]]),
            v => nf(v, 2) + ' M'
          )}<p style="margin-top:16px"><b>Total: US$ ${nf(
            sum(D.f1b, x => x[2]),
            2
          )} M.</b> Obra dura US$ 32,40 M. No incluye intereses de la facilidad durante obra (unos US$ 2,9 M a 9%).</p></div><div><h2 style="margin-bottom:16px">Fuentes permanentes</h2>${barras(
            D.fuentes.map(x => [`${x[0]}<span class="m">${x[2]}</span>`, x[1]]),
            v => nf(v, 2) + ' M'
          )}<p style="margin-top:16px"><b>Total: US$ ${nf(
            sum(D.fuentes, x => x[1]),
            2
          )} M</b>, que cubren 1B y devuelven el puente. El puente de US$ 3,07 M es transitorio y no se suma.</p></div></div>`
      ],
      [
        'p',
        'Crédito puente',
        () =>
          `<div class="g g2"><div class="c"><h2>Supuestos</h2><div class="f">${inp('tas', 'Tasación de la tierra (US$)', { h: 'US$ 7.062.063 es un valor interno, sin tasador' })}${inp('ltv', 'Préstamo / valor (%)', { b: 100 })}${inp('tp', 'Tasa anual (%)')}</div></div><div class="c">${calc('pue', calpue)}</div></div><h2 style="margin-bottom:8px">Condiciones habituales del crédito constructivo</h2>${tabla(
            ['Condición', 'Umbral propuesto'],
            [
              ['Préstamo / costo del lote vertical', '≤ 65%'],
              ['Capital del promotor', '≥ 35% del costo'],
              ['Preventas', '≥ 50% de unidades con depósito ≥ 20% en escrow'],
              ['Presupuesto', 'BoQ y 3 cotizaciones por paquete; ≥ 80% del costo documentado'],
              ['DSCR de activos de renta', '≥ 1,20×; objetivo 1,40–1,70×'],
              ['Precio de liberación por unidad', '110–120% del préstamo asignado']
            ]
          )}`
      ],
      [
        'r',
        'Capacidad de repago',
        () =>
          `<div class="g g2"><div class="c"><h2>Supuestos</h2><div class="f">${inp('pv', 'Precio de villa (US$)')}${inp('pr', 'Precio de residencia (US$)')}${inp('ti', 'Tasa de la facilidad (%)')}${inp('dsc', 'DSCR exigido', { s: 0.05 })}</div></div><div class="c">${calc('rep', calrep)}</div></div>`
      ]
    ])
});
