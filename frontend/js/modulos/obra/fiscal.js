/* Fiscalización: certificar, observar y validar planillas. */
mod('fiscal', {
  g: 'Obra',
  n: 'Fiscalización',
  i: 'lupa',
  r: ['fiscal', 'operativo'],
  w: ['fiscal'],
  html: () => {
    const w = puede('fiscal'),
      C = ST.avance.filter(porCert),
      O = [...ST.inspec].sort((a, b) => (a.estado === 'Cerrada') - (b.estado === 'Cerrada') || String(a.lim).localeCompare(b.lim)),
      E = ST.empleos.filter(e => e.estado === 'Por validar'),
      ab = O.filter(x => x.estado !== 'Cerrada');
    return (
      cab(
        'Fiscalización de obra',
        'Certifique el avance, abra observaciones y valide el empleo que reportan los contratistas. Un paquete con una observación crítica abierta no se puede certificar.',
        w ? bt('nc', 'Nueva observación', { c: 'p' }) : ''
      ) +
      kpi([
        [C.length, 'avances por certificar'],
        [ab.length, 'observaciones sin cerrar'],
        [ab.filter(x => ncEst(x) === 'Vencida').length, 'con plazo vencido'],
        [E.length, 'planillas por validar']
      ]) +
      tabs('fis', [
        [
          'c',
          `Por certificar (${C.length})`,
          () =>
            C.length
              ? tabla(
                  ['Paquete', 'Contratista', { n: 'Físico' }, { n: 'Programado' }, 'Informe', ''],
                  C.map(v => [
                    `<b>${v.id}</b> ${PQ(v.id)}${v.nota ? `<span class="m">${esc(v.nota)}</span>` : ''}`,
                    esc(v.contratista),
                    pct(v.fis / 100),
                    pct(v.prog / 100),
                    fch(v.f) + (v.url ? ` <a href="${esc(v.url)}" target="_blank" rel="noopener">Ver prueba</a>` : ''),
                    w ? bt('certif', 'Revisar', { v: v.id, c: 's p' }) : ''
                  ])
                )
              : vac('Nada por certificar', 'Los informes de los contratistas llegan aquí.')
        ],
        [
          'o',
          `Observaciones (${O.length})`,
          () =>
            O.length
              ? tabla(
                  ['Observación', 'Paquete', 'Gravedad', 'Plazo', 'Estado', ''],
                  O.map(x => [
                    `${esc(x.t)}${x.resp ? `<span class="m">Respuesta: ${esc(x.resp)}${x.url ? ` <a href="${esc(x.url)}" target="_blank" rel="noopener">Prueba</a>` : ''}</span>` : ''}`,
                    `${x.paq}<span class="m">${esc(x.contratista)}</span>`,
                    et(x.sev, x.sev === 'Crítica' ? 'mal' : 'av'),
                    fch(x.lim),
                    estE(ncEst(x)),
                    w && x.estado !== 'Cerrada' ? bt('cierranc', x.estado === 'Respondida' ? 'Revisar' : 'Cerrar', { v: x.id, c: 's' }) : ''
                  ])
                )
              : vac('Sin observaciones', 'Abra una cuando algo no cumpla el contrato o el plano.')
        ],
        [
          'e',
          `Planillas de empleo (${E.length})`,
          () => (E.length ? planillas(E, w) : vac('Sin planillas por validar', 'Se cuentan en Empleo solo cuando usted las valida.'))
        ]
      ])
    );
  }
});
const critica = p => ST.inspec.some(x => x.paq === p && x.sev === 'Crítica' && x.estado !== 'Cerrada');
A.certif = id => {
  const v = uno('avance', id);
  forma(
    `Certificar ${id}`,
    [
      { k: 'dec', t: 'Resultado', op: ['Certificado', 'Observado'] },
      { k: 'fis', t: 'Avance físico comprobado (%)', tipo: 'number', min: 0, max: 100, req: 1, v: v.fis },
      { k: 'notaF', t: 'Nota para el contratista', tipo: 'area' }
    ],
    d => {
      const c = d.dec === 'Certificado';
      if (c && critica(id)) return 'Hay una observación crítica abierta en este paquete. Ciérrela antes de certificar.';
      if (!c && !d.notaF) return 'Explique qué debe corregir el contratista.';
      return guardar(
        'avance',
        id,
        { ...v, fis: d.fis, notaF: d.notaF, cert: c, estado: d.dec, fcert: hoy(), fiscal: yo() },
        `${id}: ${d.dec} en ${d.fis}%`
      );
    },
    { nota: `${esc(v.contratista || 'Sin contratista')} informó ${v.fis}% el ${fch(v.f)}.` }
  );
};
A.nc = () =>
  forma(
    'Nueva observación',
    [
      { k: 'paq', t: 'Paquete', op: D.paq.map(p => [p.id, `${p.id} · ${p.n}`]), w: 1 },
      { k: 't', t: 'Qué no cumple', tipo: 'area', req: 1 },
      { k: 'sev', t: 'Gravedad', op: ['Menor', 'Mayor', 'Crítica'] },
      { k: 'lim', t: 'Plazo para corregir', tipo: 'date', req: 1, v: hoy() }
    ],
    d =>
      d.lim < hoy()
        ? 'El plazo no puede estar en el pasado.'
        : guardar(
            'inspec',
            uid('NC'),
            { ...d, contratista: uno('avance', d.paq)?.contratista || '', f: hoy(), estado: 'Abierta' },
            `Observación ${d.sev.toLowerCase()} en ${d.paq}`
          )
  );
A.cierranc = id => {
  const x = uno('inspec', id);
  forma(
    'Revisar observación',
    [
      {
        k: 'estado',
        t: 'Resultado',
        op: [
          ['Cerrada', 'Corregida: cerrar'],
          ['Abierta', 'No corregida: devolver']
        ]
      },
      { k: 'nota', t: 'Nota', tipo: 'area' }
    ],
    d => guardar('inspec', id, { ...x, ...d, fc: d.estado === 'Cerrada' ? hoy() : '' }, `Observación ${id}: ${d.estado}`),
    { nota: esc(x.t) + (x.resp ? '<br>Respuesta: ' + esc(x.resp) : '') }
  );
};
