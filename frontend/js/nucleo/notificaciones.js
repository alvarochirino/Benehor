/* Campana de notificaciones: solo con servidor. La app recibe las mismas por push. */
let BANDEJA = { mensajes: [], sinLeer: 0 };
const pintaCampana = () => {
  const b = $('#campana'),
    n = BANDEJA.sinLeer;
  b.hidden = false;
  b.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 17V11a6 6 0 0112 0v6l2 2H4zM10 21h4"/></svg>${n ? `<b>${n > 9 ? '9+' : n}</b>` : ''}`;
  b.setAttribute('aria-label', n ? `Notificaciones: ${n} sin leer` : 'Notificaciones');
};
async function cargaBandeja() {
  try {
    BANDEJA = await PLAT.pide('GET', '/notificaciones');
    pintaCampana();
  } catch (_) {}
}
function iniciarBandeja() {
  PLAT.alAvisar = m => {
    aviso(`${m.titulo}: ${m.cuerpo}`);
    cargaBandeja();
  };
  cargaBandeja();
}
A.bandeja = async () => {
  const L = BANDEJA.mensajes;
  dlg(
    `<h2>Notificaciones</h2>${
      L.length
        ? L.slice(0, 40)
            .map(
              m =>
                `<div class="al${m.leida ? '' : ' av'}">${ico('chat')}<div><b>${esc(m.titulo)}</b><span class="m">${new Date(m.creada).toLocaleString('es-BO', { dateStyle: 'short', timeStyle: 'short' })}</span>${esc(m.cuerpo)}</div>${m.modulo && MOD[m.modulo] && ve(m.modulo) ? `<a class="b s" href="#${m.modulo}" data-a="cerrar">Abrir</a>` : ''}</div>`
            )
            .join('')
        : vac('Sin notificaciones', 'Aquí llegan los cambios que le tocan a su perfil.')
    }<div class="pie">${bt('cerrar', 'Cerrar')}</div>`
  );
  if (BANDEJA.sinLeer) {
    await PLAT.pide('POST', '/notificaciones/leidas', {}).catch(() => {});
    cargaBandeja();
  }
};
