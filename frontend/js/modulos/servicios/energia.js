/* Energía. */
const calsol = () => {
  const g = (P.kwp * P.ykw) / 1000,
    vi = (P.hog * P.kwm * 12) / 1000,
    ag = (aguad().dem * P.kwa * 365) / 1000,
    d = vi + ag,
    k = Array.from({ length: 24 }, (_, h) => Math.max(0, Math.sin(((h - 6) / 12) * Math.PI))),
    sk = sum(k),
    G = k.map(x => (((x / sk) * g) / 365) * 1000),
    c0 = [0.6, 0.55, 0.5, 0.5, 0.5, 0.6, 0.8, 1, 0.95, 0.9, 0.9, 1, 1.1, 1.1, 1.05, 1, 1.05, 1.2, 1.5, 1.7, 1.65, 1.4, 1.1, 0.8],
    sc = sum(c0),
    C = c0.map(x => (((x / sc) * d) / 365) * 1000);
  return `<div class="g g21"><div>${lineas(
    [
      { n: 'Solar', c: 'var(--teja)', a: 1, v: G },
      { n: 'Demanda', c: 'var(--mar)', v: C }
    ],
    k.map((_, h) => h + 'h'),
    { f: v => nf(v), t: 'Día típico en kW', cada: 3 }
  )}<p class="m">Día típico en kW. Forma de la curva: perfil residencial genérico, no medición.</p></div><div><div class="res">${pct(g / Math.max(d, 1))}</div><p>${g > d ? 'de la demanda anual: habría excedente. Sirve solo si las baterías o la red lo absorben, y BEL debe confirmar si lo compra.' : 'de la energía anual podría venir del sol, si las baterías y la red absorben el desfase de la tarde.'}</p>${tabla(
    ['Balance anual', { n: 'MWh' }],
    [
      ['Generación solar', nf(g)],
      ['Viviendas', nf(vi)],
      ['Desalinización y bombeo', nf(ag)],
      ['Faltante anual neto de BEL', nf(Math.max(0, d - g))]
    ]
  )}<p style="margin-top:8px">Ahorro bruto estimado: ${usd(Math.min(g, d) * 1000 * P.tar)} al año.</p></div></div>`;
};
mod('energia', {
  g: 'Servicios urbanos',
  n: 'Energía',
  i: 'sol',
  r: ['operativo', 'tecnico', 'inversor', 'ambiental'],
  html: () => {
    const E = CAP.filter(c => c.g === 'E');
    return (
      cab(
        'Energía',
        'Fase 1B instala 400 kWp de los 1.200 kWp previstos, con baterías y respaldo para agua y saneamiento. La conexión a BEL es la partida mayor.'
      ) +
      `<div class="c" style="margin-bottom:24px"><h2>Supuestos del balance</h2><div class="f">${inp('kwp', 'Potencia solar (kWp)', { h: '400 en 1B; 1.200 final' })}${inp('ykw', 'Rendimiento (kWh/kWp al año)', { h: 'Supuesto: validar con estudio solar' })}${inp('hog', 'Viviendas ocupadas')}${inp('kwm', 'Consumo por vivienda (kWh/mes)', { h: 'Supuesto' })}${inp('tar', 'Tarifa (US$/kWh)', { h: 'Heredada de Atlas: confirmar con BEL' })}</div></div>${calc('sol', calsol)}<h2 style="margin:24px 0 8px">Inversión en energía y telecomunicaciones</h2>${tabla(
        ['Partida', { n: 'Cantidad' }, { n: 'Base' }, { n: 'Alto' }],
        E.map(c => [c.n, `${nf(c.q)} ${c.u}`, mus(c.b), mus(c.hi)])
      )}`
    );
  }
});
