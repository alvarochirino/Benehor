/* Contabilidad de propietarios. */
const MED = ['Transferencia', 'Wire', 'Zelle', 'PayPal'];
mod('conta', {
  g: 'Finanzas',
  n: 'Contabilidad',
  i: 'libro',
  r: [],
  html: () => {
    const C = [...ST.cargos].sort((a, b) => (b.f || '').localeCompare(a.f || ''));
    return (
      cab(
        'Contabilidad de propietarios',
        'Cargos por cuota, condominio, consumos y reparaciones. Un cargo con pago declarado no se puede cobrar dos veces.',
        bt('cargo', 'Nuevo cargo', { c: 'p' })
      ) +
      kpi([
        [
          usd(
            sum(
              C.filter(c => c.est === 'Pendiente'),
              c => c.m
            )
          ),
          'por cobrar'
        ],
        [
          usd(
            sum(
              C.filter(c => c.est === 'Pagado'),
              c => c.m
            )
          ),
          'cobrado'
        ],
        [C.filter(c => c.est === 'En revisión').length, 'en revisión']
      ]) +
      (C.length
        ? tabla(
            ['Fecha', 'Lote', 'Concepto', { n: 'Monto' }, 'Estado', ''],
            C.map(c => [
              fch(c.f),
              c.lote,
              esc(c.con),
              usd(c.m, 2),
              et(c.est, c.est === 'Pagado' ? 'ok' : 'av'),
              c.est === 'Pendiente'
                ? bt('cobra', 'Cobrar', { v: c.id, c: 's' })
                : c.est === 'En revisión'
                  ? '<a href="#residentes">Validar</a>'
                  : esc(c.medio)
            ])
          )
        : vac('Sin cargos', 'Solo se crean cargos a lotes reservados o vendidos.'))
    );
  }
});
A.cargo = () =>
  forma(
    'Nuevo cargo',
    [
      { k: 'lote', t: 'Lote', tipo: 'number', min: 1, max: 208, req: 1 },
      { k: 'con', t: 'Concepto', req: 1 },
      { k: 'm', t: 'Monto (US$)', tipo: 'number', min: 0.01, max: 100000, req: 1 },
      { k: 'f', t: 'Fecha', tipo: 'date', req: 1, v: hoy() }
    ],
    d =>
      d.con.length < 3
        ? 'El concepto debe tener al menos 3 letras.'
        : lote(d.lote).estado === 'disponible'
          ? 'El lote está disponible: no tiene a quién cobrarle.'
          : guardar('cargos', uid('C'), { ...d, est: 'Pendiente' }, `Cargo de ${usd(d.m, 2)} al lote ${d.lote}`)
  );
A.cobra = id => {
  const c = uno('cargos', id);
  forma(
    'Registrar cobro',
    [
      { k: 'medio', t: 'Medio', op: MED },
      { k: 'ref', t: 'Referencia', req: 1 }
    ],
    async d => {
      const k = await guardar('cargos', id, { ...c, ...d, est: 'Pagado', fp: hoy() }, `Cobrado: ${c.con}, lote ${c.lote}`);
      return k;
    },
    { nota: `${esc(c.con)} · lote ${c.lote} · ${usd(c.m, 2)}` }
  );
};
