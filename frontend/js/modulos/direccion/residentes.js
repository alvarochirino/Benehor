/* App de residentes: pagos por validar, solicitudes de servicio y avisos.
 * Con servidor, validar y rechazar son operaciones del servidor (POST /api/pagos/…): acreditan el pago y el cargo a la vez. */
const SRV = [
  ['Limpieza de la vivienda', 40, 'día'],
  ['Mantenimiento preventivo', 75, 'día'],
  ['Limpieza de piscina', 30, 'día'],
  ['Jardinería', 35, 'día'],
  ['Muelle y embarcación', 60, 'día'],
  ['Traslado al aeródromo o a Corozal', 55, 'viaje'],
  ['Internet', 65, 'mes']
];
const api = () => PLAT.modo === 'api' && !DEMO;
mod('residentes', {
  g: 'Dirección',
  n: 'App de residentes',
  i: 'tel',
  r: ['operativo'],
  w: ['operativo'],
  html: () => {
    const w = puede('residentes'),
      adm = rol === 'admin',
      F = L => [...L].sort((a, b) => String(b.f).localeCompare(a.f)),
      p = F(ST.pagos),
      s = F(ST.solicitudes),
      a = F(ST.avisos);
    return (
      cab(
        'App de residentes',
        'Pagos declarados con comprobante, solicitudes de servicio y avisos. Quien valida es el administrador general; quien atiende, el operativo.',
        w ? bt('aviso', 'Nuevo aviso', { c: 'p' }) : ''
      ) +
      tabs('res', [
        [
          'p',
          `Pagos (${p.length})`,
          () =>
            p.length
              ? tabla(
                  ['Fecha', 'Lote', 'Concepto', { n: 'Monto' }, 'Medio y referencia', 'Estado', ''],
                  p.map(x => [
                    fch(x.f),
                    `${esc(x.lote)}<span class="m">${esc(x.quien)}</span>`,
                    esc(x.con),
                    usd(x.m, 2),
                    `${esc(x.medio)}<span class="m">${esc(x.ref)}</span>${x.comp && api() ? bt('vercomp', 'Ver comprobante', { v: x.id, c: 's' }) : ''}`,
                    et(x.estado, x.estado === 'Validado' ? 'ok' : x.estado === 'Rechazado' ? 'mal' : 'av'),
                    adm && x.estado === 'En revisión'
                      ? bt('valpago', 'Validar', { v: x.id, c: 's p' }) + ' ' + bt('rechpago', 'Rechazar', { v: x.id, c: 's' })
                      : esc(x.recibo || '')
                  ])
                )
              : vac('Sin pagos declarados', 'Aparecen aquí cuando un propietario declara uno.')
        ],
        [
          's',
          `Solicitudes (${s.length})`,
          () =>
            s.length
              ? tabla(
                  ['Inicio', 'Lote', 'Servicio', { n: 'Total' }, 'Estado', ''],
                  s.map(x => [
                    fch(x.f),
                    esc(x.lote),
                    `${esc(x.srv)} × ${x.cant}<span class="m">${esc(x.nota)}</span>`,
                    usd(x.m),
                    et(x.estado, x.estado === 'Completada' ? 'ok' : 'av'),
                    w && x.estado === 'Solicitada'
                      ? bt('solic', 'Programar', { v: x.id + '|Programada', c: 's' })
                      : w && x.estado === 'Programada'
                        ? bt('solic', 'Completar', { v: x.id + '|Completada', c: 's' })
                        : ''
                  ])
                )
              : vac('Sin solicitudes', 'Los propietarios las piden desde su vista o la app móvil.')
        ],
        [
          'a',
          `Avisos (${a.length})`,
          () =>
            a.length
              ? tabla(
                  ['Fecha', 'Tipo', 'Aviso'],
                  a.map(x => [fch(x.f), esc(x.tipo), `<b>${esc(x.t)}</b><span class="m">${esc(x.x)}</span>`])
                )
              : vac('Sin avisos', 'Úselos para cortes programados, clima o reuniones.')
        ]
      ])
    );
  }
});
A.aviso = () =>
  forma(
    'Nuevo aviso',
    [
      {
        k: 'tipo',
        t: 'Tipo',
        op: [
          ['general', 'General'],
          ['servicio', 'Servicio'],
          ['clima', 'Clima'],
          ['pagos', 'Pagos']
        ]
      },
      { k: 't', t: 'Título', req: 1, w: 1 },
      { k: 'x', t: 'Texto', tipo: 'area', req: 1 }
    ],
    async d => {
      if (d.t.length > 120) return 'El título admite hasta 120 caracteres.';
      return guardar('avisos', uid('A'), { ...d, f: hoy() }, `Aviso: ${d.t}`);
    }
  );
A.vercomp = async id => {
  const w = open('', '_blank');
  try {
    const r = await fetch(`/api/pagos/${id}/comprobante`, { headers: PLAT.cab() });
    if (!r.ok) throw new Error('No se pudo abrir el comprobante.');
    const u = URL.createObjectURL(await r.blob());
    w ? (w.location = u) : (location.href = u);
  } catch (e) {
    w?.close();
    aviso(e.message);
  }
};
A.valpago = id => {
  const p = uno('pagos', id),
    l = lote(p.lote);
  conf('¿Validar el pago?', `${esc(p.con)} · ${usd(p.m, 2)}. Confirme antes el ingreso en la cuenta C1.`, async () => {
    if (api()) {
      try {
        await PLAT.pide('POST', `/pagos/${id}/validar`);
        aviso('Pago validado');
      } catch (e) {
        aviso(e.message);
      }
      return;
    }
    if (p.cargo) {
      const c = uno('cargos', p.cargo);
      if (c) await guardar('cargos', c.id, { ...c, est: 'Pagado', medio: p.medio });
    } else if (l) {
      if ((l.pag || 0) + 1 !== p.k) return aviso(`La siguiente cuota impaga es la ${(l.pag || 0) + 1}.`);
      await guardar('lotes', l.n, { ...sx(l), pag: p.k, estado: 'vendido' });
    }
    await guardar('pagos', id, { ...p, estado: 'Validado', recibo: `BH-L${p.lote}-${id}` }, `Pago validado, lote ${p.lote}`);
  });
};
A.rechpago = id =>
  forma('Rechazar pago', [{ k: 'mot', t: 'Motivo', tipo: 'area', req: 1 }], async d => {
    if (d.mot.length < 5) return 'Explique el motivo en al menos 5 letras.';
    if (api()) {
      try {
        await PLAT.pide('POST', `/pagos/${id}/rechazar`, { motivo: d.mot });
        return;
      } catch (e) {
        return e.message;
      }
    }
    const p = uno('pagos', id),
      c = p.cargo && uno('cargos', p.cargo);
    if (c) await guardar('cargos', c.id, { ...c, est: 'Pendiente' });
    return guardar('pagos', id, { ...p, estado: 'Rechazado', mot: d.mot }, `Pago rechazado, lote ${p.lote}`);
  });
A.solic = v => {
  const [id, e] = v.split('|');
  guardar('solicitudes', id, { ...uno('solicitudes', id), estado: e }, `Solicitud ${id}: ${e}`);
};
