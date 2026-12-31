/* Puertas, permisos y verificaciones. */
mod('decisiones', {
  g: 'Dirección',
  n: 'Puertas y permisos',
  i: 'puerta',
  r: ['operativo', 'tecnico', 'inversor', 'fiduciario', 'fiscal', 'ambiental'],
  w: ['operativo'],
  html: () =>
    cab(
      'Puertas, permisos y verificaciones',
      'Lo que falta comprobar antes de que un banco, un operador o una autoridad reciba cifras de Benehor. Cada cambio queda en la bitácora.',
      bt('csvverif', 'Descargar CSV')
    ) +
    tabs(
      'dec',
      ['G1', 'G1-A', 'G2', 'Datos'].map(g => [
        g,
        `${g === 'Datos' ? 'Datos por conciliar' : 'Puerta ' + g} (${puerta(g).join('/')})`,
        () =>
          tabla(
            ['Condición', 'Fuente esperada', 'Área', 'Estado', 'Responsable y fecha', ''],
            D.verif
              .filter(v => v.g === g)
              .map(v => {
                const x = uno('verif', v.id) || {};
                return [
                  `<b>${v.t}</b><span class="m">${v.r}</span>`,
                  v.f,
                  v.c,
                  et(vst(v), vcl(vst(v))),
                  `${esc(x.resp || '—')}<span class="m">${x.lim ? 'Límite ' + fch(x.lim) : ''}${x.url ? ` <a href="${esc(x.url)}" target="_blank" rel="noopener">evidencia</a>` : ''}</span>`,
                  puede('decisiones') ? bt('verif', 'Actualizar', { v: v.id, c: 's' }) : ''
                ];
              })
          )
      ])
    )
});
A.verif = id => {
  const v = D.verif.find(x => x.id === id),
    x = uno('verif', id) || {};
  forma(
    'Actualizar verificación',
    [
      { k: 'estado', t: 'Estado', op: VES, v: x.estado },
      { k: 'resp', t: 'Responsable', v: x.resp },
      { k: 'lim', t: 'Fecha límite', tipo: 'date', v: x.lim },
      { k: 'url', t: 'Enlace a la evidencia', tipo: 'url', v: x.url, h: 'Obligatorio para «Verificado»', w: 1 },
      { k: 'nota', t: 'Nota', tipo: 'area', v: x.nota }
    ],
    d =>
      d.estado === 'Verificado' && !/^https:\/\//.test(d.url)
        ? 'Para marcar «Verificado» adjunte un enlace https:// al documento que lo prueba.'
        : d.url && !/^https:\/\//.test(d.url)
          ? 'El enlace debe empezar con https://'
          : guardar('verif', id, { ...x, ...d }, `${id} pasó a «${d.estado}»`),
    { nota: esc(v.t) }
  );
};
A.csvverif = () =>
  bajar(
    'Benehor verificaciones.csv',
    csv(
      ['Id', 'Puerta', 'Condición', 'Fuente', 'Área', 'Estado', 'Responsable', 'Límite', 'Evidencia'],
      D.verif.map(v => {
        const x = uno('verif', v.id) || {};
        return [v.id, v.g, v.t, v.f, v.c, vst(v), x.resp, x.lim, x.url];
      })
    )
  );
