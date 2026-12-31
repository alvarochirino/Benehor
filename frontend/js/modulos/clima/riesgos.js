/* Riesgos. */
mod('riesgos', {
  g: 'Clima e impacto',
  n: 'Riesgos',
  i: 'riesgo',
  r: ['operativo', 'tecnico', 'inversor', 'fiduciario', 'fiscal', 'ambiental'],
  w: ['operativo'],
  html: () => {
    const R = D.riesgos
      .map(r => {
        const x = uno('riesgos', r[0]) || {};
        return { id: r[0], t: r[1], p: x.p || r[2], i: x.i || r[3], m: r[4], r: x.r, e: x.estado || 'Abierto' };
      })
      .sort((a, b) => b.p * b.i - a.p * a.i);
    return (
      cab('Riesgos', 'Probabilidad por impacto, de 1 a 5. La calificación inicial traduce la del informe Rev. 2 a esta escala.') +
      tabla(
        ['Riesgo', { n: 'P × I' }, 'Nivel', 'Mitigación', 'Responsable', ''],
        R.map(r => {
          const s = r.p * r.i;
          return [
            `<b>${r.id}</b> ${r.t}`,
            `${r.p} × ${r.i} = ${s}`,
            et(r.e === 'Cerrado' ? 'Cerrado' : s >= 20 ? 'Crítico' : s >= 12 ? 'Alto' : 'Medio', r.e === 'Cerrado' ? 'ok' : s >= 20 ? 'mal' : 'av'),
            r.m,
            esc(r.r || '—'),
            puede('riesgos') ? bt('riesgo', 'Calificar', { v: r.id, c: 's' }) : ''
          ];
        })
      )
    );
  }
});
A.riesgo = id => {
  const b = D.riesgos.find(r => r[0] === id),
    x = uno('riesgos', id) || {};
  forma(
    `Calificar ${id}`,
    [
      { k: 'p', t: 'Probabilidad (1–5)', tipo: 'number', min: 1, max: 5, req: 1, v: x.p || b[2] },
      { k: 'i', t: 'Impacto (1–5)', tipo: 'number', min: 1, max: 5, req: 1, v: x.i || b[3] },
      { k: 'r', t: 'Responsable', v: x.r },
      { k: 'estado', t: 'Estado', op: ['Abierto', 'En mitigación', 'Cerrado'], v: x.estado }
    ],
    d => guardar('riesgos', id, d, `${id} calificado ${d.p} × ${d.i}`),
    { nota: b[1] }
  );
};
