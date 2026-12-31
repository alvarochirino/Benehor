/* Monitoreo MRV. */
/* ---------- MRV ----------
 * k: código · s: signo en el balance de CO₂e · fr: frecuencia en meses · ev: qué respalda el dato */
const IND = [
  { k: 'sol', n: 'Energía solar generada', u: 'kWh', fr: 1, s: -1, ev: 'Lectura de inversores' },
  { k: 'red', n: 'Energía comprada a la red', u: 'kWh', fr: 1, s: 1, ev: 'Factura de BEL' },
  { k: 'die', n: 'Diésel consumido', u: 'L', fr: 1, s: 1, ev: 'Facturas de combustible' },
  { k: 'agp', n: 'Agua producida', u: 'm³', fr: 1, ev: 'Macromedidor de planta' },
  { k: 'reu', n: 'Agua reutilizada', u: 'm³', fr: 1, ev: 'Medidor de riego' },
  { k: 'res', n: 'Residuos desviados del vertedero', u: 'kg', fr: 1, ev: 'Tiques de pesaje' },
  { k: 'man', n: 'Manglar restaurado', u: 'ha', fr: 3, d: 2, ev: 'Parcelas y foto georreferenciada' },
  { k: 'oxi', n: 'Oxígeno disuelto en canales', u: 'mg/L', fr: 1, d: 1, mn: 5, ev: 'Informe de sonda o laboratorio' }
];
const DIE = 0.00268,
  fco = k => (k === 'die' ? DIE : P.fe / 1000),
  atr = i => {
    const u = ST.mrv
      .filter(m => m.ind === i.k)
      .map(m => m.per)
      .sort()
      .at(-1);
    if (!u) return null;
    const [a, b] = u.split('-').map(Number),
      [y, m] = mesHoy().split('-').map(Number);
    return (y - a) * 12 + m - b - i.fr;
  };
const atrasados = () =>
  puede('mrv') && ST.mrv.length
    ? IND.filter(i => {
        const a = atr(i);
        return a === null || a > 0;
      })
    : [];
const resp = m => {
  const e = m.ev && uno('evidencias', m.ev);
  return !e ? ['Sin respaldo', 'mal'] : e.estado === 'Verificada' ? ['Con respaldo', 'ok'] : ['Respaldo por revisar', 'av'];
};
let MIND = 'sol';
A.mind = v => {
  MIND = v;
  refrescar(1);
};
mod('mrv', {
  g: 'Clima e impacto',
  n: 'Monitoreo MRV',
  i: 'pulso',
  r: ['ambiental', 'operativo', 'inversor', 'tecnico', 'fiscal', 'filantropo'],
  w: ['ambiental'],
  html: () => {
    const w = puede('mrv'),
      M = ST.mrv,
      tc = (k, f) =>
        sum(
          M.filter(m => m.ind === k && (!f || resp(m)[1] === 'ok')),
          m => m.v
        ) * fco(k),
      At = M.length
        ? IND.filter(i => {
            const a = atr(i);
            return a === null || a > 0;
          })
        : [],
      i = IND.find(x => x.k === MIND),
      S = M.filter(m => m.ind === MIND).sort((a, b) => a.per.localeCompare(b.per)),
      ok = M.filter(m => resp(m)[1] === 'ok').length;
    return (
      cab(
        'Monitoreo, reporte y verificación',
        'Mediciones ambientales mes a mes, con la prueba que las respalda. Este balance es de gestión: no genera créditos de carbono por sí mismo.',
        (M.length ? bt('csvmrv', 'Descargar CSV') : '') + (w ? bt('medir', 'Registrar medición', { c: 'p' }) : '')
      ) +
      kpi([
        [nf(tc('sol'), 1) + ' t', 'CO₂e evitado con energía solar'],
        [nf(tc('sol', 1), 1) + ' t', 'de eso, con respaldo verificado'],
        [nf(tc('red') + tc('die'), 1) + ' t', 'CO₂e emitido (red y diésel)'],
        [M.length ? pct(ok / M.length) : '—', 'mediciones con respaldo'],
        [At.length, 'indicadores atrasados']
      ]) +
      tabs('mrv', [
        [
          't',
          'Tablero',
          () =>
            M.length
              ? `<div class="ley" role="group" aria-label="Indicador">${IND.map(x => bt('mind', x.n, { v: x.k, c: 's' + (x.k === MIND ? ' p' : '') })).join('')}</div>${
                  S.length > 1
                    ? `<div style="max-width:900px">${lineas(
                        [
                          { n: i.n, c: 'var(--mar)', a: 1, v: S.map(m => m.v) },
                          ...(i.mn ? [{ n: 'Mínimo', c: 'var(--teja)', v: S.map(() => i.mn) }] : [])
                        ],
                        S.map(m => mesT(m.per).slice(0, 3)),
                        { f: v => nf(v, i.d || 0), t: `${i.n} en ${i.u}` }
                      )}</div>`
                    : ''
                }<p class="m" style="margin-bottom:24px">${i.n} en ${i.u}.${S.length ? '' : ' Sin mediciones todavía.'}${i.mn ? ` Línea roja: mínimo de trabajo de ${i.mn} ${i.u}, por confirmar con el DOE.` : ''}</p>` +
                tabla(
                  ['Indicador', { n: 'Última medición' }, 'Periodo', 'Al día', 'Respaldo'],
                  IND.map(x => {
                    const L = M.filter(m => m.ind === x.k).sort((a, b) => a.per.localeCompare(b.per)),
                      u = L.at(-1),
                      a = atr(x);
                    return [
                      `<b>${x.n}</b>`,
                      u ? `${nf(u.v, x.d || 0)} ${x.u}${x.mn && u.v < x.mn ? ' ' + et('Bajo el mínimo', 'mal') : ''}` : '—',
                      u ? mesT(u.per) : '—',
                      a === null ? et('Sin datos') : a > 0 ? et(`Atrasado ${a} ${a === 1 ? 'mes' : 'meses'}`, 'mal') : et('Al día', 'ok'),
                      u ? et(...resp(u)) : '—'
                    ];
                  })
                )
              : vac(
                  'Sin mediciones',
                  'Empiece por la línea base: consumo de red y diésel del último mes.',
                  w ? bt('medir', 'Registrar medición', { c: 'p' }) : ''
                )
        ],
        [
          'r',
          `Mediciones (${M.length})`,
          () =>
            M.length
              ? tabla(
                  ['Periodo', 'Indicador', { n: 'Valor' }, 'Cómo se midió', 'Respaldo', ''],
                  [...M]
                    .sort((a, b) => b.per.localeCompare(a.per) || a.ind.localeCompare(b.ind))
                    .map(m => {
                      const x = IND.find(q => q.k === m.ind) || {};
                      return [
                        mesT(m.per),
                        x.n,
                        `${nf(m.v, x.d || 0)} ${x.u}`,
                        esc(m.fuente),
                        et(...resp(m)),
                        w ? bt('medir', 'Editar', { v: m.id, c: 's' }) : ''
                      ];
                    })
                )
              : vac('Sin mediciones', 'Se registran una vez por indicador y mes.')
        ],
        [
          'p',
          'Plan de monitoreo',
          () =>
            tabla(
              ['Indicador', 'Unidad', 'Frecuencia', 'Prueba exigida', 'Conversión a CO₂e'],
              IND.map(x => [
                `<b>${x.n}</b>`,
                x.u,
                x.fr === 1 ? 'Mensual' : 'Trimestral',
                x.ev,
                x.k === 'die'
                  ? '2,68 kg por litro (valor por defecto del IPCC)'
                  : x.s
                    ? `${nf(P.fe, 2)} kg por kWh: valor de trabajo, falta el oficial de Belice`
                    : 'No se convierte'
              ])
            ) +
            `<p style="margin-top:16px">Las siete condiciones para acreditar carbono y el archivo de pruebas están en ${ve('carbono') ? '<a href="#carbono">Clima, carbono y evidencias</a>' : 'el módulo de carbono'}.</p>`
        ]
      ])
    );
  }
});
A.medir = id => {
  const m = (id && uno('mrv', id)) || {};
  forma(
    id ? 'Editar medición' : 'Registrar medición',
    [
      { k: 'ind', t: 'Indicador', op: IND.map(i => [i.k, `${i.n} (${i.u})`]), v: m.ind || MIND, w: 1 },
      { k: 'per', t: 'Mes', tipo: 'month', req: 1, v: m.per || mesHoy() },
      { k: 'v', t: 'Valor', tipo: 'number', min: 0, req: 1, v: m.v },
      { k: 'fuente', t: 'Cómo se midió', req: 1, v: m.fuente, w: 1 },
      {
        k: 'ev',
        t: 'Prueba que lo respalda',
        op: [['', 'Sin prueba todavía'], ...ST.evidencias.map(e => [e.id, e.t])],
        v: m.ev,
        h: 'Se cargan en Clima, carbono y evidencias',
        w: 1
      }
    ],
    async d => {
      if (!/^\d{4}-\d\d$/.test(d.per) || d.per > mesHoy()) return 'Elija un mes que ya haya empezado.';
      const k = `${d.ind}-${d.per}`;
      if (k !== id && uno('mrv', k)) return 'Ya hay una medición de ese indicador en ese mes: edítela.';
      const r = await guardar('mrv', k, { ...d, resp: yo() }, `Medición ${k}: ${d.v}`);
      if (r && id && k !== id) await borrar('mrv', id, `Medición ${id} movida a ${k}`);
      MIND = d.ind;
      return r;
    }
  );
};
A.csvmrv = () =>
  bajar(
    'Benehor monitoreo MRV.csv',
    csv(
      ['Mes', 'Indicador', 'Valor', 'Unidad', 'Cómo se midió', 'Respaldo', 'tCO2e'],
      [...ST.mrv]
        .sort((a, b) => a.per.localeCompare(b.per))
        .map(m => {
          const x = IND.find(q => q.k === m.ind) || {};
          return [m.per, x.n, m.v, x.u, m.fuente, resp(m)[0], x.s ? (x.s * m.v * fco(m.ind)).toFixed(2) : ''];
        })
    )
  );
