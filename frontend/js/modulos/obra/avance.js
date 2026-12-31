/* Avance de obra con valor ganado. */
const evm = v => {
  const p = D.paq.find(x => x.id === v.id);
  if (!p || !v.prog) return null;
  const BAC = v.contrato || p.b * 1e6,
    EV = (BAC * v.fis) / 100,
    PV = (BAC * v.prog) / 100,
    AC = v.costo || 0;
  return { BAC, EV, PV, AC, spi: EV / PV, cpi: AC ? EV / AC : null, eac: AC && EV ? (BAC * AC) / EV : BAC };
};
const sem = (x, a, b) => (x == null ? et('—') : et(nf(x, 2), x >= a ? 'ok' : x >= b ? 'av' : 'mal'));
mod('avance', {
  g: 'Obra',
  n: 'Avance de obra',
  i: 'obra',
  r: ['operativo', 'tecnico', 'inversor', 'fiduciario', 'fiscal'],
  w: ['operativo', 'fiscal'],
  html: () => {
    const E = D.paq.map(p => ({ p, v: uno('avance', p.id) })),
      A_ = E.filter(x => x.v)
        .map(x => evm(x.v))
        .filter(Boolean),
      B = 32.4e6,
      EV = sum(A_, x => x.EV);
    return (
      cab('Avance de obra de Fase 1B', 'Valor ganado por paquete. El ingeniero independiente certifica el avance antes de cada desembolso.') +
      kpi([
        [pct(EV / B, 1), 'avance físico ponderado'],
        [mus(EV), 'valor ganado'],
        [A_.length ? nf(EV / sum(A_, x => x.PV), 2) : '—', 'SPI del programa'],
        [sum(A_, x => x.AC) ? nf(EV / sum(A_, x => x.AC), 2) : '—', 'CPI del programa'],
        ['US$ 32,40 M', 'línea base de obra dura']
      ]) +
      tabs('ava', [
        [
          'p',
          'Paquetes',
          () =>
            tabla(
              ['Paquete', { n: 'Línea base' }, 'Físico y programado', 'SPI', 'CPI', { n: 'Costo al terminar' }, ''],
              E.map(({ p, v }) => {
                const m = v && evm(v);
                return [
                  `<b>${p.id}</b> ${p.n}<span class="m">${v?.contratista ? esc(v.contratista) : 'Sin contratista'}${v?.f ? ' · informe ' + fch(v.f) : ''}${v ? ' · ' + (porCert(v) ? 'por certificar' : v.estado === 'Observado' ? 'observado por el fiscal' : 'certificado') : ''}</span>`,
                  mus(p.b * 1e6),
                  v
                    ? `<div class="br" style="grid-template-columns:minmax(90px,1fr) auto"><i><u style="width:${v.fis}%"></u></i><b>${nf(v.fis)}%</b><i><u class="t" style="width:${v.prog}%"></u></i><b>${nf(v.prog)}%</b></div>`
                    : '<small>No iniciado</small>',
                  sem(m?.spi, 0.95, 0.9),
                  sem(m?.cpi, 0.97, 0.93),
                  m ? mus(m.eac) : '—',
                  puede('avance') ? bt('informe', 'Informar', { v: p.id, c: 's' }) : ''
                ];
              })
            )
        ],
        [
          'h',
          'Obras ejecutadas 2019–2022',
          () =>
            `<div class="g g21"><div><p style="margin-bottom:16px">El archivo de Drive documenta estos frentes con fotos, sin valorización certificada: su costo no se cuenta como aporte hasta que se certifique.</p>${tabla(
              ['Frente', 'Estado'],
              D.obra2022.map(o => [o, et('Fotografiado, sin certificar', 'av')])
            )}<p style="margin-top:16px"><a class="b" target="_blank" rel="noopener" href="${drv('1L2Sv_R397GYlYfw-Ni05Ayfezkn1LSd1', 'carpeta')}">Abrir evidencia en Drive</a></p></div><figure class="foto"><img src="img/sitio.jpg" alt="Vista satelital oblicua del predio con vías abiertas"><figcaption>Vías abiertas y pista existente</figcaption></figure></div>`
        ],
        [
          's',
          'Semáforo de control',
          () =>
            tabla(
              ['Indicador', 'Verde', 'Ámbar', 'Rojo: acción obligatoria'],
              D.alert.map(a => [`<b>${a[0]}</b>`, et(a[1], 'ok'), et(a[2], 'av'), et(a[3], 'mal')])
            )
        ]
      ])
    );
  }
});
A.informe = id => {
  const v = uno('avance', id) || {},
    p = D.paq.find(x => x.id === id);
  forma(
    `Informe de avance ${id}`,
    [
      { k: 'contratista', t: 'Contratista', v: v.contratista },
      { k: 'contrato', t: 'Monto de contrato (US$)', tipo: 'number', min: 0, v: v.contrato || p.b * 1e6 },
      { k: 'fis', t: 'Avance físico (%)', tipo: 'number', min: 0, max: 100, req: 1, v: v.fis ?? 0 },
      { k: 'prog', t: 'Avance programado (%)', tipo: 'number', min: 0, max: 100, req: 1, v: v.prog ?? 0 },
      { k: 'costo', t: 'Costo real acumulado (US$)', tipo: 'number', min: 0, req: 1, v: v.costo ?? 0 },
      { k: 'f', t: 'Fecha del informe', tipo: 'date', req: 1, v: hoy() },
      ...(rol === 'admin' || rol === 'fiscal' ? [{ k: 'cert', t: 'Certificado por el fiscal de obra', tipo: 'ck', v: v.cert }] : [])
    ],
    d =>
      d.fis < (v.fis || 0) && !d.cert
        ? 'El avance físico baja respecto del informe anterior: exige certificado del fiscal.'
        : d.f > hoy()
          ? 'La fecha no puede ser futura.'
          : guardar(
              'avance',
              id,
              { ...v, ...d, cert: !!d.cert, estado: d.cert ? 'Certificado' : 'Por certificar' },
              `${id}: avance físico ${d.fis}%, programado ${d.prog}%`
            ),
    { nota: puerta('G1')[0] < puerta('G1')[1] ? 'La puerta G1 sigue abierta: la obra de Fase 1B no debería haber empezado.' : '' }
  );
};
