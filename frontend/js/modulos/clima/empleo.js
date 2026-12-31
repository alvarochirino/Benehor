/* Empleo y capacitación. */
mod('empleo', {
  g: 'Clima e impacto',
  n: 'Empleo y capacitación',
  i: 'trabajo',
  r: ['operativo', 'inversor', 'fiscal', 'filantropo'],
  w: ['fiscal'],
  html: () =>
    cab(
      'Empleo y capacitación',
      'Cuánta gente trabaja en Benehor, de dónde viene y cuánto falta para lo proyectado.',
      ST.empleos.length ? bt('csvemp', 'Descargar CSV') : ''
    ) +
    empKpi() +
    tabs('emp', [
      ['r', 'Resultados', empRes],
      [
        'y',
        'Proyección',
        () =>
          '<p style="margin-bottom:16px">Empleo estimado a obra completa, no promesas de contratación. Los años-persona de obra y los puestos permanentes son unidades distintas y no se suman.</p>' +
          kpi([
            ['7.485', 'años-persona directos de obra'],
            ['1.243', 'puestos permanentes directos'],
            ['2.859', 'permanentes con indirectos e inducidos'],
            ['832', 'puestos cubribles en Corozal (67%)'],
            ['1.449', 'personas a capacitar']
          ]) +
          `<div class="g g2"><div><h2 style="margin-bottom:16px">Puestos permanentes de Benehor: 364</h2>${barras([...D.fte].sort((a, b) => b[1] - a[1]))}<p class="m" style="margin-top:8px">Los 77 puestos domésticos los contratan los hogares, no Benehor. Otros 879 dependen de franquiciatarios.</p></div><div><h2 style="margin-bottom:16px">Cuánto puede cubrir la zona</h2>${tabla(
            ['Categoría', { n: 'Puestos' }, { n: 'Captura local' }, { n: 'De Sarteneja' }],
            D.local.map(l => [l[0], nf(l[1], 1), pct(l[2]), nf(l[3], 1)])
          )}<p class="no" style="margin-top:16px">El límite es la mano de obra disponible, no la demanda: el desempleo en Corozal era 0,9% en septiembre de 2025.</p></div></div>`
      ],
      [
        'c',
        'Capacitación',
        () =>
          `<h2 style="margin-bottom:8px">Programa de capacitación, US$ 1,8 M</h2>${tabla(
            ['Línea', 'Módulos'],
            D.capac.map(c => [`<b>${c.n}</b>`, c.m])
          )}`
      ],
      [
        'p',
        `Planillas (${ST.empleos.length})`,
        () =>
          ST.empleos.length
            ? planillas(
                [...ST.empleos].sort((a, b) => b.per.localeCompare(a.per)),
                puede('empleo')
              )
            : vac('Sin planillas', 'Las envían los contratistas cada mes.')
      ]
    ])
});
