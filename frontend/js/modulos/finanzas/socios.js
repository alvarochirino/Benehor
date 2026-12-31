/* Salida programada de socios. */
const TS = [
  [
    'S1',
    0.2,
    'Primer desembolso del crédito puente (H1)',
    'Precio pagado por nuevos inversionistas; porción del puente solo con autorización escrita'
  ],
  ['S2', 0.3, 'Cierre de créditos de Fase 1 y repago del puente (H2)', 'Nuevos inversionistas; capital nuevo aprobado'],
  ['S3', 0.5, 'Trimestral desde el primer flujo distribuible', 'Nuevos inversionistas; hasta 50% del flujo distribuible']
];
const calsal = () =>
  `<div class="res">${usd(P.un * 3e5)}</div><p>compromiso total por ${nf(P.un)} unidades de salida de US$ 300.000.</p>${barras(
    TS.map(t => [t[0], P.un * 3e5 * t[1]]),
    usd
  )}<p class="no" style="margin-top:16px">Con la tasación interna, el margen del puente para salidas es de unos US$ 0,1 M. El tramo S1 depende casi por completo de nuevos inversionistas.</p>`;
mod('socios', {
  g: 'Finanzas',
  n: 'Salida de socios',
  i: 'sale',
  r: ['fiduciario', 'socio'],
  w: ['fiduciario'],
  html: () => {
    const S = ST.salidas,
      w = puede('socios'),
      pg = s => sum(s.pagos || [], x => x.m);
    return (
      cab(
        'Salida programada de socios',
        'Los socios que salen pasan a ser miembros pasivos: reciben US$ 300.000 por unidad, en tres tramos subordinados a los prestamistas.',
        w ? bt('salida', 'Registrar adhesión', { c: 'p' }) : ''
      ) +
      kpi([
        [sum(S, s => s.un), 'unidades adheridas'],
        [usd(sum(S, s => s.un) * 3e5), 'precio de salida total'],
        [usd(sum(S, pg)), 'pagado'],
        [usd(sum(S, s => s.un * 3e5 - pg(s))), 'saldo de salida']
      ]) +
      (S.length
        ? tabla(
            ['Socio', { n: 'Unidades' }, { n: 'S1' }, { n: 'S2' }, { n: 'S3' }, { n: 'Pagado' }, { n: 'Saldo' }, ''],
            S.map(s => [
              `${esc(s.nombre)}<span class="m">Beneficiario final ${s.kyc ? 'verificado' : 'sin verificar'}</span>`,
              s.un,
              ...TS.map(t => usd(s.un * 3e5 * t[1])),
              usd(pg(s)),
              usd(s.un * 3e5 - pg(s)),
              w ? bt('pagasal', 'Registrar pago', { v: s.id, c: 's' }) : ''
            ])
          )
        : vac('Sin adhesiones registradas', 'Cada socio firma el Anexo E y deposita sus acciones antes del primer pago.')) +
      `<div class="g g2" style="margin-top:24px"><div><h2 style="margin-bottom:8px">Calendario por hitos</h2>${tabla(
        ['Tramo', 'Se libera cuando', 'Fuentes, en orden'],
        TS.map(t => [`<b>${t[0]}</b> ${pct(t[1])}`, t[2], t[3]])
      )}</div><div class="c"><h2>Simulador</h2><div class="f">${inp('un', 'Unidades de salida', { s: 1, a: 1 })}</div>${calc('sal', calsal)}</div></div>`
    );
  }
});
A.salida = () =>
  forma(
    'Registrar adhesión (Anexo E)',
    [
      { k: 'nombre', t: 'Socio', req: 1 },
      { k: 'un', t: 'Unidades de salida', tipo: 'number', min: 1, req: 1, v: 1 },
      { k: 'acc', t: 'Acciones depositadas', tipo: 'number', min: 0 },
      { k: 'f', t: 'Fecha de firma', tipo: 'date', req: 1, v: hoy() },
      { k: 'kyc', t: 'Beneficiario final y residencia fiscal verificados', tipo: 'ck' }
    ],
    d => guardar('salidas', uid('S'), { ...d, pagos: [] }, `Adhesión de salida: ${d.un} unidades`)
  );
A.pagasal = id => {
  const s = uno('salidas', id),
    pag = sum(s.pagos || [], x => x.m);
  forma(
    `Pago a ${esc(s.nombre)}`,
    [
      { k: 't', t: 'Tramo', op: TS.map(t => [t[0], t[0] + ' · ' + pct(t[1])]) },
      { k: 'm', t: 'Monto (US$)', tipo: 'number', min: 0.01, req: 1 },
      { k: 'fu', t: 'Fuente', op: ['Nuevo inversionista (C8)', 'Porción autorizada del puente', 'Capital nuevo aprobado', 'Flujo distribuible'] },
      { k: 'f', t: 'Fecha', tipo: 'date', req: 1, v: hoy() },
      { k: 'aut', t: 'Autorización escrita del prestamista (solo si la fuente es el puente)', tipo: 'ck' }
    ],
    d => {
      const tr = s.un * 3e5 * TS.find(t => t[0] === d.t)[1],
        ya = sum(
          (s.pagos || []).filter(x => x.t === d.t),
          x => x.m
        );
      if (!s.kyc) return 'No se puede pagar sin verificar al beneficiario final (cláusula 5.1).';
      if (d.fu.startsWith('Porción') && (!d.aut || d.t !== 'S1'))
        return 'El puente solo puede pagar el tramo S1 y con autorización escrita del prestamista (cláusula 18.3).';
      if (ya + d.m > tr + 0.01) return `El tramo ${d.t} es de ${usd(tr)} y ya se pagaron ${usd(ya)}.`;
      return guardar('salidas', id, { ...s, pagos: [...(s.pagos || []), d] }, `Pago de salida ${d.t}: ${usd(d.m)}`);
    },
    { nota: `Saldo de salida: ${usd(s.un * 3e5 - pag)}.` }
  );
};
