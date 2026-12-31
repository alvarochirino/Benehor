/* Pantalla de acceso. Con servidor valida la contraseña en la base; sin servidor es una prueba que solo cambia de perfil. */
const SES = 'atlas-benehor-usuario',
  conApi = () => PLAT.modo === 'api';
const sesion = v => {
  try {
    if (v === undefined) return sessionStorage.getItem(SES);
    v ? sessionStorage.setItem(SES, v) : sessionStorage.removeItem(SES);
  } catch (_) {}
  return null;
};
/* Motivo por el que se volvió al ingreso (sesión vencida); se muestra una vez */
const motivo = () => {
  try {
    const t = sessionStorage.getItem('atlas-benehor-motivo');
    sessionStorage.removeItem('atlas-benehor-motivo');
    return t || '';
  } catch (_) {
    return '';
  }
};
/* El servidor o la base no responden: se avisa y se reintenta solo */
function sinServidor() {
  const X = $('#acceso');
  document.title = 'Sin conexión · Atlas Benehor';
  $('#app').hidden = true;
  X.hidden = false;
  luz('bahia');
  X.innerHTML = `<div class="txt"><img src="img/logo-blanco.png" alt="Benehor, Hidden Paradise, Belize" width="240"></div><div class="ing" role="alert"><h2>No hay conexión con el servidor</h2><p>Revise su internet. Si acaba de publicarse una versión nueva, tarda menos de un minuto. La página reintenta sola.</p><button type="button" class="b p" id="reint">Reintentar ahora</button></div>`;
  $('#reint').onclick = () => location.reload();
  setInterval(() => fetch('/api/salud').then(r => r.ok && location.reload(), () => {}), 5000);
}
async function acceso(alEntrar) {
  let L = PERFILES;
  if (conApi())
    L = await PLAT.pide('GET', '/auth/perfiles')
      .then(r => r.perfiles || [])
      .catch(() => []);
  const X = $('#acceso'),
    T = L.length > 0;
  document.title = 'Ingresar · Atlas Benehor';
  $('#app').hidden = true;
  X.hidden = false;
  luz('bahia');
  X.innerHTML = `<button class="ic" type="button" data-a="tema"></button><div class="txt"><img src="img/logo-blanco.png" alt="Benehor, Hidden Paradise, Belize" width="240"><h1>Paraíso Escondido, en un solo lugar</h1><p>Plano, obra, ventas, finanzas e impacto del desarrollo de Sarteneja.</p><dl><div><dt>195 acres</dt><dd>frente a la bahía</dd></div><div><dt>208 lotes</dt><dd>en 7 sectores</dd></div><div><dt>364 puestos</dt><dd>permanentes previstos</dd></div></dl><small>Imagen: render conceptual</small></div>
  <form class="ing" novalidate><h2>Ingresar</h2>${T ? `<p>Elija un usuario de prueba: completa sus datos y muestra lo que ese perfil puede ver.</p><div class="per" role="group" aria-label="Usuarios de prueba">${L.map((u, i) => `<button type="button" data-u="${i}" aria-pressed="false"><i style="background:${esc(u.color)}">${esc(u.ini)}</i><span><b>${esc(u.cargo)}</b><small>${esc(u.desc || ROLES[u.rol]?.d || '')}</small></span></button>`).join('')}</div>` : '<p>Use el correo y la contraseña que le asignó la administración.</p>'}
  <div class="f"><label>Correo<input id="lm" type="email" autocomplete="username"></label><label>Contraseña<input id="lp" type="password" autocomplete="current-password"></label></div><p class="err" id="le" role="alert" hidden></p><button class="b p" id="lb">Ingresar</button><p class="m">${conApi() ? 'La sesión vence sola y la cuenta se bloquea tras varios intentos fallidos. Si olvidó su contraseña, pídala a la administración.' : 'Acceso de prueba: cambia lo que se muestra, pero no protege los datos. Quién puede abrir esta página se decide al compartirla.'}</p></form>`;
  const err = t => {
    const e = $('#le');
    e.textContent = t;
    e.hidden = !t;
  };
  err(motivo());
  TEMA.pinta();
  $$('.per button', X).forEach(
    b =>
      (b.onclick = () => {
        $$('.per button', X).forEach(x => x.setAttribute('aria-pressed', x === b));
        const u = L[b.dataset.u];
        luz(ESC_R[u.rol] || 'bahia');
        $('#lm').value = u.email;
        $('#lp').value = u.pass || '';
        err('');
        $('#lb').textContent = 'Ingresar como ' + u.cargo.toLowerCase();
        $('#lb').scrollIntoView({ block: 'nearest', behavior: 'smooth' });
      })
  );
  $('form', X).onsubmit = async e => {
    e.preventDefault();
    const m = $('#lm').value.trim().toLowerCase(),
      p = $('#lp').value;
    if (!m || !p) return err('Escriba su correo y su contraseña, o elija un usuario de prueba.');
    const b = $('#lb');
    b.disabled = true;
    try {
      if (conApi()) {
        await PLAT.ingresar(m, p);
        return location.reload();
      }
      const u = PERFILES.find(x => x.email === m && x.pass === p);
      if (!u) throw new Error('El correo o la contraseña no coinciden.');
      sesion(u.email);
      X.hidden = true;
      X.innerHTML = '';
      $('#app').hidden = false;
      alEntrar(u, 1);
    } catch (x) {
      err(x.message);
      b.disabled = false;
    }
  };
}
