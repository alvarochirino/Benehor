/* Usuarios, permisos y bitácora. */
mod('usuarios', {
  g: 'Dirección',
  n: 'Usuarios y bitácora',
  i: 'gente',
  w: ['admin'],
  html: () =>
    cab(
      'Usuarios, permisos y bitácora',
      PLAT.modo === 'api'
        ? 'Los permisos los aplica el servidor en cada petición.'
        : 'En esta versión el acceso es de prueba: cambia lo que se muestra, no es un candado. El acceso real se controla al compartir la página, y con usuarios y contraseñas en el servidor propio.',
      PLAT.modo === 'api' ? bt('nuevousu', 'Nuevo usuario', { c: 'p' }) : ''
    ) +
    tabs('usu', [
      ...(PLAT.modo === 'api'
        ? [['u', 'Usuarios', () => `<div id="lusu"><p class="m">Cargando…</p></div>`]]
        : [
            [
              'u',
              `Usuarios de prueba (${PERFILES.length})`,
              () =>
                tabla(
                  ['Usuario', 'Correo', 'Contraseña', 'Qué revisa', { n: 'Módulos' }],
                  PERFILES.map(p => [
                    `<b>${esc(p.cargo)}</b><span class="m">${esc(p.nombre)}</span>`,
                    `<code>${p.email}</code>`,
                    `<code>${p.pass}</code>`,
                    esc(p.desc),
                    Object.keys(MOD).filter(k => ve(k, p.rol)).length
                  ])
                )
            ]
          ]),
      [
        'm',
        'Matriz de módulos',
        () =>
          tabla(
            ['Módulo', ...Object.values(ROLES).map(r => r.n)],
            Object.entries(MOD).map(([k, m]) => [
              `<b>${m.n}</b><span class="m">${m.g}</span>`,
              ...Object.keys(ROLES).map(r => (ve(k, r) ? (r === 'admin' || m.w.includes(r) ? et('Edita', 'ok') : et('Lee')) : '—'))
            ]),
            { x: 1 }
          )
      ],
      [
        'b',
        `Bitácora (${ST.bitacora.length})`,
        () =>
          ST.bitacora.length
            ? tabla(
                ['Fecha', 'Cambio', 'Módulo', 'Perfil'],
                [...ST.bitacora]
                  .sort((a, b) => b.f.localeCompare(a.f))
                  .slice(0, 200)
                  .map(b => [
                    new Date(b.f).toLocaleString('es-BO', { dateStyle: 'short', timeStyle: 'short' }),
                    esc(b.t),
                    esc(MOD[b.m]?.n || b.m),
                    esc(b.por)
                  ])
              )
            : vac('Aún no hay cambios', 'Cada reserva, verificación, pago o desembolso quedará aquí.')
      ]
    ]),
  tras: async () => {
    const e = $('#lusu');
    if (!e) return;
    if (LUSU) pintaUsu(); // lo ya leído, mientras llega lo nuevo
    try {
      LUSU = (await PLAT.pide('GET', '/usuarios')).usuarios;
      pintaUsu();
    } catch (x) {
      if (!LUSU) e.textContent = x.message;
    }
  }
});
let LUSU = null;
const FUSU = { t: '', rol: '', est: '' };
const bloq = u => u.bloqueado_hasta && new Date(u.bloqueado_hasta) > new Date();
function pintaUsu() {
  const e = $('#lusu');
  if (!e) return;
  if (!$('.filtro', e)) {
    const op = (v, t, k) => `<option value="${v}"${FUSU[k] === v ? ' selected' : ''}>${t}</option>`;
    e.innerHTML = `<div class="filtro"><input type="search" data-f="t" aria-label="Buscar usuario" placeholder="Nombre, correo o lote" value="${esc(FUSU.t)}"><select data-f="rol" aria-label="Perfil">${op('', 'Todos los perfiles', 'rol')}${Object.entries(ROLES)
      .map(([k, r]) => op(k, r.n, 'rol'))
      .join('')}</select><select data-f="est" aria-label="Estado">${op('', 'Todos', 'est')}${op('a', 'Activos', 'est')}${op('i', 'Inactivos', 'est')}${op('b', 'Bloqueados', 'est')}</select></div><div id="tusu"></div>`;
    $$('[data-f]', e).forEach(
      x =>
        (x.oninput = () => {
          FUSU[x.dataset.f] = x.value;
          pintaUsu();
        })
    );
  }
  const t = FUSU.t.toLowerCase().trim(),
    L = LUSU.filter(
      u =>
        (!t || `${u.nombre} ${u.email} ${u.cargo} ${u.lote ? 'lote ' + u.lote : ''}`.toLowerCase().includes(t)) &&
        (!FUSU.rol || u.rol === FUSU.rol) &&
        (!FUSU.est || (FUSU.est === 'b' ? bloq(u) : u.activo === (FUSU.est === 'a')))
    );
  $('#tusu').innerHTML = L.length
    ? `<p class="m">${L.length} de ${LUSU.length} usuarios</p>` +
      tabla(
        ['Nombre', 'Correo', 'Perfil', 'Último ingreso', 'Estado', ''],
        L.map(u => [
          `<b>${esc(u.nombre)}</b><span class="m">${esc(u.cargo)}</span>`,
          esc(u.email),
          esc(ROLES[u.rol]?.n || u.rol) + (u.lote ? `<span class="m">Lote ${esc(u.lote)}</span>` : ''),
          u.ultimo_ingreso ? hm(u.ultimo_ingreso) : 'Nunca',
          bloq(u) ? et('Bloqueado', 'mal') : et(u.activo ? 'Activo' : 'Inactivo', u.activo ? 'ok' : ''),
          bt('editausu', 'Editar', { v: u.id, c: 's' }) +
            (u.email === USR.email ? '' : ' ' + bt('activa', u.activo ? 'Desactivar' : 'Activar', { v: u.id, c: 's' }))
        ])
      )
    : vac('Sin coincidencias', 'Ningún usuario cumple ese filtro.');
}
A.activa = id => {
  const u = LUSU.find(x => x.id === id);
  conf(
    u.activo ? '¿Desactivar la cuenta?' : '¿Activar la cuenta?',
    u.activo ? `${esc(u.nombre)} no podrá ingresar y se cierran sus sesiones. Sus registros se conservan.` : `${esc(u.nombre)} podrá volver a ingresar.`,
    async () => {
      try {
        await PLAT.pide('PATCH', '/usuarios/' + id, { activo: !u.activo });
        refrescar(1);
      } catch (e) {
        aviso(e.message);
      }
    }
  );
};
const CLAVE_H = '10 o más caracteres, letras y números';
const camposUsu = (u = {}) => [
  { k: 'nombre', t: 'Nombre', req: 1, v: u.nombre, h: 'Contratistas y socios: igual que en su paquete o adhesión' },
  { k: 'email', t: 'Correo', tipo: 'email', req: 1, v: u.email, auto: 'off' },
  { k: 'cargo', t: 'Cargo', req: 1, v: u.cargo },
  // Nadie cambia su propio perfil: el servidor tampoco lo permite
  ...(u.id && u.email === USR.email ? [] : [{ k: 'rol', t: 'Perfil', op: Object.entries(ROLES).map(([k, r]) => [k, r.n]), v: u.rol || 'operativo' }]),
  { k: 'lote', t: 'Lote', tipo: 'number', min: 1, max: 208, v: u.lote, h: 'Reservado o vendido' }
];
/* El lote solo se pide a los propietarios */
const conLote = () => {
  const r = $('#d-rol'),
    ver = () => ($('#d-lote').closest('label').hidden = r?.value !== 'prop');
  if (r) r.onchange = ver;
  ver();
};
A.nuevousu = () => {
  forma(
    'Nuevo usuario',
    [...camposUsu(), { k: 'password', t: 'Contraseña inicial', tipo: 'password', req: 1, h: CLAVE_H, auto: 'new-password' }],
    async d => {
      try {
        if (d.rol !== 'prop') delete d.lote;
        await PLAT.pide('POST', '/usuarios', d);
        aviso('Usuario creado');
        refrescar(1);
      } catch (e) {
        return e.message;
      }
    }
  );
  conLote();
};
A.editausu = id => {
  const u = LUSU.find(x => x.id === id),
    propio = u.email === USR.email;
  forma(
    'Editar usuario',
    [
      ...camposUsu(u),
      ...(propio
        ? []
        : [
            { k: 'password', t: 'Nueva contraseña', tipo: 'password', h: 'Vacía: no cambia. ' + CLAVE_H, auto: 'new-password' },
            ...(bloq(u) ? [{ k: 'desbloquear', t: 'Desbloquear la cuenta', tipo: 'ck', v: 1 }] : []),
            { k: 'cerrar', t: 'Cerrar sus sesiones abiertas en la web y la app', tipo: 'ck' }
          ])
    ],
    async d => {
      // Solo lo que cambió: cambiar correo, perfil o contraseña cierra las sesiones de esa persona
      const c = {};
      for (const k of ['nombre', 'cargo', 'rol']) if (k in d && d[k] !== u[k]) c[k] = d[k];
      if (d.email.toLowerCase() !== u.email) c.email = d.email;
      if ((d.rol || u.rol) === 'prop' && (d.lote !== u.lote || c.rol)) c.lote = d.lote;
      if (d.password) c.password = d.password;
      if (d.desbloquear) c.desbloquear = true;
      try {
        if (Object.keys(c).length) await PLAT.pide('PATCH', '/usuarios/' + id, c);
        if (d.cerrar) await PLAT.pide('POST', `/usuarios/${id}/cerrar-sesiones`, {});
        if (Object.keys(c).length || d.cerrar) aviso('Cambios guardados');
        refrescar(1);
      } catch (e) {
        return e.message;
      }
    }
  );
  conLote();
};
