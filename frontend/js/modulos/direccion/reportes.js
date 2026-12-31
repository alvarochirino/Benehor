/* Reportes e informe para bancos. */
mod('reportes', {
  g: 'Dirección',
  n: 'Reportes',
  i: 'rep',
  r: ['operativo', 'inversor', 'fiduciario', 'tecnico'],
  html: () =>
    cab('Reportes', 'Documentos generados con los datos vigentes, listos para revisar y enviar.') +
    `<div class="g g3">${[
      [
        'brief',
        'Bank brief (English)',
        'Phase 1 summary for lenders: scope, sources and uses, conditions precedent and open items. HTML, printable.'
      ],
      ['csvcapex', 'Costos en CSV', `${CAP.length} partidas con cantidades, precios unitarios y bandas.`],
      ['csvlotes', 'Lotes en CSV', '208 lotes con superficie, coordenadas y estado.'],
      ['geojson', 'Lotes en GeoJSON', 'Para QGIS, ArcGIS o Google Earth (WGS84).'],
      ['csvverif', 'Verificaciones en CSV', '24 condiciones con estado y evidencia.'],
      ['csvmov', 'Ejecución de Fase 1A en CSV', 'Compromisos, gastos y pagos registrados.']
    ]
      .map(([a, t, d]) => `<div class="c"><h3>${t}</h3><p class="m" style="margin-bottom:16px">${d}</p>${bt(a, 'Descargar', { c: 'p' })}</div>`)
      .join('')}</div>`
});
A.brief = () => {
  const t = (h, r) =>
      `<table><tr>${h.map(x => `<th>${x}</th>`).join('')}</tr>${r.map(c => `<tr>${c.map(x => `<td>${esc(x)}</td>`).join('')}</tr>`).join('')}</table>`,
    m = n => 'US$ ' + n.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + ' m',
    [g, G] = puerta('G1');
  const EN = {
      V01: 'Instrument granting the 100% fiscal exemption for 25 years',
      V02: 'Independent valuation of Parcels 170 and 171',
      V03: 'Title search and encumbrance report',
      V04: 'Re-measured fill and excavation quantities',
      V05: 'Final LUA approval, Parcel 171',
      V06: 'Subdivision approval, Parcel 170',
      V07: 'Current environmental clearance (DOE)',
      V08: 'Three quotations for each package P1–P8',
      V09: 'Current sales-price evidence, northern Belize',
      V10: 'BEL grid capacity study and connection quotation',
      V11: 'Well yield and water quality',
      V12: 'Monthly financial model with DSCR',
      V13: 'Pre-sales of at least 50% of the financed lot',
      V14: 'Executed trust deed and open accounts',
      V15: 'CAR/EAR policy including wind and surge'
    },
    ST_ = { Pendiente: 'Open', 'En gestión': 'In progress', Obtenido: 'Received, not verified', Verificado: 'Verified', Rechazado: 'Rejected' };
  bajar(
    'Benehor Phase 1 bank brief.html',
    `<!doctype html><html lang="en"><meta charset="utf-8"><title>Benehor Phase 1 bank brief</title><style>body{font:11pt/1.5 Arial,sans-serif;max-width:760px;margin:40px auto;padding:0 20px;color:#0b2427}h1{font-size:24pt;line-height:1.1;margin:0 0 6px}h2{font-size:14pt;margin:26px 0 8px}table{border-collapse:collapse;width:100%}td,th{border-bottom:1px solid #cfdfdd;padding:6px 8px 6px 0;text-align:left;vertical-align:top}.n{background:#fbe9e2;padding:10px 14px}</style><h1>Benehor – Paraíso Escondido: Phase 1 brief</h1><p>Sarteneja, Corozal District, Belize. ${D.meta.ac} acres (79.025 ha), Parcels 170 and 171. Registered proprietor: ${D.meta.titular}. Prepared ${hoy()}.</p><p class="n">Planning document. Costs are AACE Class 5 estimates (−30% to +50%), not quotations. ${G - g} of ${G} conditions precedent to Phase 1B are still open. Not an offer of securities or a commitment to lend.</p><h2>Scope</h2><p>Phase 1A (9–12 months) converts assumptions into verified data. Phase 1B (24–30 months) delivers 24 canal-front villas, 20 standard residences and modular utilities. Runway works follow a separate track pending a written position from the Department of Civil Aviation and the Belize Airports Authority.</p><h2>Uses</h2>${t(
      ['Phase', 'Amount'],
      [
        ['Phase 1A, bankability', m(4.151)],
        ['Phase 1B, hard cost', m(32.4)],
        ['Phase 1B, soft cost, contingency and working capital', m(9.22)],
        ['Total Phase 1', m(45.77)]
      ]
    )}<h2>Permanent sources</h2>${t(
      ['Source', 'Amount'],
      [
        ['Infrastructure facility (DFI, PPP or concession)', m(25.44)],
        ['Vertical construction loan (65% LTC)', m(11.06)],
        ['Equity round', m(5.92)],
        ['Buyer deposits', m(2.26)],
        ['First equity close', m(1.08)]
      ]
    )}<p>A bridge loan of up to US$ 3.07 m, capped at 45% of an independent valuation, funds Phase 1A and is repaid at Phase 1B closing.</p><h2>Repayment capacity</h2><p>Sales of the 44 homes (US$ 22.64 m at 2021 list prices) cover the vertical loan. They do not repay the infrastructure facility, which needs about US$ 5.2 m a year of cash flow from later tranches at a 1.30× DSCR.</p><h2>Conditions precedent (Gate G1)</h2>${t(
      ['Condition', 'Status'],
      D.verif.filter(v => v.g === 'G1').map(v => [EN[v.id], ST_[vst(v)]])
    )}</html>`
  );
};
