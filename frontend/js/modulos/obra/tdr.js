/* TDR, licitaciones y cotizaciones. */
const CRI = [
  ['exp', 'Experiencia comparable', 25],
  ['sol', 'Solidez financiera', 20],
  ['cap', 'Capacidad y plazo', 15],
  ['loc', 'Contenido local', 5],
  ['esg', 'Sostenibilidad y ESG', 5]
];
const puntaje = (q, L) => {
  const mn = Math.min(...L.map(x => x.monto));
  return sum(CRI, ([k, , w]) => ((q[k] || 0) / 100) * w) + (30 * mn) / q.monto;
};
mod('tdr', {
  g: 'Obra',
  n: 'TDR y cotizaciones',
  i: 'doc',
  r: ['operativo', 'tecnico', 'inversor', 'fiscal'],
  w: ['operativo', 'tecnico'],
  html: () =>
    cab('TDR, licitaciones y cotizaciones', 'Cada paquete se adjudica con tres ofertas comparables y un puntaje mínimo de 70/100.') +
    tabs('tdr', [
      [
        'q',
        'Cotizaciones por paquete',
        () =>
          D.paq
            .map(p => {
              const L = ST.cotiza.filter(q => q.paq === p.id);
              return `<section style="margin-bottom:24px"><div class="cab" style="margin-bottom:8px"><div><h2>${p.id} · ${p.n}</h2><p>${p.m}. Referencia ${mus(p.b * 1e6)}. ${p.nota || ''}</p></div>${et(`${L.length} de 3 ofertas`, L.length >= 3 ? 'ok' : 'av')} ${puede('tdr') ? bt('cotiza', 'Registrar oferta', { v: p.id, c: 's' }) : ''}</div>${
                L.length
                  ? tabla(
                      ['Oferente', { n: 'Monto' }, { n: 'vs. referencia' }, { n: 'Plazo' }, { n: 'Puntaje' }, 'Resultado', ''],
                      L.map(q => {
                        const s = puntaje(q, L);
                        return [
                          esc(q.of),
                          usd(q.monto),
                          (q.monto / p.b / 1e6 - 1 >= 0 ? '+' : '') + pct(q.monto / p.b / 1e6 - 1, 1),
                          nf(q.plazo) + ' meses',
                          nf(s, 1),
                          et(s >= 70 ? 'Elegible' : 'Bajo 70', s >= 70 ? 'ok' : 'mal'),
                          puede('tdr') ? bt('borracot', 'Quitar', { v: q.id, c: 's' }) : ''
                        ];
                      })
                    )
                  : ''
              }</section>`;
            })
            .join('') + `<p class="m">Puntaje de constructora: experiencia 25, solidez 20, precio 30, capacidad 15, contenido local 5, ESG 5.</p>`
      ],
      [
        'e',
        'TDR de estudios E1–E6',
        () =>
          tabla(
            ['TDR', 'Alcance mínimo', 'Qué habilita', 'Partida'],
            D.tdr.map(t => [
              `<b>${t[0]}</b> ${t[1]}`,
              t[2],
              t[3],
              D.f1a
                .filter(x => x[5].includes(t[0]))
                .map(x => x[0])
                .join(', ') || '—'
            ])
          )
      ],
      [
        'o',
        'Estructura del TDR de obra',
        () =>
          `<ol class="pasos">${['Antecedentes, objetivo y ubicación en el plano maestro', 'Alcance, exclusiones e interfaces con otros paquetes', 'Normas: Belize Building Act y códigos adoptados; BEL, DOE y autoridad de agua; viento y marea', 'Bill of quantities y especificaciones técnicas', 'Cronograma con hitos de pago y ruta crítica', 'Plan de inspección, ensayos y puntos de retención', 'Seguridad, salud, ambiente, comunidad y contratación local mínima', 'Reportes: avance físico, curva S, fotos georreferenciadas, insumos', 'Garantías, seguros, retenciones de 5–10% y penalidades', 'Recepción provisional y definitiva, manuales y planos as-built'].map(x => `<li><span>${x}</span><span></span></li>`).join('')}</ol>`
      ]
    ])
});
A.cotiza = id =>
  forma(
    `Oferta para ${id}`,
    [
      { k: 'of', t: 'Oferente', req: 1 },
      { k: 'monto', t: 'Monto (US$)', tipo: 'number', min: 1, req: 1 },
      { k: 'plazo', t: 'Plazo (meses)', tipo: 'number', min: 1, req: 1 },
      { k: 'f', t: 'Fecha', tipo: 'date', req: 1, v: hoy() },
      ...CRI.map(([k, t, w]) => ({ k, t: `${t} (0–100)`, tipo: 'number', min: 0, max: 100, v: 70, h: `Peso ${w}` }))
    ],
    d => guardar('cotiza', uid('Q'), { ...d, paq: id }, `Oferta de ${d.of} para ${id}: ${usd(d.monto)}`)
  );
A.borracot = id => conf('¿Quitar la oferta?', 'Quedará registrado en la bitácora.', () => borrar('cotiza', id, 'Oferta ' + id + ' retirada'));
