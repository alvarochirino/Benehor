/* Operación y mantenimiento. */
const calom = () => {
  const T = 794000,
    c = P.hog * P.cuo * 12,
    s = T - c;
  return `<div class="res">${usd(T / Math.max(P.hog, 1))}</div><p>costo conocido por vivienda al año, antes de energía, químicos y seguros.</p>${barras(
    [
      ['Costo conocido', T],
      ['Cuotas de condominio', c, 't']
    ],
    usd
  )}<p class="no" style="margin-top:16px">${s > 0 ? `El promotor debe subsidiar ${usd(s)} al año desde la cuenta C7.` : 'Las cuotas cubren el costo conocido. Falta cotizar energía, insumos y seguros.'}</p>`;
};
mod('operacion', {
  g: 'Servicios urbanos',
  n: 'Operación y mantenimiento',
  i: 'llave',
  r: ['operativo', 'inversor'],
  w: ['operativo'],
  html: () => {
    const w = puede('operacion');
    return (
      cab(
        'Operación y mantenimiento',
        'Benehor operará sus servicios a perpetuidad. Con pocas viviendas la cuota no alcanza y el subsidio debe estar presupuestado.',
        w ? bt('tarea', 'Nueva tarea', { c: 'p' }) : ''
      ) +
      tabs('om', [
        [
          's',
          'Servicios y metas',
          () =>
            tabla(
              ['Servicio', 'Capacidad de Fase 1', 'Meta'],
              D.om.map(o => [`<b>${o[0]}</b>`, o[1], o[2]])
            )
        ],
        [
          'c',
          'Cuota y subsidio',
          () =>
            `<div class="g g2"><div class="c"><h2>Supuestos</h2><div class="f">${inp('hog', 'Viviendas entregadas')}${inp('cuo', 'Cuota mensual (US$)', { h: 'A definir en el reglamento' })}</div><p class="m" style="margin-top:16px">Costo conocido: US$ 794.000 al año (44 puestos por US$ 502.000 y reserva de mantenimiento mayor por US$ 292.000).</p></div><div class="c">${calc('om', calom)}</div></div>`
        ],
        [
          't',
          `Plan de mantenimiento (${ST.tareas.length})`,
          () =>
            ST.tareas.length
              ? tabla(
                  ['Tarea', 'Servicio', 'Fecha', 'Responsable', 'Estado', ''],
                  [...ST.tareas]
                    .sort((a, b) => a.f.localeCompare(b.f))
                    .map(t => [
                      esc(t.t),
                      t.s,
                      fch(t.f),
                      esc(t.r),
                      et(
                        t.estado === 'Hecha' ? 'Hecha' : dias(t.f) > 0 ? 'Vencida' : 'Programada',
                        t.estado === 'Hecha' ? 'ok' : dias(t.f) > 0 ? 'mal' : ''
                      ),
                      w && t.estado !== 'Hecha' ? bt('hecha', 'Marcar hecha', { v: t.id, c: 's' }) : ''
                    ])
                )
              : vac(
                  'Sin tareas',
                  'Cargue primero las que vencen antes del 1 de junio, inicio de la temporada de huracanes.',
                  w ? bt('plantilla', 'Cargar plan base', { c: 'p' }) : ''
                )
        ]
      ])
    );
  }
});
A.tarea = () =>
  forma(
    'Nueva tarea',
    [
      { k: 't', t: 'Tarea', req: 1, w: 1 },
      { k: 's', t: 'Servicio', op: D.om.map(o => o[0]) },
      { k: 'f', t: 'Fecha', tipo: 'date', req: 1, v: hoy() },
      { k: 'r', t: 'Responsable', req: 1 }
    ],
    d => guardar('tareas', uid('T'), { ...d, estado: 'Programada' }, `Tarea: ${d.t}`)
  );
A.hecha = id => guardar('tareas', id, { ...uno('tareas', id), estado: 'Hecha', fh: hoy() }, `Tarea ${id} hecha`);
A.plantilla = async () => {
  const y = +hoy().slice(0, 4) + (hoy().slice(5) > '05-15' ? 1 : 0);
  for (const [t, s, m] of [
    ['Inspección de vías existentes y drenajes', 'Vías y drenaje', '02-15'],
    ['Limpieza de drenes y descargas', 'Vías y drenaje', '05-15'],
    ['Prueba de pozo existente y análisis de agua', 'Agua potable', '03-01'],
    ['Revisión de cerco, accesos y vigilancia', 'Seguridad', '01-20'],
    ['Limpieza de franjas y pista existente', 'Paisaje', '04-01'],
    ['Plan de continuidad ante huracanes', 'Seguridad', '05-01']
  ])
    await guardar('tareas', uid('T'), { t, s, f: `${y}-${m}`, r: 'Por asignar', estado: 'Programada' }, `Tarea: ${t}`);
  aviso('Plan base cargado: 6 tareas');
};
