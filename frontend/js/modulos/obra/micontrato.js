/* Contratista: su contrato, avance, observaciones y planillas. */
mod('micontrato', {
  g: 'Obra',
  n: 'Mi contrato',
  i: 'casco',
  r: ['contratista'],
  w: ['contratista'],
  html: () => {
    const N = yo(),
      L = ST.avance.filter(v => v.contratista === N),
      O = ST.inspec.filter(x => x.contratista === N),
      E = ST.empleos.filter(e => e.contratista === N).sort((a, b) => b.per.localeCompare(a.per)),
      C = sum(L, v => v.contrato),
      u = E[0]?.per;
    if (!L.length)
      return (
        cab('Mi contrato', `Sesión de ${esc(N)}.`) +
        (cargando('avance')
          ? '<p class="m">Cargando…</p>'
          : vac('Sin paquetes asignados', 'La administración asigna un paquete escribiendo este nombre como contratista en Avance de obra.'))
      );
    return (
      cab(
        'Mi contrato',
        `${esc(N)}. Informe el avance cada mes; el fiscal de obra lo certifica antes de que se tramite el pago.`,
        bt('emple', 'Reportar empleo', { c: 'p' })
      ) +
      kpi([
        [usd(C), 'contratado'],
        [pct(sum(L, v => (v.contrato * v.fis) / 100) / C, 1), 'avance físico ponderado'],
        [O.filter(x => x.estado === 'Abierta').length, 'observaciones por responder'],
        [
          u
            ? sum(
                E.filter(e => e.per === u),
                e => e.tot
              )
            : '—',
          u ? 'personas en ' + mesT(u) : 'personas reportadas'
        ]
      ]) +
      tabs('mic', [
        [
          'a',
          'Avance',
          () =>
            tabla(
              ['Paquete', { n: 'Contrato' }, { n: 'Físico' }, { n: 'Programado' }, 'Último informe', 'Certificación', ''],
              L.map(v => [
                `<b>${v.id}</b> ${PQ(v.id)}`,
                usd(v.contrato),
                pct(v.fis / 100),
                pct(v.prog / 100),
                fch(v.f),
                estE(v.cert ? 'Certificado' : v.estado || 'Por certificar') + (v.notaF ? `<span class="m">${esc(v.notaF)}</span>` : ''),
                bt('miinf', 'Informar', { v: v.id, c: 's' })
              ])
            )
        ],
        [
          'o',
          `Observaciones (${O.length})`,
          () =>
            O.length
              ? tabla(
                  ['Observación', 'Paquete', 'Gravedad', 'Plazo', 'Estado', ''],
                  O.map(x => [
                    `${esc(x.t)}${x.resp ? `<span class="m">Respuesta: ${esc(x.resp)}</span>` : ''}`,
                    x.paq,
                    esc(x.sev),
                    fch(x.lim),
                    estE(ncEst(x)),
                    x.estado === 'Abierta' ? bt('respnc', 'Responder', { v: x.id, c: 's' }) : ''
                  ])
                )
              : vac('Sin observaciones', 'Las que abra el fiscal aparecerán aquí con su plazo.')
        ],
        [
          'e',
          `Planillas de empleo (${E.length})`,
          () =>
            E.length
              ? planillas(E, 0)
              : vac('Sin planillas', 'Reporte cada mes cuántas personas trabajaron. No se piden nombres.', bt('emple', 'Reportar empleo', { c: 'p' }))
        ]
      ])
    );
  }
});
A.miinf = id => {
  const v = uno('avance', id);
  forma(
    `Informe de avance ${id}`,
    [
      { k: 'fis', t: 'Avance físico (%)', tipo: 'number', min: 0, max: 100, req: 1, v: v.fis },
      { k: 'costo', t: 'Costo real acumulado (US$)', tipo: 'number', min: 0, req: 1, v: v.costo },
      { k: 'f', t: 'Fecha del informe', tipo: 'date', req: 1, v: hoy() },
      { k: 'url', t: 'Enlace a fotos o informe', tipo: 'url', v: '', h: 'https://', w: 1 },
      { k: 'nota', t: 'Trabajos del periodo', tipo: 'area' }
    ],
    d =>
      d.f > hoy()
        ? 'La fecha no puede ser futura.'
        : d.fis < v.fis
          ? 'El avance no puede bajar respecto del informe anterior. Si hay un error, pida al fiscal que lo corrija.'
          : d.url && !/^https:\/\//.test(d.url)
            ? 'El enlace debe empezar con https://'
            : guardar('avance', id, { ...v, ...d, cert: false, estado: 'Por certificar', notaF: '' }, `${id}: informe del contratista, ${d.fis}%`),
    { btn: 'Enviar al fiscal' }
  );
};
A.respnc = id => {
  const x = uno('inspec', id);
  forma(
    'Responder observación',
    [
      { k: 'resp', t: 'Qué se corrigió', tipo: 'area', req: 1 },
      { k: 'url', t: 'Enlace a la prueba', tipo: 'url', h: 'https://', w: 1 }
    ],
    d =>
      d.url && !/^https:\/\//.test(d.url)
        ? 'El enlace debe empezar con https://'
        : guardar('inspec', id, { ...x, ...d, estado: 'Respondida' }, `Observación ${id} respondida`),
    { nota: esc(x.t), btn: 'Enviar respuesta' }
  );
};
