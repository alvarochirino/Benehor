/* Fideicomiso: cuentas, cascada y desembolsos. */
const calcas = () => {
  let r = P.wing;
  const n = [
      ['w1', D.casc[0]],
      ['w2', D.casc[1]],
      ['w3', D.casc[2]],
      ['w4', D.casc[3]],
      ['w5', D.casc[4]],
      ['w6', D.casc[5]],
      ['w7', D.casc[6]]
    ].map(([k, t]) => {
      const a = Math.min(r, P[k]);
      r -= a;
      return [t, a, P[k]];
    }),
    c8 = r * 0.5,
    c9 = P.wds === 'si' ? r - c8 : 0;
  return `<ol class="pasos">${n.map(([t, a, q]) => `<li${a ? '' : ' class="cero"'}><span>${t}${a < q ? `<span class="m">Faltan ${usd(q - a)}: los niveles siguientes no reciben fondos</span>` : ''}</span><b>${usd(a)}</b></li>`).join('')}<li${r ? '' : ' class="cero"'}><span>${D.casc[7]}<span class="m">C8 ${usd(c8)} · C9 ${usd(c9)}${r && P.wds !== 'si' ? ` · ${usd(r - c8)} retenidos por prueba DSCR` : ''}</span></span><b>${usd(r)}</b></li></ol>`;
};
mod('fideicomiso', {
  g: 'Finanzas',
  n: 'Fideicomiso',
  i: 'escudo',
  r: ['inversor', 'fiduciario', 'operativo'],
  w: ['fiduciario', 'operativo'],
  html: () =>
    cab(
      'Fideicomiso',
      'Ningún fondo entra o sale fuera de estas nueve cuentas, y ningún pago sale sin su paquete documental completo.',
      `<a class="b" target="_blank" rel="noopener" href="${D.meta.docs.fideicomiso}">Borrador del contrato</a>` +
        (puede('fideicomiso') ? bt('desem', 'Solicitar desembolso', { c: 'p' }) : '')
    ) +
    tabs('fid', [
      [
        'd',
        `Desembolsos (${ST.desemb.length})`,
        () =>
          ST.desemb.length
            ? tabla(
                ['Solicitud', 'Cuenta', { n: 'Monto' }, 'Paquete documental', 'Estado', ''],
                [...ST.desemb]
                  .sort((a, b) => b.f.localeCompare(a.f))
                  .map(d => {
                    const q = D.pdoc[d.tipo],
                      k = (d.docs || []).length;
                    return [
                      `<b>${esc(d.id)}</b> ${esc(d.ben)}<span class="m">${esc(d.tipo)} · ${fch(d.f)}</span>`,
                      d.cta,
                      usd(d.m),
                      et(`${k} de ${q.length}`, k === q.length ? 'ok' : 'av'),
                      et(d.estado, d.estado === 'Pagado' ? 'ok' : d.estado === 'Rechazado' ? 'mal' : 'av'),
                      puede('fideicomiso') && !/Pagado|Rechazado/.test(d.estado) ? bt('revdes', 'Revisar', { v: d.id, c: 's' }) : ''
                    ];
                  })
              )
            : vac('Sin solicitudes', 'Las cuentas se abren cuando el contrato esté firmado (condición V14).')
      ],
      [
        'c',
        'Cuentas',
        () =>
          tabla(
            ['Cuenta', 'Recibe', 'Paga', 'Saldo mínimo'],
            D.ctas.map(c => [`<b>${c[0]}</b> ${c[1]}`, c[2], c[3], c[4]])
          )
      ],
      [
        'w',
        'Cascada de pagos',
        () =>
          `<div class="g g2"><div class="c"><h2>Recaudo del mes y obligaciones</h2><div class="f">${inp('wing', 'Recaudo (US$)')}${D.casc
            .slice(0, 7)
            .map((t, i) => inp('w' + (i + 1), `${i + 1}. ${t}`))
            .join('')}${inp('wds', '¿DSCR ≥ 1,30× por 12 meses y autorización del Comité?', {
            op: [
              ['no', 'No'],
              ['si', 'Sí']
            ]
          })}</div></div><div class="c"><h2>Aplicación</h2>${calc('cas', calcas)}</div></div>`
      ],
      [
        'p',
        'Paquetes documentales',
        () =>
          `<div class="g g3">${Object.entries(D.pdoc)
            .map(([t, L]) => `<div class="c"><h3>${t}</h3>${L.map(x => `<p style="padding:8px 0">${x}</p>`).join('')}</div>`)
            .join('')}</div>`
      ]
    ])
});
A.desem = () =>
  forma(
    'Solicitar desembolso',
    [
      { k: 'tipo', t: 'Tipo', op: Object.keys(D.pdoc) },
      { k: 'cta', t: 'Cuenta que paga', op: D.ctas.filter(c => /C2|C3|C4|C6|C7|C9/.test(c[0])).map(c => [c[0], c[0] + ' ' + c[1]]) },
      { k: 'ben', t: 'Beneficiario', req: 1 },
      { k: 'm', t: 'Monto (US$)', tipo: 'number', min: 0.01, req: 1 },
      { k: 'con', t: 'Concepto', tipo: 'area', req: 1 }
    ],
    d =>
      d.cta === 'C3' && puerta('G1')[0] < puerta('G1')[1]
        ? 'La cuenta C3 está bloqueada hasta cerrar la puerta G1 (cláusula 16.4).'
        : d.tipo === 'Distribución a socios' && d.cta !== 'C9'
          ? 'Las distribuciones solo salen de la cuenta C9.'
          : guardar('desemb', uid('D'), { ...d, f: hoy(), estado: 'Solicitado', docs: [] }, `Desembolso solicitado: ${usd(d.m)} a ${d.ben}`)
  );
A.revdes = id => {
  const d = uno('desemb', id),
    q = D.pdoc[d.tipo];
  forma(
    `Revisar ${id}`,
    [
      ...q.map((t, i) => ({ k: 'q' + i, t, tipo: 'ck', v: d.docs.includes(i) })),
      { k: 'com', t: 'Acta del Comité (obligatoria sobre US$ 100.000)', v: d.com, w: 1 },
      { k: 'estado', t: 'Decisión', op: ['Solicitado', 'Observado', 'Aprobado', 'Pagado', 'Rechazado'], v: d.estado }
    ],
    v => {
      const docs = q.map((_, i) => i).filter(i => v['q' + i]);
      if (/Aprobado|Pagado/.test(v.estado) && docs.length < q.length)
        return `Faltan ${q.length - docs.length} documentos: no se puede aprobar ni pagar.`;
      if (/Aprobado|Pagado/.test(v.estado) && d.m > 1e5 && !v.com) return 'Los pagos sobre US$ 100.000 exigen acta del Comité.';
      if (v.estado === 'Pagado' && d.estado !== 'Aprobado') return 'Primero debe quedar aprobado.';
      return guardar('desemb', id, { ...d, docs, com: v.com, estado: v.estado }, `Desembolso ${id}: ${v.estado}`);
    },
    { nota: `${esc(d.ben)} · ${usd(d.m, 2)} · cuenta ${esc(d.cta)}. ${esc(d.con)}` }
  );
};
