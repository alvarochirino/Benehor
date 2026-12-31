/* Centro de mando: puertas, alertas y atajos. */
const VES = ['Pendiente', 'En gestión', 'Obtenido', 'Verificado', 'Rechazado'],
  vst = v => uno('verif', v.id)?.estado || 'Pendiente',
  vcl = e => (e === 'Verificado' ? 'ok' : e === 'Rechazado' ? 'mal' : e === 'Pendiente' ? '' : 'av');
const puerta = g => {
  const L = D.verif.filter(v => v.g === g);
  return [L.filter(v => vst(v) === 'Verificado').length, L.length];
};
const cotOk = id => ST.cotiza.filter(q => q.paq === id).length;
function alertas() {
  const a = [],
    [g, G] = puerta('G1');
  if (g < G) a.push(['mal', `Puerta G1: ${G - g} de ${G} condiciones sin verificar. La Fase 1B no puede recibir fondos.`, 'decisiones']);
  if (vst(D.verif[0]) !== 'Verificado')
    a.push([
      'mal',
      'La exención fiscal del 100% por 25 años no está acreditada. Sin ella el costo tiende a la banda alta (US$ 280 M).',
      'decisiones'
    ]);
  if (vst(D.verif[1]) !== 'Verificado') a.push(['mal', 'No hay tasación independiente: el monto del crédito puente depende de ella.', 'fase1']);
  if (vst(D.verif[3]) !== 'Verificado')
    a.push(['mal', 'Relleno y excavación aparecen en m³ y en ft² con la misma cifra: la diferencia de costo es de unas 35 veces.', 'costos']);
  const q = D.paq.filter(p => cotOk(p.id) < 3).length;
  if (q) a.push(['av', `${q} de ${D.paq.length} paquetes de obra tienen menos de tres cotizaciones.`, 'tdr']);
  ST.desemb.filter(d => d.estado === 'Solicitado').length &&
    a.push(['av', `${ST.desemb.filter(d => d.estado === 'Solicitado').length} desembolsos esperan revisión del fiduciario.`, 'fideicomiso']);
  ST.pagos.filter(p => p.estado === 'En revisión').length &&
    a.push(['av', `${ST.pagos.filter(p => p.estado === 'En revisión').length} pagos de propietarios por validar.`, 'residentes']);
  ST.avance.forEach(v => {
    const m = evm(v);
    if (m && m.spi < 0.9) a.push(['mal', `${v.id}: SPI ${nf(m.spi, 2)}. Se exige plan de recuperación en 10 días.`, 'avance']);
    if (v.f && dias(v.f) > 30 && v.fis < 100) a.push(['av', `${v.id}: sin informe de avance hace ${dias(v.f)} días.`, 'avance']);
  });
  const mo = LOT.filter(l => lote(l.n).estado === 'mora').length;
  mo && a.push(['mal', `${mo} lotes en mora.`, 'ventas']);
  ST.tareas.filter(t => t.estado !== 'Hecha' && t.f && dias(t.f) > 0).length &&
    a.push(['av', `${ST.tareas.filter(t => t.estado !== 'Hecha' && t.f && dias(t.f) > 0).length} tareas de mantenimiento vencidas.`, 'operacion']);
  return a.filter(x => ve(x[2]));
}
const alhtml = (a, n = 9) =>
  a
    .slice(0, n)
    .map(([c, t, m]) => `<div class="al ${c}">${ico('riesgo')}<span>${t}</span><a class="b s" href="#${m}">Abrir</a></div>`)
    .join('');
mod('inicio', {
  g: 'Dirección',
  n: 'Centro de mando',
  i: 'mando',
  r: ['operativo', 'tecnico', 'inversor', 'fiduciario'],
  tras: gestos,
  html: () => {
    const L = LOT.map(l => lote(l.n)),
      v = L.filter(l => /vendido|mora/.test(l.estado)),
      [g, G] = puerta('G1'),
      T = sum(CAP, c => c.b);
    return `<div class="cab"><div><h1>${g < G ? `Benehor está a ${G - g} verificaciones de la Fase 1B` : 'La puerta G1 está cerrada: la Fase 1B puede empezar'}</h1><p>${nf(D.meta.ac, 2)} acres frente a la bahía de Chetumal, en preinversión. Fase 1A cuesta US$ 4,15 M y su único fin es cerrar esas condiciones.</p></div><div class="bts"><a class="b" href="#asistente">Preguntar al asistente</a><a class="b p" href="#reportes">Informe para bancos</a></div></div>${kpi(
      [
        [mus(T, 0), 'capital de Benehor, caso base'],
        ['US$ 45,8 M', 'Fase 1 completa (1A + 1B)'],
        ['0%' === pct(cotiz()) ? '0%' : pct(cotiz()), 'del costo de obra 1B con 3 cotizaciones'],
        [`${v.length} / 208`, 'lotes vendidos registrados'],
        ['1.243', 'puestos permanentes directos estimados a obra completa']
      ]
    )}<div class="mando"><div>${mapa()}<div class="ley">${D.sectores
      .filter(s => s.id !== 'S8')
      .map(s => `<span class="m" style="display:inline-block"><span class="pt" style="background:${s.color}"></span>${s.n}</span>`)
      .join(' ')}</div></div><div><ol class="pasos">${[
      ['G1', 'Bancabilidad, abre la Fase 1B'],
      ['G1-A', 'Posición aeronáutica, abre la Fase 1C'],
      ['G2', 'Núcleo entregado, abre los Tramos 2 y 3']
    ]
      .map(([k, t]) => {
        const [a, b] = puerta(k);
        return `<li${a < b ? ' class="cero"' : ''}><span><b>${k}</b> · ${t}</span><b>${a}/${b}</b></li>`;
      })
      .join(
        ''
      )}</ol><h2 style="margin:24px 0 8px">Requiere decisión</h2>${alhtml(alertas(), 6)}</div></div><div style="height:32px"></div><div class="g g3">${atajos()}</div>`;
  }
});
const cotiz = () =>
  sum(
    D.paq.filter(p => cotOk(p.id) >= 3),
    p => p.b
  ) / 32.4;
const atajos = () =>
  [
    ['costos', 'Costos partida por partida', `${CAP.length} partidas con banda baja, base y alta`],
    ['poa', 'Presupuesto de Fase 1A', `${usd(sum(D.f1a, x => x[2]))} en 13 partidas`],
    ['fideicomiso', 'Fideicomiso', '9 cuentas y cascada de 8 niveles'],
    ['avance', 'Avance de obra', `${D.paq.length} paquetes con SPI y CPI`],
    ['ventas', 'Ventas y lotes', 'Reservas, cotizador y agenda'],
    ['dataroom', 'Data room', `${DR.length} carpetas y documentos de Drive`]
  ]
    .filter(x => ve(x[0]))
    .map(
      ([k, t, d]) =>
        `<a href="#${k}" class="c" style="text-decoration:none;color:inherit;display:flex;gap:16px"><span style="width:26px;flex:none;color:var(--mar)">${ico(MOD[k].i)}</span><span><h3>${t}</h3><small>${d}</small></span></a>`
    )
    .join('');
