/* Costos partida por partida. */
let GX = '',
  CQ = '';
const capF = () => CAP.filter(c => (!GX || c.g === GX) && (!CQ || (c.n + c.en + c.bs).toLowerCase().includes(CQ.toLowerCase())));
const ctab = () => {
  const L = capF(),
    t = ['lo', 'b', 'hi'].map(k => sum(L, c => c[k]));
  return tabla(
    ['Partida', { n: 'Cantidad' }, { n: 'Precio unitario' }, { n: 'Bajo' }, { n: 'Base' }, { n: 'Alto' }, 'Sustento'],
    [
      ...L.map(c => ({
        at: `data-a="partida" data-v="${c.id}" tabindex="0"`,
        c: [
          `<b>${c.id}</b> ${c.n}`,
          typeof c.q === 'number' && c.g !== 'J' ? `${nf(c.q)} ${c.u}` : '% de obra',
          typeof c.r[1] === 'number' && c.g !== 'J' ? usd(c.r[1], c.r[1] < 100 ? 2 : 0) : '—',
          mus(c.lo),
          `<b>${mus(c.b)}</b>`,
          mus(c.hi),
          et({ KNOWN: 'Documentado', ESTIMATED: 'Estimado', PARAMETRIC: 'Paramétrico', ALLOWANCE: 'Provisión' }[c.st], c.st === 'KNOWN' ? 'ok' : '')
        ]
      })),
      { at: 'class="tot"', c: ['Total', '', '', ...t.map(x => mus(x)), ''] }
    ]
  );
};
mod('costos', {
  g: 'Finanzas',
  n: 'Costos',
  i: 'suma',
  r: ['operativo', 'tecnico', 'inversor', 'fiduciario'],
  tras: M => {
    const q = $('#cq', M);
    if (q)
      q.oninput = () => {
        CQ = q.value;
        $('#ct').innerHTML = ctab();
      };
  },
  html: () => {
    const T = k => sum(CAP, c => c[k]);
    return (
      cab(
        `Benehor cuesta ${mus(T('b'), 0)}; ${cotiz() ? pct(cotiz()) + ' de la obra 1B está cotizada' : 'ningún paquete tiene tres cotizaciones'}`,
        `Estimación paramétrica AACE Clase 5. Rango: ${mus(T('lo'), 0)} a ${mus(T('hi'), 0)}. Hoteles, residencia senior y comercio (US$ 239 M) son capital de franquiciatarios.`,
        bt('csvcapex', 'Descargar CSV') + `<a class="b" href="${D.meta.docs.modelo}" target="_blank" rel="noopener">Modelo en Drive</a>`
      ) +
      tabs('cos', [
        [
          'p',
          'Partidas',
          () =>
            `<div class="g g21"><div>${barras(
              Object.entries(D.grupos).map(([g, n]) => [
                `${g}. ${n}`,
                sum(
                  CAP.filter(c => c.g === g),
                  c => c.b
                )
              ]),
              v => mus(v, 1)
            )}</div><div class="c"><h2>Qué mueve el costo</h2><p>El 31% es vivienda y el 24% son blandos y reservas. La base supone materiales de Yucatán sin aranceles: si la exención no se acredita, el costo se acerca a la banda alta.</p><p style="margin-top:8px">El presupuesto anterior de US$ 10,9 M cubría 15 partidas de infraestructura y no el proyecto completo.</p></div></div><div class="f" style="max-width:640px;margin-bottom:8px"><label>Buscar partida<input id="cq" type="search" value="${esc(CQ)}"></label></div><div class="ley">${bt('grupo', 'Todas', { v: '', c: 's' + (GX ? '' : ' p') })}${Object.keys(
              D.grupos
            )
              .map(g => bt('grupo', g, { v: g, c: 's' + (GX === g ? ' p' : '') }))
              .join('')}</div><div id="ct">${ctab()}</div>`
        ],
        [
          't',
          'Tramos y escenarios',
          () =>
            `<div class="g g2"><div><h2 style="margin-bottom:8px">Tramos de financiamiento</h2>${tabla(
              ['Tramo', { n: 'Capital' }, 'Entrega'],
              D.tramos.map(t => [`<b>${t.n}</b><span class="m">${t.s}</span>`, mus(t.c, 1), t.h])
            )}<p class="m" style="margin-top:8px">Sin la pista, el Tramo 1 baja a unos US$ 75,2 M.</p></div><div><h2 style="margin-bottom:8px">Escenarios de programa</h2>${tabla(
              ['Escenario', { n: 'Villas' }, { n: 'Residencias' }, { n: 'Capital' }, { n: 'Empleo permanente directo' }],
              D.esc.map(e => [e.n, e.villas, e.res, mus(e.cap, 0), nf(e.fte)])
            )}</div></div><h2 style="margin-bottom:8px">Programa de franquicias, capital de terceros</h2>${tabla(
              ['Lote', 'Programa', { n: 'Capital' }, { n: 'Puestos' }],
              D.franq.map(f => [f.n, f.q, mus(f.c * 1e6, 1), nf(f.fte, 1)])
            )}`
        ]
      ])
    );
  }
});
A.grupo = v => {
  GX = v;
  refrescar(1);
};
A.partida = id => {
  const c = CAP.find(x => x.id === id);
  dlg(
    `<h2>${c.id} · ${c.n}</h2>${tabla(
      ['Dato', 'Valor'],
      [
        ['Descripción de origen', esc(c.en)],
        ['Cantidad', c.g === 'J' ? 'Porcentaje de obra dura' : `${nf(c.q)} ${c.u}`],
        ['Precio unitario bajo, base y alto', c.g === 'J' ? '—' : c.r.map(x => usd(x, x < 100 ? 2 : 0)).join(' · ')],
        ['Monto base', usd(c.b)],
        ['Banda', `${usd(c.lo)} a ${usd(c.hi)}`],
        ['Mano de obra', `${pct(c.lab || 0)} del monto · ${nf(c.jy, 1)} años-persona`],
        ['Confianza', esc(c.cf)],
        ['Sustento', esc(c.bs)]
      ]
    )}<div class="pie">${bt('cerrar', 'Cerrar')}</div>`
  );
};
A.csvcapex = () =>
  bajar(
    'Benehor costos.csv',
    csv(
      [
        'Id',
        'Grupo',
        'Partida',
        'Item (EN)',
        'Cantidad',
        'Unidad',
        'P.U. bajo',
        'P.U. base',
        'P.U. alto',
        'Bajo US$',
        'Base US$',
        'Alto US$',
        'Años-persona',
        'Estado',
        'Confianza',
        'Sustento'
      ],
      CAP.map(c => [c.id, D.grupos[c.g], c.n, c.en, c.q, c.u, ...c.r, c.lo, c.b, c.hi, c.jy, c.st, c.cf, c.bs])
    )
  );
