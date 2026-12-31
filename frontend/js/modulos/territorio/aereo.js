/* Aeródromo y marina. */
mod('aereo', {
  g: 'Territorio',
  n: 'Aeródromo y marina',
  i: 'avion',
  r: ['operativo', 'tecnico', 'inversor'],
  html: () => {
    const G = CAP.filter(c => c.g === 'G'),
      M = CAP.filter(c => c.g === 'B' && /[Mm]uelle|[Mm]arina|canal/i.test(c.n));
    const v = ['V16', 'V17'].map(i => D.verif.find(x => x.id === i));
    return (
      cab(
        'Aeródromo y marina',
        `${D.aer.ele}. La pista avanza por una vía propia (Fase 1C): no entra en el crédito de Fase 1 hasta tener la posición escrita de la autoridad.`
      ) +
      kpi([
        [
          mus(
            sum(G, c => c.b),
            1
          ),
          'programa del aeródromo'
        ],
        ['US$ 12,35 M', 'esencial en cualquier escenario'],
        ['29', 'lotes de hangar servidos'],
        ['81', 'puestos permanentes estimados'],
        ['60', 'amarres de marina, primera etapa']
      ]) +
      `<div class="g g21"><div><h2 style="margin-bottom:16px">Longitud de pista</h2>${barras(
        [
          ['Según el promotor', 2000, 't'],
          ['Registro público (765 m)', 2510, 't'],
          ['Meta del proyecto', 5000]
        ],
        x => nf(x) + ' ft'
      )}<p class="no" style="margin-top:16px">Hay 510 ft de diferencia entre las dos fuentes. Un levantamiento debe resolverlo antes de pedir precios de extensión y refuerzo.</p>${v.map(x => `<div class="al">${ico('riesgo')}<div><b>${x.t}</b><span class="m">${x.f}. ${x.r}.</span></div><a class="b s" href="#decisiones">Ver</a></div>`).join('')}</div><figure class="foto"><img src="img/terminal.jpg" alt="Render de la terminal aérea de Sarteneja con plataforma, torre y hangares" loading="lazy"><figcaption>Render conceptual de la terminal. El programa Rev. 2 no incluye torre de control ni vuelos comerciales regulares.</figcaption></figure></div><div class="g g2"><div><h2 style="margin-bottom:8px">Costos del aeródromo</h2>${tabla(['Componente', { n: 'Bajo' }, { n: 'Base' }, { n: 'Alto' }], [...G.map(c => [c.n, mus(c.lo), mus(c.b), mus(c.hi)]), { at: 'class="tot"', c: ['Total', ...['lo', 'b', 'hi'].map(k => mus(sum(G, c => c[k])))] }])}</div><div><h2 style="margin-bottom:8px">Canales, muelles y marina</h2>${tabla(
        ['Componente', { n: 'Cantidad' }, { n: 'Base' }],
        M.map(c => [c.n, `${nf(c.q)} ${c.u}`, mus(c.b)])
      )}<p class="m" style="margin-top:16px">La calidad del agua en canales cerrados es la falla más común en este tipo de proyecto: exige el modelo hidrodinámico (TDR E4) antes del diseño final.</p></div></div>`
    );
  }
});
