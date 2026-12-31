/* Presupuesto de Fase 1A. */
const eje = (p, t) =>
    sum(
      ST.movs.filter(m => m.p === p && m.t === t),
      m => m.m
    ),
  TM = { comp: 'Compromiso', gasto: 'Gasto', pago: 'Pago' };
const planm = () => Array.from({ length: 12 }, (_, i) => sum(D.f1a, x => (i + 1 >= x[3] && i + 1 <= x[4] ? x[2] / (x[4] - x[3] + 1) : 0)));
mod('poa', {
  g: 'Finanzas',
  n: 'Presupuesto Fase 1A',
  i: 'poa',
  r: ['operativo', 'inversor', 'fiduciario'],
  w: ['operativo'],
  html: () => {
    const T = sum(D.f1a, x => x[2]),
      c = sum(D.f1a, x => eje(x[0], 'comp')),
      g = sum(D.f1a, x => eje(x[0], 'gasto')),
      pg = sum(D.f1a, x => eje(x[0], 'pago')),
      pm = planm(),
      w = puede('poa');
    return (
      cab(
        'Presupuesto y ejecución de Fase 1A',
        'Trece partidas en doce meses desde el cierre del puente. La ejecución respeta tres reglas: no comprometer más que el presupuesto, no gastar más que lo comprometido y no pagar más que lo gastado.',
        bt('csvmov', 'Descargar CSV')
      ) +
      kpi([
        [usd(T), 'presupuesto'],
        [usd(c), `comprometido · ${pct(c / T, 1)}`],
        [usd(g), `gastado · ${pct(g / T, 1)}`],
        [usd(pg), 'pagado'],
        [usd(T - c), 'saldo por comprometer']
      ]) +
      tabs('poa', [
        [
          'p',
          'Partidas',
          () =>
            tabla(
              ['Partida', { n: 'Presupuesto' }, 'Meses', { n: 'Comprometido' }, { n: 'Gastado' }, { n: 'Pagado' }, ''],
              D.f1a.map(x => [
                `<b>${x[0]}</b> ${x[1]}<span class="m">${x[6]}${x[5] ? ' · TDR ' + x[5] : ''}</span>`,
                usd(x[2]),
                `M${x[3]}–M${x[4]}`,
                usd(eje(x[0], 'comp')),
                usd(eje(x[0], 'gasto')),
                usd(eje(x[0], 'pago')),
                w ? bt('movi', 'Registrar', { v: x[0], c: 's' }) : ''
              ])
            )
        ],
        [
          'f',
          'Flujo de caja',
          () => {
            let s = 0;
            const ac = pm.map(v => (s += v));
            return `<h2 style="margin-bottom:8px">Desembolso acumulado previsto</h2>${lineas(
              [
                { n: 'Acumulado', c: 'var(--mar)', a: 1, v: ac },
                { n: 'Del mes', c: 'var(--teja)', v: pm }
              ],
              pm.map((_, i) => 'M' + (i + 1)),
              { f: v => nf(v / 1e6, 1) + ' M', t: 'Flujo de Fase 1A' }
            )}<p class="m" style="margin-top:8px">Programación propuesta: reparte cada partida en partes iguales entre su mes inicial y final. Ajústela con el cronograma del PMO.</p>`;
          }
        ],
        [
          'm',
          `Movimientos (${ST.movs.length})`,
          () =>
            ST.movs.length
              ? tabla(
                  ['Fecha', 'Partida', 'Tipo', 'Proveedor y referencia', { n: 'Monto' }, ''],
                  [...ST.movs]
                    .sort((a, b) => b.f.localeCompare(a.f))
                    .map(m => [
                      fch(m.f),
                      esc(m.p),
                      TM[m.t],
                      `${esc(m.prov)}<span class="m">${esc(m.ref)}</span>`,
                      usd(m.m),
                      w ? bt('borramov', 'Anular', { v: m.id, c: 's' }) : ''
                    ])
                )
              : vac('Sin movimientos', 'El primer registro será el cierre del crédito puente o del primer grupo de acciones.')
        ]
      ])
    );
  }
});
A.movi = id => {
  const x = D.f1a.find(y => y[0] === id),
    c = eje(id, 'comp'),
    g = eje(id, 'gasto'),
    p = eje(id, 'pago');
  forma(
    `${id}: registrar movimiento`,
    [
      { k: 't', t: 'Tipo', op: Object.entries(TM) },
      { k: 'm', t: 'Monto (US$)', tipo: 'number', min: 0.01, req: 1 },
      { k: 'f', t: 'Fecha', tipo: 'date', req: 1, v: hoy() },
      { k: 'prov', t: 'Proveedor', req: 1 },
      { k: 'ref', t: 'Contrato, factura o comprobante', req: 1, w: 1 }
    ],
    d =>
      d.t === 'comp' && c + d.m > x[2] + 0.01
        ? `Supera el presupuesto: quedan ${usd(x[2] - c, 2)}. Se necesita una reformulación aprobada por el Comité.`
        : d.t === 'gasto' && g + d.m > c + 0.01
          ? `Supera lo comprometido: quedan ${usd(c - g, 2)}.`
          : d.t === 'pago' && p + d.m > g + 0.01
            ? `Supera lo gastado: quedan ${usd(g - p, 2)} por pagar.`
            : guardar('movs', uid('M'), { ...d, p: id }, `${TM[d.t]} de ${usd(d.m)} en ${id}`),
    { nota: `Presupuesto ${usd(x[2])}. Comprometido ${usd(c)}, gastado ${usd(g)}, pagado ${usd(p)}.` }
  );
};
A.borramov = id => {
  const m = uno('movs', id),
    r = eje(m.p, m.t) - m.m,
    sig = m.t === 'comp' ? 'gasto' : m.t === 'gasto' ? 'pago' : null;
  if (sig && eje(m.p, sig) > r + 0.01) return aviso(`Anule primero los movimientos de ${TM[sig].toLowerCase()} que dependen de este.`);
  conf('¿Anular el movimiento?', `${TM[m.t]} de ${usd(m.m)} en ${esc(m.p)}.`, () =>
    borrar('movs', id, `Anulado: ${TM[m.t]} de ${usd(m.m)} en ${m.p}`)
  );
};
A.csvmov = () =>
  bajar(
    'Benehor ejecucion Fase 1A.csv',
    csv(
      ['Partida', 'Descripción', 'Presupuesto', 'Comprometido', 'Gastado', 'Pagado'],
      D.f1a.map(x => [x[0], x[1], x[2], eje(x[0], 'comp'), eje(x[0], 'gasto'), eje(x[0], 'pago')])
    )
  );
