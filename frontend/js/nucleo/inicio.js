/* Arranque */
(async () => {
  await PLAT.listo;
  if (PLAT.modo === 'caido') return sinServidor();
  const hot = window.claude?.hot;
  let st0 = hot?.data,
    listo = false;
  const cargar = async () => {
    const j = f =>
      fetch('data/' + f + '.json', PLAT.cab ? { headers: PLAT.cab() } : {}).then(r => {
        if (!r.ok) throw new Error(f);
        return r.json();
      });
    [D, CAP, LOT, PLA, DR] = await Promise.all(['benehor', 'capex', 'lotes', 'plano', 'dataroom'].map(j));
    SEC = Object.fromEntries(D.sectores.map(s => [s.id, s]));
  };
  /* u: usuario que entró · nuevo: viene de la pantalla de acceso, no de una recarga */
  const entrar = async (u, nuevo) => {
    USR = u;
    rol = u.rol;
    $('#app').hidden = false;
    if (!listo)
      try {
        await cargar();
        listo = true;
      } catch (e) {
        $('#main').innerHTML =
          '<p class="vac"><b>No se pudieron cargar los datos</b>Recargue la página. Si continúa, falta el archivo ' + esc(e.message) + '.json.</p>';
        return;
      }
    const adm = rol === 'admin' && !conApi(),
      s = $('#rol');
    $('.rolsel').hidden = !adm;
    if (adm) {
      s.innerHTML = Object.entries(ROLES)
        .map(([k, r]) => `<option value="${k}">${r.n}</option>`)
        .join('');
      s.value = 'admin';
      s.onchange = () => {
        rol = s.value;
        ve(vista) ? ir() : (location.hash = '#' + ini());
      };
    }
    $('#sesion').innerHTML =
      `<button type="button" class="yo" data-a="cuenta" aria-label="Mi cuenta: ${esc(u.nombre)}"><i style="background:${esc(u.color || '#0B7F79')}">${esc(u.ini || u.nombre.slice(0, 2).toUpperCase())}</i><span><b>${esc(u.cargo || ROL().n)}</b><small>${esc(u.nombre)}</small></span></button><button type="button" class="b s" id="salir">Salir</button>`;
    $('#salir').onclick = () => {
      if (conApi()) return PLAT.salir();
      sesion('');
      USR = null;
      TAB = {};
      SELL = null;
      CHAT = [];
      cerrar();
      acceso(entrar);
    };
    // Los perfiles de prueba abren con datos de ejemplo; super usuario y administración, con los reales
    if (!conApi() && nuevo) DEMO = ['admin', 'operativo'].includes(rol) ? null : demoDe();
    // Con servidor de prueba los datos de ejemplo ya están en la base: el botón solo sirve con la base vacía
    $('#modo').hidden = conApi() && (PLAT.demo || !['admin', 'operativo'].includes(rol));
    if (st0) {
      if (!nuevo) {
        if (st0.demo) DEMO = demoDe();
        Object.assign(TAB, st0.tab);
        if (st0.sell) SELL = st0.sell;
        if (st0.chat) CHAT = st0.chat;
        if (st0.rol && adm) s.value = rol = st0.rol;
      }
      st0 = null;
    }
    barraModo();
    const k = location.hash.slice(1);
    if (nuevo || (k && !ve(k))) history.replaceState(null, '', '#' + (k && MOD[k] && ve(k) && !entrar.ya ? k : ini()));
    entrar.ya = 1;
    ir();
    if (!conectar.ya) {
      conectar.ya = 1;
      conectar();
      if (conApi()) iniciarBandeja();
    }
  };
  hot?.snapshot?.(() => ({ usr: USR?.email, rol, demo: !!DEMO, tab: TAB, sell: SELL, chat: pensando ? [] : CHAT }));
  const empieza = st => {
    if (st) st0 = st;
    const u = conApi() ? PLAT.usuario : PERFILES.find(p => p.email === (st0?.usr || sesion()));
    if (!u) return acceso(entrar);
    if (!conApi() && !st0) DEMO = null;
    entrar(u, !conApi() && !st0);
  };
  hot?.ready ? hot.ready(empieza) : empieza(hot?.data);
})();
