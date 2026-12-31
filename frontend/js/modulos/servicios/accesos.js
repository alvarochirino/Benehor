/* Portería y accesos. */
const hm = s => new Date(s).toLocaleString('es-BO', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit', hour12: false }),
  diaL = diaB;
const TAC = ['Visita', 'Propietario', 'Huésped', 'Contratista', 'Trabajador', 'Proveedor', 'Autoridad'];
mod('accesos', {
  g: 'Servicios urbanos',
  n: 'Portería y accesos',
  i: 'barrera',
  r: ['portero', 'operativo'],
  w: ['portero', 'operativo'],
  html: () => {
    const w = puede('accesos'),
      L = [...ST.accesos].sort((a, b) => b.ent.localeCompare(a.ent)),
      R = L.filter(a => a.tipo !== 'Novedad'),
      I = R.filter(a => !a.sal),
      H = R.filter(a => diaL(a.ent) === hoy()),
      V = ST.visitas
        .filter(v => v.estado === 'Agendada' && v.f >= hoy() && !ST.accesos.some(a => a.vis === v.id))
        .sort((a, b) => (a.f + a.h).localeCompare(b.f + b.h));
    return (
      cab(
        'Portería y accesos',
        'Quién entra, a dónde va y quién lo autorizó. Con huracán o incendio, «Dentro ahora» es la lista para evacuar.',
        w ? bt('novedad', 'Anotar novedad') + bt('ingreso', 'Registrar ingreso', { c: 'p' }) : ''
      ) +
      kpi([
        [I.length, 'personas dentro'],
        [H.length, 'ingresos hoy'],
        [V.filter(v => v.f === hoy()).length, 'visitas esperadas hoy'],
        [I.filter(a => Date.now() - new Date(a.ent) > 12 * 36e5 && !/Propietario|Huésped/.test(a.tipo)).length, 'llevan más de 12 horas']
      ]) +
      tabs('acc', [
        [
          'd',
          `Dentro ahora (${I.length})`,
          () =>
            I.length
              ? tabla(
                  ['Persona', 'Tipo', 'Destino', 'Autorizó', 'Entró', ''],
                  I.map(a => [
                    `<b>${esc(a.nombre)}</b>${a.placa ? `<span class="m">Placa ${esc(a.placa)}</span>` : ''}`,
                    esc(a.tipo),
                    esc(a.dest),
                    esc(a.aut),
                    hm(a.ent),
                    w ? bt('salidaac', 'Registrar salida', { v: a.id, c: 's' }) : ''
                  ])
                )
              : vac('Nadie dentro', 'Los ingresos sin salida aparecen aquí.')
        ],
        [
          'v',
          `Visitas esperadas (${V.length})`,
          () =>
            V.length
              ? tabla(
                  ['Cuándo', 'Visitante', 'Lote', ''],
                  V.map(v => [
                    `${fch(v.f)} ${esc(v.h)}`,
                    esc(v.nombre),
                    esc(v.lote || '—'),
                    w && v.f === hoy() ? bt('ingreso', 'Dar ingreso', { v: v.id, c: 's p' }) : ''
                  ])
                )
              : vac('Sin visitas esperadas', 'Las agenda el área comercial.')
        ],
        [
          'h',
          'Historial',
          () =>
            L.length
              ? tabla(
                  ['Entrada', 'Salida', 'Persona o novedad', 'Tipo', 'Destino'],
                  L.slice(0, 200).map(a => [
                    hm(a.ent),
                    a.tipo === 'Novedad' ? '' : a.sal ? hm(a.sal) : et('Dentro', 'av'),
                    esc(a.nombre),
                    esc(a.tipo),
                    esc(a.dest)
                  ])
                )
              : vac('Sin registros', 'Cada ingreso, salida y novedad queda guardado con su hora.')
        ]
      ])
    );
  }
});
A.ingreso = vid => {
  const v = vid && uno('visitas', vid);
  forma(
    'Registrar ingreso',
    [
      { k: 'tipo', t: 'Tipo', op: TAC },
      { k: 'nombre', t: 'Nombre', req: 1, v: v?.nombre },
      { k: 'placa', t: 'Placa del vehículo', h: 'Vacío si entra a pie' },
      { k: 'dest', t: 'A dónde va', req: 1, v: v?.lote ? 'Lote ' + v.lote : '' },
      { k: 'aut', t: 'Quién autoriza', req: 1, v: v ? 'Área comercial' : '' }
    ],
    d => {
      d.placa = d.placa.toUpperCase().replace(/\s/g, '');
      const D_ = ST.accesos.filter(a => !a.sal && a.tipo !== 'Novedad');
      if (d.placa && D_.some(a => a.placa === d.placa)) return 'Ese vehículo figura dentro. Registre primero su salida.';
      if (D_.some(a => a.nombre.toLowerCase() === d.nombre.toLowerCase())) return 'Esa persona figura dentro. Registre primero su salida.';
      return guardar(
        'accesos',
        uid('AC'),
        { ...d, ent: new Date().toISOString(), sal: null, ...(v ? { vis: v.id } : {}) },
        `Ingreso: ${d.tipo.toLowerCase()} a ${d.dest}`
      );
    },
    { btn: 'Dar ingreso' }
  );
};
A.salidaac = id => {
  const a = uno('accesos', id);
  guardar('accesos', id, { ...a, sal: new Date().toISOString() }, `Salida: ${a.tipo.toLowerCase()} de ${a.dest}`).then(
    k => k && aviso(`Salida registrada: ${a.nombre}`)
  );
};
A.novedad = () =>
  forma(
    'Anotar novedad',
    [
      { k: 'nombre', t: 'Qué pasó', tipo: 'area', req: 1 },
      { k: 'dest', t: 'Dónde' }
    ],
    d => {
      const t = new Date().toISOString();
      return guardar('accesos', uid('AC'), { ...d, tipo: 'Novedad', ent: t, sal: t }, 'Novedad de portería');
    }
  );
