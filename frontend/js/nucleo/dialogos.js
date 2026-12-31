/* Avisos, diálogos, formularios y descargas. */
function aviso(t) {
  const e = $('#toast');
  e.textContent = t;
  e.classList.add('v');
  clearTimeout(aviso.t);
  aviso.t = setTimeout(() => e.classList.remove('v'), 3400);
}
function dlg(h) {
  const d = $('#dlg');
  d.className = '';
  d.innerHTML = h;
  if (!d.open) d.showModal();
  return d;
}
const cerrar = () => $('#dlg').open && $('#dlg').close();
/* forma(título, campos, ok, {nota, btn}) — campo: {k,t,tipo,v,op,req,h,min,max,w,auto} · ok devuelve texto si hay error */
function forma(t, campos, ok, o = {}) {
  const d = dlg(
    `<h2>${t}</h2>${o.nota ? `<p class="no">${o.nota}</p>` : ''}<form class="f">${campos
      .map(c => {
        const id = 'd-' + c.k,
          r = c.req ? ' required' : '';
        const cl = c.w || c.tipo === 'area' ? ' class="w"' : '';
        if (c.tipo === 'ck')
          return `<label class="ck w"><input id="${id}" name="${c.k}" type="checkbox"${c.v ? ' checked' : ''}><span>${c.t}</span></label>`;
        const e = c.op
          ? `<select id="${id}" name="${c.k}"${r}>${c.op
              .map(x => {
                const [v, l] = Array.isArray(x) ? x : [x, x];
                return `<option value="${esc(v)}"${String(c.v ?? '') === String(v) ? ' selected' : ''}>${esc(l)}</option>`;
              })
              .join('')}</select>`
          : c.tipo === 'area'
            ? `<textarea id="${id}" name="${c.k}" rows="3"${r}>${esc(c.v)}</textarea>`
            : `<input id="${id}" name="${c.k}" type="${c.tipo || 'text'}"${c.auto ? ` autocomplete="${c.auto}"` : ''}${c.tipo === 'number' ? ' step="any" inputmode="decimal"' : ''}${c.min != null ? ` min="${c.min}"` : ''}${c.max != null ? ` max="${c.max}"` : ''}${c.acc ? ` accept="${c.acc}"` : ''}${c.tipo === 'file' ? '' : ` value="${esc(c.v)}"`}${r}>`;
        return `<label${cl}>${c.t}${e}${c.h ? `<small>${c.h}</small>` : ''}</label>`;
      })
      .join(
        ''
      )}<p class="err w" role="alert" hidden></p><div class="pie w"><button type="button" class="b" data-a="cerrar">Cancelar</button><button class="b p">${o.btn || 'Guardar'}</button></div></form>`
  );
  $('form', d).onsubmit = async e => {
    e.preventDefault();
    const F = new FormData(e.target),
      v = {};
    campos.forEach(
      c =>
        (v[c.k] =
          c.tipo === 'ck'
            ? F.has(c.k)
            : c.tipo === 'number'
              ? F.get(c.k) === ''
                ? null
                : +F.get(c.k)
              : c.tipo === 'file'
                ? $('#d-' + c.k).files[0]
                : String(F.get(c.k) ?? '').trim())
    );
    const b = $('.pie .p', d);
    b.disabled = true;
    const m = await ok(v);
    b.disabled = false;
    if (typeof m === 'string') {
      const p = $('.err', d);
      p.textContent = m;
      p.hidden = false;
    } else if (m !== false) cerrar();
  };
}
async function bajar(filename, data) {
  const dl = await window.claude.use('downloads').catch(() => null);
  if (!dl) return aviso('La descarga no está disponible en esta vista.');
  try {
    await dl.save({ filename, data });
  } catch (_) {
    aviso('Descarga cancelada.');
  }
}
const csv = (h, f) =>
  '\ufeff' +
  [h, ...f]
    .map(r =>
      r
        .map(x => {
          let s = String(x ?? '');
          if (/^[=+\-@]/.test(s) && isNaN(s)) s = "'" + s;
          return `"${s.replace(/"/g, '""')}"`;
        })
        .join(';')
    )
    .join('\n');
const sha = async b =>
  [...new Uint8Array(await crypto.subtle.digest('SHA-256', await b.arrayBuffer()))].map(x => x.toString(16).padStart(2, '0')).join('');
const conf = (t, d, f) => {
  dlg(`<h2>${t}</h2><p>${d}</p><div class="pie">${bt('cerrar', 'Cancelar')}<button type="button" class="b t" id="sic">Confirmar</button></div>`);
  $('#sic').onclick = async () => {
    cerrar();
    await f();
  };
};
