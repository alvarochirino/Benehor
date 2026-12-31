/* Mi lote: plan de pagos, cargos, servicios y avisos del propietario. La app muestra lo mismo.
 * Con servidor, declarar un pago (con comprobante) y pedir un servicio van a /api/propietario. */
let MI = null;
const mio = () => {
  // El propietario ve también su lote reservado: ya puede tener cargos, servicios y avisos
  const V = LOT.map(l => lote(l.n)).filter(l => (rol === 'prop' ? /vendido|mora|reservado/ : /vendido|mora/).test(l.estado));
  return V.find(l => l.n === MI) || V[0];
};
mod('miunidad', {
  g: 'Mi propiedad',
  n: 'Mi lote',
  i: 'yo',
  r: ['prop'],
  w: ['prop'],
  html: () => {
    const l = mio();
    if (!l && cargando('lotes')) return cab('Mi lote', 'Cargando su cuenta…');
    if (!l && rol === 'prop' && conApi())
      return cab('Mi lote') + vac('Su lote no tiene una venta registrada', 'Consulte a la administración: cuando la registre, aquí verá su plan de pagos.');
    if (!l)
      return (
        cab('Mi lote', 'Vista del propietario: su plan de pagos, cargos, servicios y avisos.') +
        vac(
          'Aún no hay lotes vendidos',
          'Registre una venta en el plano, o active los datos de ejemplo para ver cómo funciona.',
          `<button type="button" class="b p" data-a="modo">Ver con datos de ejemplo</button>`
        )
      );
    const p = plan(l),
      V = LOT.map(x => lote(x.n)).filter(x => /vendido|mora/.test(x.estado)),
      C = ST.cargos.filter(c => +c.lote === l.n),
      rev = ST.pagos.some(x => +x.lote === l.n && x.k && x.estado === 'En revisión'),
      res = l.estado === 'reservado',
      con = res || l.modo === 'contado'; // sin cuotas por pagar
    return (
      cab(
        `Lote ${l.n}`,
        `${SEC[l.s].n} · ${nf(l.ac, 2)} acres · ${esc(l.producto || '')}`,
        V.length > 1 && rol === 'admin'
          ? `<label class="rolsel">Propietario de <select id="misel">${V.map(x => `<option value="${x.n}"${x.n === l.n ? ' selected' : ''}>Lote ${x.n}</option>`).join('')}</select></label>`
          : ''
      ) +
      `<div class="g g2"><div class="tel"><header><small style="color:#d2e7e4">Benehor Residentes</small><br><b>${res ? 'Lote reservado' : con ? 'Pagado al contado' : usd(p.sal, 2)}</b><br>${con ? usd(l.precio) : `saldo de capital · ${p.k} de ${p.n} cuotas`}</header><section>${con ? '' : `<div class="br" style="grid-template-columns:1fr auto;margin-bottom:16px"><i><u style="width:${(p.k / p.n) * 100}%"></u></i><b>${pct(p.k / p.n)}</b></div><div class="al"><span><b>Cuota ${p.k + 1}</b><span class="m">${usd(p.c, 2)}</span></span>${rev ? et('En revisión', 'av') : p.k >= p.n ? et('Pagado', 'ok') : bt('pagar', 'Declarar pago', { v: 'k', c: 's p' })}</div>`}${C.map(c => `<div class="al"><span><b>${esc(c.con)}</b><span class="m">${usd(c.m, 2)}</span></span>${c.est === 'Pendiente' ? bt('pagar', 'Declarar pago', { v: c.id, c: 's' }) : et(c.est, c.est === 'Pagado' ? 'ok' : 'av')}</div>`).join('')}<div style="margin-top:16px">${bt('pedir', 'Pedir un servicio', { c: 'p' })}</div></section></div><div><h2 style="margin-bottom:8px">Avisos</h2>${
        ST.avisos.length
          ? [...ST.avisos]
              .sort((a, b) => b.f.localeCompare(a.f))
              .slice(0, 5)
              .map(a => `<div class="al av">${ico('chat')}<div><b>${esc(a.t)}</b><span class="m">${fch(a.f)}</span>${esc(a.x)}</div></div>`)
              .join('')
          : '<p class="m">Sin avisos.</p>'
      }<h2 style="margin:24px 0 8px">Mis solicitudes</h2>${
        ST.solicitudes
          .filter(s => +s.lote === l.n)
          .map(
            s =>
              `<div class="al"><span><b>${esc(s.srv)}</b><span class="m">${fch(s.f)} · ${usd(s.m)}</span></span><span style="margin-left:auto;text-align:right">${et(s.estado, s.estado === 'Completada' ? 'ok' : 'av')}${api() && s.estado === 'Solicitada' ? ' ' + bt('cansol', 'Cancelar', { v: s.id, c: 's' }) : ''}</span></div>`
          )
          .join('') || '<p class="m">Sin solicitudes.</p>'
      }<h2 style="margin:24px 0 8px">Mis pagos</h2>${
        ST.pagos
          .filter(s => +s.lote === l.n)
          .map(
            s =>
              `<div class="al"><span><b>${esc(s.con)}</b><span class="m">${usd(s.m, 2)} · ${esc(s.recibo || s.mot || s.ref)}</span></span><span style="margin-left:auto">${et(s.estado, s.estado === 'Validado' ? 'ok' : s.estado === 'Rechazado' ? 'mal' : 'av')}</span></div>`
          )
          .join('') || '<p class="m">Sin pagos declarados.</p>'
      }</div></div>`
    );
  },
  tras: M => {
    const s = $('#misel', M);
    if (s)
      s.onchange = () => {
        MI = +s.value;
        s.blur();
        refrescar(1);
      };
  }
});
A.pagar = v => {
  const l = mio(),
    p = plan(l),
    c = v !== 'k' && uno('cargos', v),
    m = c ? c.m : p.c,
    con = c ? c.con : `Cuota ${p.k + 1} de ${p.n}`;
  forma(
    'Declarar pago',
    [
      { k: 'medio', t: 'Medio', op: MED },
      { k: 'ref', t: 'Referencia del banco', req: 1 },
      { k: 'f', t: 'Fecha del pago', tipo: 'date', req: 1, v: hoy() },
      ...(api()
        ? [{ k: 'a', t: 'Comprobante (imagen o PDF)', tipo: 'file', req: 1, acc: 'image/jpeg,image/png,image/webp,application/pdf', w: 1 }]
        : [])
    ],
    async d => {
      if (d.f > hoy()) return 'La fecha no puede ser futura.';
      if (api()) {
        if (!d.a) return 'Adjunte el comprobante.';
        const F = new FormData();
        if (c) F.append('cargo', c.id);
        F.append('medio', d.medio);
        F.append('ref', d.ref);
        F.append('f', d.f);
        F.append('comprobante', d.a, d.a.name);
        try {
          await PLAT.pide('POST', '/propietario/pagos?lote=' + l.n, F);
          return;
        } catch (e) {
          return e.message;
        }
      }
      if (c) await guardar('cargos', c.id, { ...c, est: 'En revisión' });
      return guardar(
        'pagos',
        uid('P'),
        { ...d, lote: l.n, quien: l.comprador, con, m: +m.toFixed(2), ...(c ? { cargo: c.id } : { k: p.k + 1 }), estado: 'En revisión' },
        `Pago declarado, lote ${l.n}: ${con}`
      );
    },
    { nota: `${esc(con)}: ${usd(m, 2)}. La plataforma no cobra: transfiera primero desde su banco y luego declare el pago aquí.`, btn: 'Enviar' }
  );
};
/* El servidor también borra el cargo del servicio; si ya se declaró su pago, no deja cancelar */
A.cansol = id => {
  const s = uno('solicitudes', id);
  conf('¿Cancelar la solicitud?', `${esc(s.srv)}, ${fch(s.f)}. También se quita su cargo de ${usd(s.m, 2)}.`, async () => {
    try {
      await PLAT.pide('POST', `/propietario/solicitudes/${encodeURIComponent(id)}/cancelar?lote=${s.lote}`, {});
      aviso('Solicitud cancelada');
    } catch (e) {
      aviso(e.message);
    }
  });
};
A.pedir = () => {
  const l = mio();
  forma(
    'Pedir un servicio',
    [
      { k: 'i', t: 'Servicio', op: SRV.map((s, i) => [i, `${s[0]} · ${usd(s[1])} por ${s[2]}`]), w: 1 },
      { k: 'cant', t: 'Cantidad', tipo: 'number', min: 1, max: 60, req: 1, v: 1 },
      { k: 'f', t: 'Desde', tipo: 'date', req: 1, v: hoy() },
      { k: 'nota', t: 'Nota para el equipo', w: 1 }
    ],
    async d => {
      if (d.f < hoy()) return 'Elija una fecha desde hoy.';
      const s = SRV[d.i],
        m = s[1] * d.cant;
      if (api())
        try {
          await PLAT.pide('POST', '/propietario/solicitudes?lote=' + l.n, { srv: s[0], cant: d.cant, f: d.f, nota: d.nota });
          return;
        } catch (e) {
          return e.message;
        }
      await guardar('cargos', uid('C'), { lote: l.n, con: s[0], m, f: hoy(), est: 'Pendiente' });
      return guardar(
        'solicitudes',
        uid('S'),
        { lote: l.n, srv: s[0], cant: d.cant, f: d.f, nota: d.nota, m, estado: 'Solicitada' },
        `Solicitud: ${s[0]}, lote ${l.n}`
      );
    },
    { nota: 'Precios de ejemplo heredados de Atlas, por confirmar por la administración.' }
  );
};
