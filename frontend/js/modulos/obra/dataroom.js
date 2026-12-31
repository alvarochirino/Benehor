/* Data room: índice de la carpeta de Drive. */
let DRQ = '';
mod('dataroom', {
  g: 'Obra',
  n: 'Data room',
  i: 'carp',
  r: ['operativo', 'tecnico', 'inversor', 'fiduciario', 'fiscal', 'ambiental'],
  tras: M => {
    const q = $('#drq', M);
    q.oninput = () => {
      DRQ = q.value;
      $('#drl').innerHTML = drl();
    };
  },
  html: () =>
    cab(
      'Data room',
      `${DR.length} elementos indexados de la carpeta compartida. Los permisos de cada archivo los controla Google Drive.`,
      `<a class="b p" target="_blank" rel="noopener" href="${D.meta.drive}">Abrir la carpeta en Drive</a>`
    ) +
    `<p class="no">Tres carpetas de 2026 siguen vacías: ${D.vacias.join(', ')}. La carpeta interna de socios existe en Drive, pero no se indexa aquí.</p><div class="f" style="max-width:520px;margin-bottom:16px"><label>Buscar documento<input id="drq" type="search" value="${esc(DRQ)}" placeholder="Tasación, LUA, desalinización…"></label></div><div id="drl">${drl()}</div>`
});
const drl = () => {
  const t = DRQ.toLowerCase(),
    G = {};
  DR.filter(x => !t || (x.t + x.p).toLowerCase().includes(t)).forEach(x => (G[x.r + '|' + (x.p.split(' / ')[0] || '')] ||= []).push(x));
  const N = ['Data room privado', 'Archivo técnico y comercial 2019–2024', 'Informes 2026'];
  return (
    Object.entries(G)
      .sort()
      .map(([k, L]) => {
        const [r, p] = k.split('|');
        return `<details${t || r !== '1' ? ' open' : ''} style="margin-bottom:16px"><summary style="cursor:pointer;font-weight:700;padding:8px 0">${esc(p || N[r])} <small>${L.length}${p ? ' · ' + N[r] : ''}</small></summary>${tabla(
          ['Documento', 'Ubicación', 'Tipo', { n: 'Tamaño' }],
          L.map(x => [
            `<a href="${drv(x.id, x.k)}" target="_blank" rel="noopener">${esc(x.t)}</a>`,
            esc(x.p.split(' / ').slice(1).join(' / ')) || '—',
            x.k,
            x.kb ? (x.kb > 1024 ? nf(x.kb / 1024, 1) + ' MB' : nf(x.kb) + ' KB') : ''
          ])
        )}</details>`;
      })
      .join('') || vac('Sin resultados', 'Pruebe con otra palabra.')
  );
};
