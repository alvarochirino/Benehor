/* Clima, carbono y evidencias. */
const CC = [
  ['K1', 'Línea base documentada y vigente'],
  ['K2', 'Adicionalidad demostrada'],
  ['K3', 'Metodología aplicable del estándar elegido'],
  ['K4', 'Permanencia (manglar) y reserva de riesgo'],
  ['K5', 'Fugas evaluadas'],
  ['K6', 'Elegibilidad del mecanismo y posición de Belice'],
  ['K7', 'Verificación por tercero']
];
const calcar = () => {
  const g = (P.kwp * P.ykw) / 1000,
    r = g * P.fe;
  return `<div class="res">${nf(r)} tCO₂e</div><p>al año evitables con ${nf(P.kwp)} kWp. Es un cálculo de gestión, no un crédito.</p><p class="m">${nf(g)} MWh × ${nf(P.fe, 2)} tCO₂e/MWh.</p>`;
};
mod('carbono', {
  g: 'Clima e impacto',
  n: 'Clima, carbono y evidencias',
  i: 'hoja',
  r: ['operativo', 'inversor', 'tecnico', 'fiscal', 'ambiental'],
  w: ['operativo', 'ambiental'],
  html: () => {
    const n = CC.filter(([k]) => uno('verif', k)?.estado === 'Verificado').length,
      w = puede('carbono');
    return (
      cab(
        'Clima, carbono y evidencias',
        'Medición, reporte y verificación. Una reducción calculada no genera créditos: hay que cumplir las siete condiciones.',
        w ? bt('evid', 'Cargar evidencia', { c: 'p' }) : ''
      ) +
      `<div class="g g2"><div class="c"><h2>Reducción por energía solar</h2><div class="f">${inp('kwp', 'Potencia solar (kWp)')}${inp('ykw', 'Rendimiento (kWh/kWp al año)')}${inp('fe', 'Factor de red (tCO₂e/MWh)', { s: 0.01, h: 'Valor de trabajo sin fuente: reemplazar por el factor oficial de Belice' })}</div>${calc('car', calcar)}</div><div><h2 style="margin-bottom:8px">Condiciones para acreditar: ${n} de ${CC.length}</h2>${CC.map(([k, t]) => `<label class="ck"><input type="checkbox" data-a="cc" data-v="${k}" ${uno('verif', k)?.estado === 'Verificado' ? 'checked' : ''} ${w ? '' : 'disabled'}><span>${t}</span></label>`).join('')}<p class="m" style="margin-top:8px">Mitigación de manglar y costa: ${mus(CAP.find(c => c.id === 'I01').b)} en el presupuesto.</p></div></div><h2 style="margin-bottom:8px">Evidencias (${ST.evidencias.length})</h2>${
        ST.evidencias.length
          ? tabla(
              ['Evidencia', 'Indicador', 'Huella SHA-256', 'Estado', ''],
              ST.evidencias.map(e => [
                `${e.url ? `<a href="${esc(e.url)}" target="_blank" rel="noopener">${esc(e.t)}</a>` : esc(e.t)}<span class="m">${fch(e.f)} · ${esc(e.arch)}</span>`,
                esc(e.ind),
                `<code>${esc(e.sha.slice(0, 16))}…</code>`,
                et(e.estado, e.estado === 'Verificada' ? 'ok' : e.estado === 'Observada' ? 'mal' : 'av'),
                w ? bt('evest', 'Revisar', { v: e.id, c: 's' }) : ''
              ])
            )
          : vac('Sin evidencias', 'Cada archivo se identifica con su huella SHA-256: si alguien lo cambia, se nota.')
      }`
    );
  }
});
A.cc = (k, b) => {
  const on = b.checked;
  guardar('verif', k, { estado: on ? 'Verificado' : 'Pendiente' }, `Condición de carbono ${k}: ${on ? 'cumplida' : 'pendiente'}`);
};
A.evid = () =>
  forma(
    'Cargar evidencia',
    [
      { k: 't', t: 'Título', req: 1, w: 1 },
      { k: 'ind', t: 'Indicador', op: ['Energía', 'Agua', 'Manglar y costa', 'Residuos', 'Empleo local', 'Calidad de canal', 'Obra'] },
      { k: 'f', t: 'Fecha', tipo: 'date', req: 1, v: hoy() },
      { k: 'a', t: 'Archivo (imagen o PDF, hasta 20 MB)', tipo: 'file', req: 1, acc: 'image/*,application/pdf', w: 1 }
    ],
    async d => {
      if (!d.a) return 'Elija un archivo.';
      if (d.a.size > 20 << 20) return 'El archivo supera 20 MB.';
      const h = await sha(d.a);
      if (ST.evidencias.some(e => e.sha === h)) return 'Ese mismo archivo ya está cargado.';
      let url = '';
      if (!DEMO) {
        const as = await window.claude.use('assets').catch(() => null);
        if (as)
          try {
            url = (await as.upload(d.a)).url || '';
          } catch (e) {
            return 'No se pudo subir el archivo: ' + (e.message || e.code);
          }
      }
      return guardar(
        'evidencias',
        uid('E'),
        { t: d.t, ind: d.ind, f: d.f, arch: d.a.name, sha: h, url, estado: 'Cargada', por: yo() },
        `Evidencia: ${d.t}`
      );
    }
  );
A.evest = id => {
  const e = uno('evidencias', id);
  if (e.por === yo() && rol !== 'admin') return aviso('Quien carga una evidencia no puede verificarla: debe revisarla otra persona.');
  forma(
    'Revisar evidencia',
    [
      { k: 'estado', t: 'Estado', op: ['Cargada', 'Verificada', 'Observada'], v: e.estado },
      { k: 'nota', t: 'Nota', tipo: 'area', v: e.nota }
    ],
    d =>
      d.estado === 'Observada' && !d.nota
        ? 'Escriba qué hay que corregir.'
        : guardar('evidencias', id, { ...e, ...d }, `Evidencia ${id}: ${d.estado}`)
  );
};
