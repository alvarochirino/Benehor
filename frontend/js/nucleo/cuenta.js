/* Mi cuenta: datos del usuario y cambio de su propia contraseña. */
A.tema = () => TEMA.cambia();
A.cuenta = () => {
  const u = USR;
  dlg(
    `<h2>Mi cuenta</h2><div class="al"><span class="yo"><i style="background:${esc(u.color || '#0B7F79')}">${esc(u.ini || '')}</i></span><div><b>${esc(u.nombre)}</b><span class="m">${esc(u.cargo)}${u.lote ? `, lote ${esc(u.lote)}` : ''}</span><span class="m">${esc(u.email)}</span></div></div><div class="pie">${conApi() ? bt('miclave', 'Cambiar contraseña') : ''}${bt('cerrar', 'Cerrar', { c: 'p' })}</div>`
  );
};
A.miclave = () =>
  forma(
    'Cambiar contraseña',
    [
      { k: 'actual', t: 'Contraseña actual', tipo: 'password', req: 1, w: 1, auto: 'current-password' },
      { k: 'nueva', t: 'Nueva contraseña', tipo: 'password', req: 1, auto: 'new-password', h: '10 o más caracteres, letras y números' },
      { k: 'otra', t: 'Repita la nueva', tipo: 'password', req: 1, auto: 'new-password' }
    ],
    async d => {
      if (d.nueva !== d.otra) return 'La nueva contraseña no coincide con la repetida.';
      try {
        await PLAT.pide('POST', '/auth/cambiar-contrasena', { actual: d.actual, nueva: d.nueva });
        aviso('Contraseña actualizada. Se cerraron sus otras sesiones.');
      } catch (e) {
        return e.message;
      }
    }
  );
