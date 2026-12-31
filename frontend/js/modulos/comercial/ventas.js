/* Ventas y lotes: inventario, cotizador y visitas. */
const VIS = ['Agendada', 'Realizada', 'Reservó', 'No asistió'];
const calquo = () => {
  const i0 = P.qini / 100,
    P0 = P.qpre * (1 - i0),
    i = P.qtas / 1200,
    c = cuota(P0, i, P.qn || 1);
  return `<div class="res">${usd(c, 2)} al mes</div><p>${nf(P.qn)} cuotas, inicial de ${usd(P.qpre * i0)}, total financiado ${usd(P0)}. Intereses del plan: ${usd(c * P.qn - P0)}.</p>${lineas(
    [{ n: 'Saldo de capital', c: 'var(--mar)', a: 1, v: Array.from({ length: 13 }, (_, k) => Math.max(0, saldo(P0, i, P.qn, (P.qn * k) / 12))) }],
    Array.from({ length: 13 }, (_, k) => 'm' + Math.round((P.qn * k) / 12)),
    { h: 190, f: v => nf(v / 1000) + 'k', t: 'Saldo de capital por mes', cada: 2 }
  )}<p class="m">Sistema francés. Tasa, plazo e inicial son condiciones a definir por la gerencia comercial.</p>`;
};
mod('ventas', {
  g: 'Comercial',
  n: 'Ventas y lotes',
  i: 'casa',
  r: ['operativo', 'inversor', 'comercial'],
  w: ['comercial'],
  html: () => {
    const L = LOT.map(l => lote(l.n)),
      V = L.filter(l => /vendido|mora/.test(l.estado)),
      R = L.filter(l => l.estado === 'reservado'),
      w = puede('ventas');
    return (
      cab(
        'Ventas y lotes',
        'Inventario real del plano. Los precios de referencia son de 2021 y se deben re-basar con un estudio de mercado.',
        bt('csvlotes', 'Descargar CSV') + (w ? bt('visita', 'Agendar visita', { c: 'p' }) : '')
      ) +
      kpi([
        [L.filter(l => l.estado === 'disponible').length, 'lotes disponibles'],
        [R.length, 'reservados'],
        [V.length, 'vendidos'],
        [usd(sum([...V, ...R], l => l.precio)), 'valor pactado'],
        [usd(sum([...V], l => plan(l).cob)), 'cobrado según planes']
      ]) +
      tabs('ven', [
        [
          'inv',
          'Inventario',
          () =>
            `<div class="g g2"><div><h2 style="margin-bottom:16px">Valor de lista por sector</h2>${barras(
              D.sectores
                .filter(s => s.pft)
                .map(s => [
                  `${s.id} ${s.n}`,
                  sum(
                    L.filter(l => l.s === s.id),
                    refPrecio
                  )
                ]),
              v => mus(v)
            )}<p class="m" style="margin-top:8px">Precio de tierra por uso, planilla de agosto de 2021. S1 y S5 se negocian con operadores. S2 usa la tarifa de villa de costa como referencia.</p></div><div><h2 style="margin-bottom:16px">Viviendas de catálogo</h2>${tabla(
              ['Modelo', { n: 'Construido' }, { n: 'Costo de obra' }, 'Producto'],
              D.modelos.map(m => [m.n, nf(m.ft) + ' ft²', usd(m.c), m.p])
            )}<p class="m" style="margin-top:8px">Lista 2021: villa ${usd(D.precios.villa)}, residencia ${usd(D.precios.residencia)}.</p></div></div>${
              V.length + R.length
                ? tabla(
                    ['Lote', 'Comprador', 'Producto', { n: 'Precio' }, 'Modalidad', { n: 'Cuotas' }, { n: 'Saldo' }, 'Estado'],
                    [...R, ...V].map(l => {
                      const p = plan(l);
                      return {
                        at: `data-a="lote" data-v="${l.n}" tabindex="0"`,
                        c: [
                          `<b>${l.n}</b> ${l.s}`,
                          esc(l.comprador),
                          esc(l.producto),
                          usd(l.precio),
                          l.modo === 'contado' ? 'Contado' : 'Crédito',
                          l.modo === 'contado' ? '—' : `${l.pag || 0}/${l.nc}`,
                          usd(p.sal),
                          et(EST[l.estado][0], EST[l.estado][2])
                        ]
                      };
                    })
                  )
                : vac(
                    'Ninguna venta registrada en esta plataforma',
                    'La planilla de 2021 marca cuatro lotes vendidos con numeración anterior (P.170: 10, 11, 20 y 21). Confirme la equivalencia y regístrelos desde el plano.',
                    `<a class="b p" href="#plano">Abrir el plano</a>`
                  )
            }`
        ],
        [
          'cot',
          'Cotizador',
          () =>
            `<div class="g g2"><div class="c"><h2>Condiciones</h2><div class="f">${inp('qpre', 'Precio (US$)')}${inp('qini', 'Inicial (%)', { b: 100 })}${inp('qtas', 'Tasa anual (%)')}${inp('qn', 'Cuotas mensuales', { s: 1, a: 1 })}</div></div><div class="c">${calc('quo', calquo)}</div></div>`
        ],
        [
          'vis',
          `Visitas (${ST.visitas.length})`,
          () =>
            ST.visitas.length
              ? tabla(
                  ['Fecha', 'Interesado', 'Lote', 'Canal', 'Estado', ''],
                  [...ST.visitas]
                    .sort((a, b) => (b.f + b.h).localeCompare(a.f + a.h))
                    .map(v => [
                      `${fch(v.f)} ${esc(v.h)}`,
                      `${esc(v.nombre)}<span class="m">${esc(v.contacto)}</span>`,
                      esc(v.lote || '—'),
                      esc(v.canal),
                      et(v.estado, v.estado === 'Reservó' ? 'ok' : v.estado === 'No asistió' ? 'mal' : ''),
                      w ? bt('visita', 'Editar', { v: v.id, c: 's' }) : ''
                    ])
                )
              : vac(
                  'Sin visitas agendadas',
                  'Agende la primera y siga su resultado hasta la reserva.',
                  w ? bt('visita', 'Agendar visita', { c: 'p' }) : ''
                )
        ]
      ])
    );
  }
});
A.visita = id => {
  const v = (id && uno('visitas', id)) || {};
  forma(
    id ? 'Editar visita' : 'Agendar visita',
    [
      { k: 'nombre', t: 'Interesado', req: 1, v: v.nombre },
      { k: 'contacto', t: 'Correo o teléfono', v: v.contacto },
      { k: 'f', t: 'Fecha', tipo: 'date', req: 1, v: v.f || hoy() },
      { k: 'h', t: 'Hora', tipo: 'time', req: 1, v: v.h || '10:00' },
      { k: 'lote', t: 'Lote de interés', tipo: 'number', min: 1, max: 208, v: v.lote },
      { k: 'canal', t: 'Canal', op: ['Sitio web', 'Agente inmobiliario', 'Referido', 'Feria', 'Otro'], v: v.canal },
      { k: 'estado', t: 'Estado', op: VIS, v: v.estado }
    ],
    d =>
      ST.visitas.some(x => x.id !== id && x.f === d.f && x.h === d.h && x.estado === 'Agendada')
        ? 'Ya hay una visita agendada a esa hora.'
        : guardar('visitas', id || uid('V'), { ...v, ...d }, `Visita de ${d.nombre}: ${d.estado}`)
  );
};
