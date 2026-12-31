/* Planillas de empleo: las usan contratista, fiscal y el módulo de empleo. */
const planillas = (E, val) =>
  tabla(
    [
      'Periodo',
      'Paquete',
      { n: 'Personas' },
      { n: 'Sarteneja' },
      { n: 'Resto de Corozal' },
      { n: 'Mujeres' },
      { n: 'Jóvenes' },
      { n: 'Capacitadas' },
      'Estado',
      ''
    ],
    E.map(e => [
      mesT(e.per),
      `<b>${esc(e.paq)}</b> ${PQ(e.paq)}<span class="m">${esc(e.contratista)}</span>`,
      nf(e.tot),
      nf(e.loc),
      nf(e.cor),
      nf(e.muj),
      nf(e.jov),
      nf(e.cap),
      estE(e.estado) + (e.nota ? `<span class="m">${esc(e.nota)}</span>` : ''),
      val && e.estado === 'Por validar'
        ? bt('valemp', 'Revisar', { v: e.id, c: 's' })
        : rol === 'contratista' && e.estado !== 'Validado'
          ? bt('emple', 'Corregir', { v: e.id, c: 's' })
          : ''
    ])
  );
A.emple = id => {
  const e = (id && uno('empleos', id)) || {},
    co = rol === 'contratista',
    L = co
      ? ST.avance.filter(v => v.contratista === yo()).map(v => [v.id, `${v.id} · ${PQ(v.id)}`])
      : [...D.paq.map(p => [p.id, `${p.id} · ${p.n}`]), ['OP', PQ('OP')]],
    N = (k, t, h) => ({ k, t, h, tipo: 'number', min: 0, req: 1, v: e[k] ?? 0 });
  forma(
    'Reportar empleo del mes',
    [
      { k: 'paq', t: 'Paquete', op: L, v: e.paq, w: 1 },
      { k: 'per', t: 'Mes', tipo: 'month', req: 1, v: e.per || mesHoy() },
      ...(co ? [] : [{ k: 'contratista', t: 'Empleador', req: 1, v: e.contratista }]),
      N('tot', 'Personas que trabajaron'),
      N('loc', 'De Sarteneja'),
      N('cor', 'Del resto de Corozal'),
      N('muj', 'Mujeres'),
      N('jov', 'Jóvenes de 18 a 29 años'),
      N('cap', 'Recibieron capacitación'),
      N('hh', 'Horas trabajadas'),
      N('pla', 'Pagado a trabajadores (US$)')
    ],
    d => {
      if (!/^\d{4}-\d\d$/.test(d.per) || d.per > mesHoy()) return 'Elija un mes que ya haya empezado.';
      const m = empErr(d);
      if (m) return m;
      const k = `${d.paq}-${d.per}`,
        x = uno('empleos', k);
      if (x?.estado === 'Validado') return 'Esa planilla ya está validada. El fiscal debe observarla antes de corregirla.';
      return guardar(
        'empleos',
        k,
        { ...d, contratista: co ? yo() : d.contratista, estado: 'Por validar', nota: '', f: hoy() },
        `Empleo ${k}: ${d.tot} personas`
      );
    },
    { nota: 'Solo cantidades: no escriba nombres ni documentos de trabajadores.', btn: 'Enviar' }
  );
};
const empErr = d =>
  !(d.tot > 0)
    ? 'Indique cuántas personas trabajaron.'
    : d.loc + d.cor > d.tot
      ? 'Sarteneja más el resto de Corozal no puede superar el total.'
      : ['muj', 'jov', 'cap'].some(k => d[k] > d.tot)
        ? 'Mujeres, jóvenes y capacitadas no pueden superar el total.'
        : '';
A.valemp = id => {
  const e = uno('empleos', id);
  forma(
    'Revisar planilla',
    [
      { k: 'estado', t: 'Resultado', op: ['Validado', 'Observado'] },
      { k: 'nota', t: 'Nota', tipo: 'area' }
    ],
    d =>
      d.estado === 'Observado' && !d.nota
        ? 'Explique qué debe corregir el contratista.'
        : guardar('empleos', id, { ...e, ...d, val: yo() }, `Planilla ${id}: ${d.estado}`),
    { nota: `${esc(e.contratista)}, ${mesT(e.per)}: ${e.tot} personas, ${e.loc} de Sarteneja.` }
  );
};
const empKpi = () => {
  const V = ST.empleos.filter(e => e.estado === 'Validado'),
    u = V.map(e => e.per)
      .sort()
      .at(-1),
    S = (k, p) =>
      sum(
        V.filter(e => !p || e.per === p),
        e => e[k]
      ),
    pm = S('tot');
  return V.length
    ? kpi([
        [nf(S('tot', u)), 'personas trabajando en ' + mesT(u)],
        [pct(S('loc', u) / S('tot', u)), 'de Sarteneja'],
        [pct((S('loc', u) + S('cor', u)) / S('tot', u)), 'del distrito de Corozal'],
        [pct(S('muj', u) / S('tot', u)), 'mujeres'],
        [pct(S('jov', u) / S('tot', u)), 'jóvenes de 18 a 29'],
        [nf(pm / 12, 1), 'años-persona acumulados']
      ])
    : '';
};
const empRes = () => {
  const V = ST.empleos.filter(e => e.estado === 'Validado'),
    M = [...new Set(V.map(e => e.per))].sort(),
    u = M.at(-1),
    S = (k, p) =>
      sum(
        V.filter(e => !p || e.per === p),
        e => e[k]
      ),
    pend = ST.empleos.filter(e => e.estado === 'Por validar').length;
  if (!V.length)
    return vac(
      'Aún no hay empleo registrado',
      'Las cifras aparecerán cuando los contratistas reporten sus planillas y el fiscal las valide. Mientras tanto, la proyección está en la pestaña siguiente.'
    );
  const pm = S('tot'),
    G = {};
  V.filter(e => e.per === u).forEach(e => (G[e.paq] = (G[e.paq] || 0) + e.tot));
  return `<div class="g g21"><div><h2 style="margin-bottom:16px">Personas por mes</h2>${lineas(
    [
      { n: 'Total', c: 'var(--mar)', a: 1, v: M.map(m => S('tot', m)) },
      { n: 'De Sarteneja', c: 'var(--teja)', v: M.map(m => S('loc', m)) }
    ],
    M.map(m => mesT(m).slice(0, 3)),
    { t: 'Personas trabajando por mes, total y de Sarteneja' }
  )}</div><div><h2 style="margin-bottom:16px">Dónde trabajan</h2>${barras(
    Object.entries(G)
      .sort((a, b) => b[1] - a[1])
      .map(([k, n]) => [PQ(k), n])
  )}<p style="margin-top:16px">${usd(S('pla'))} pagados a trabajadores hasta ${mesT(u)}.</p></div></div><p class="m">Solo cuenta planillas validadas por el fiscal${pend ? `; hay ${pend} por validar` : ''}. En ${mesT(u)} hay planillas validadas de ${new Set(V.filter(e => e.per === u).map(e => e.paq)).size} de los ${new Set(V.map(e => e.paq)).size} paquetes con trabajadores. Un año-persona son 12 meses de trabajo de una persona. La proyección de obra es de 7.485: van ${pct(pm / 12 / 7485, 2)}.</p>`;
};
A.csvemp = () =>
  bajar(
    'Benehor empleo.csv',
    csv(
      [
        'Mes',
        'Paquete',
        'Empleador',
        'Personas',
        'Sarteneja',
        'Resto de Corozal',
        'Mujeres',
        'Jóvenes 18-29',
        'Capacitadas',
        'Horas',
        'Pagado US$',
        'Estado'
      ],
      [...ST.empleos]
        .sort((a, b) => a.per.localeCompare(b.per))
        .map(e => [e.per, PQ(e.paq), e.contratista, e.tot, e.loc, e.cor, e.muj, e.jov, e.cap, e.hh, e.pla, e.estado])
    )
  );
