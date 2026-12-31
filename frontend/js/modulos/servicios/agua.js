/* Agua y saneamiento. */
const aguad = () => {
  const h = (P.hog * P.agp * P.agl) / 1000,
    t = (P.agho * 350) / 1000,
    n = h + t;
  return { h, t, dem: n / 0.85, ar: n * 0.8 };
};
const calagu = () => {
  const a = aguad(),
    m = Math.ceil(a.dem / 300) || 1,
    q = Math.ceil(a.ar / 250) || 1;
  return `<div class="res">${nf(a.dem)} m³/día</div><p>de producción necesaria con 15% de pérdidas.</p>${barras(
    [
      ['Demanda', a.dem, a.dem > 300 ? 't' : ''],
      ['Módulo de desalinización 1B', 300]
    ],
    v => nf(v) + ' m³/d'
  )}${tabla(
    ['Resultado', { n: 'Valor' }],
    [
      ['Módulos de 300 m³/d', m],
      ['Almacenamiento de 2 días', nf(a.dem * 2) + ' m³'],
      ['Aguas residuales', nf(a.ar) + ' m³/d'],
      ['Módulos PTAR de 250 m³/d', q],
      ['Reúso para riego (meta 40%)', nf(a.ar * 0.4) + ' m³/d'],
      ['Energía de producción', nf((a.dem * P.kwa * 365) / 1000) + ' MWh/año']
    ]
  )}${m > 1 ? `<p class="no" style="margin-top:16px">Con esta ocupación, el módulo de Fase 1B no alcanza: se necesitan ${m}.</p>` : ''}`;
};
mod('agua', {
  g: 'Servicios urbanos',
  n: 'Agua y saneamiento',
  i: 'gota',
  r: ['operativo', 'tecnico', 'inversor', 'ambiental'],
  html: () => {
    const E = CAP.filter(c => c.g === 'D');
    return (
      cab(
        'Agua, desalinización y saneamiento',
        'El predio no tiene agua municipal ni alcantarillado. El acuífero es el mismo que da agua a Sarteneja, por eso el estudio hidrogeológico (E3) va antes que la planta.'
      ) +
      `<div class="g g2"><div class="c"><h2>Balance de agua</h2><div class="f">${inp('hog', 'Viviendas ocupadas')}${inp('agp', 'Personas por vivienda')}${inp('agl', 'Litros por persona y día', { h: 'Supuesto' })}${inp('agho', 'Plazas hoteleras ocupadas', { h: 'A 350 L por plaza y día (supuesto)' })}${inp('kwa', 'kWh por m³ producido', { h: 'Supuesto: pedir a proveedores' })}</div><p class="m" style="margin-top:16px">Pruebe 1.042 plazas hoteleras: es la capacidad normativa base de S1.</p></div><div class="c">${calc('agu', calagu)}</div></div><h2 style="margin-bottom:8px">Inversión</h2>${tabla(
        ['Partida', { n: 'Cantidad' }, { n: 'Bajo' }, { n: 'Base' }, { n: 'Alto' }],
        E.map(c => [c.n, `${nf(c.q)} ${c.u}`, mus(c.lo), mus(c.b), mus(c.hi)])
      )}`
    );
  }
});
