/* Navegación: pintar, menú, barra inferior, escena de fondo y eventos de la página. */
let sucio = false;
function pintar(arriba) {
  const m = MOD[vista],
    M = $('#main');
  if (!ve(vista)) {
    M.innerHTML = cab('Sin acceso', `El perfil «${ROL().n}» no ve este módulo.`, `<a class="b p" href="#${ini()}">Volver al inicio</a>`);
    capas(M);
    return;
  }
  M.className = arriba ? 'entra' : '';
  escena(vista);
  try {
    M.innerHTML = m.html();
    capas(M);
    m.tras?.(M);
  } catch (e) {
    console.error(e);
    M.innerHTML = cab('No se pudo mostrar el módulo', esc(e.message));
    capas(M);
  }
  if (arriba) {
    scrollTo(0, 0);
  }
  document.title = `${m.n} · Atlas Benehor`;
  menu();
}
function refrescar(ya) {
  const a = document.activeElement;
  if (!Object.keys(D).length) return;
  if (!ya && a && $('#main').contains(a) && /INPUT|SELECT|TEXTAREA/.test(a.tagName)) {
    sucio = true;
    return;
  }
  const y = scrollY;
  clearTimeout(refrescar.t);
  refrescar.t = setTimeout(
    () => {
      pintar();
      scrollTo(0, y);
    },
    ya ? 0 : 60
  );
}
document.addEventListener('focusout', () =>
  setTimeout(() => {
    if (sucio && !$('#main').contains(document.activeElement)) {
      sucio = false;
      refrescar();
    }
  }, 80)
);
/* Encabezado (título y cifras) sobre la imagen; todo lo demás en la hoja de vidrio */
function capas(M) {
  const c = M.querySelector(':scope > .cab');
  if (!c) return;
  const h = document.createElement('div'),
    o = document.createElement('div'),
    k = c.nextElementSibling;
  h.className = 'heroe';
  o.className = 'hoja';
  h.append(c);
  if (k?.classList.contains('k')) h.append(k);
  while (M.firstChild) o.append(M.firstChild);
  M.append(h);
  if (o.childElementCount) M.append(o);
}
/* Escena: la de cada perfil de campo, o la del grupo de módulos en los perfiles de gestión */
const ESC_R = {
  contratista: 'obra',
  portero: 'acceso',
  comercial: 'villas',
  prop: 'villas',
  filantropo: 'servicios',
  socio: 'bahia',
  ambiental: 'bosque',
  fiscal: 'obra',
  tecnico: 'plano',
  operativo: 'servicios'
};
const ESC_G = {
  Dirección: 'bahia',
  Territorio: 'plano',
  Comercial: 'villas',
  Obra: 'obra',
  Finanzas: 'bahia',
  'Servicios urbanos': 'servicios',
  'Clima e impacto': 'bosque',
  'Mi propiedad': 'villas'
};
const escena = k => luz(/contratista|portero|comercial|prop|filantropo|socio/.test(rol) ? ESC_R[rol] : ESC_G[MOD[k]?.g] || 'bahia');
function luz(n) {
  const L = $('#luz'),
    v = L.querySelector('.v');
  const h = +new Date().toLocaleString('en-GB', { timeZone: 'America/Belize', hour: '2-digit', hour12: false }) % 24;
  document.documentElement.dataset.luz = h < 5 || h >= 19 ? 'noche' : h < 8 ? 'alba' : h < 16 ? 'dia' : 'ocaso';
  if (luz.n === n) return;
  luz.n = n;
  const i = new Image();
  i.alt = '';
  i.onload = () => {
    if (luz.n !== n) return;
    L.append(i);
    i.offsetWidth;
    i.className = 'v';
    if (v) setTimeout(() => L.querySelectorAll('img').forEach(x => x !== i && luz.n === n && x.remove()), 1000);
  };
  i.src = `img/escena/${n}.webp`;
}
/* Barra inferior en el teléfono: cuatro accesos del perfil y el menú completo */
const CORTO = {
  inicio: 'Mando',
  plano: 'Plano',
  ventas: 'Ventas',
  avance: 'Obra',
  fiscal: 'Fiscal',
  empleo: 'Empleo',
  mrv: 'MRV',
  costos: 'Costos',
  fideicomiso: 'Fondos',
  alquiler: 'Renta',
  carbono: 'Clima',
  riesgos: 'Riesgos',
  galeria: 'Imágenes',
  socios: 'Socios',
  tdr: 'TDR',
  dataroom: 'Archivos',
  miunidad: 'Mi lote',
  micontrato: 'Contrato',
  accesos: 'Portería'
};
function dock(n) {
  const T = Object.keys(MOD).filter(k => ve(k)),
    L = [...new Set([ini(), ...Object.keys(CORTO)])].filter(k => ve(k)).slice(0, 4),
    si = T.length > 2;
  $('#app').classList.toggle('condock', si);
  $('#dock').innerHTML = si
    ? L.map(
        k =>
          `<a href="#${k}"${k === vista ? ' aria-current="page"' : ''}>${ico(MOD[k].i)}<span>${CORTO[k] || MOD[k].n}</span>${n[k] ? `<b>${n[k]}</b>` : ''}</a>`
      ).join('') +
      (T.length > L.length
        ? `<button type="button" data-a="menu"${L.includes(vista) ? '' : ' aria-current="true"'}><svg viewBox="0 0 24 24"><path d="M4 7h16M4 12h16M4 17h16"/></svg><span>Más</span></button>`
        : '')
    : '';
}
function menu() {
  dock(pend());
  const n = pend();
  $('#nav').innerHTML = GR.map(g => {
    const L = Object.entries(MOD).filter(([k, m]) => m.g === g && ve(k) && (g !== 'Mi propiedad' || rol !== 'admin' || 1));
    return L.length
      ? `<h4>${g}</h4>${L.map(([k, m]) => `<a href="#${k}"${k === vista ? ' aria-current="page"' : ''}>${ico(m.i)}<span>${m.n}</span>${n[k] ? `<b>${n[k]}</b>` : ''}</a>`).join('')}`
      : '';
  }).join('');
}
const pend = () => ({
  residentes: ST.pagos.filter(p => p.estado === 'En revisión').length + ST.solicitudes.filter(s => s.estado === 'Solicitada').length,
  fideicomiso: ST.desemb.filter(d => d.estado === 'Solicitado').length,
  fiscal: ST.avance.filter(porCert).length + ST.empleos.filter(e => e.estado === 'Por validar').length,
  micontrato: ST.inspec.filter(x => x.contratista === yo() && x.estado === 'Abierta').length,
  mrv: atrasados().length
});
function ir() {
  const k = location.hash.slice(1);
  vista = MOD[k] ? k : ini();
  $('#app').classList.remove('ab');
  $('#velo').hidden = true;
  $('#menu').setAttribute('aria-expanded', 'false');
  pintar(1);
}
addEventListener('hashchange', ir);
document.addEventListener('click', e => {
  const b = e.target.closest('[data-a]');
  if (!b || b.disabled) return;
  const f = A[b.dataset.a];
  if (f) {
    if (b.tagName !== 'A') e.preventDefault();
    f(b.dataset.v, b, e);
  }
});
document.addEventListener('keydown', e => {
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
    e.preventDefault();
    A.paleta();
  }
  if ((e.key === 'Enter' || e.key === ' ') && e.target.matches?.('tr[data-a],path[data-a]')) {
    e.preventDefault();
    e.target.dispatchEvent(new MouseEvent('click', { bubbles: true }));
  }
});
document.addEventListener('input', e => {
  const k = e.target.dataset?.p;
  if (!k) return;
  P[k] = e.target.type === 'number' ? +e.target.value || 0 : e.target.value;
  try {
    localStorage.setItem('atlas-benehor-p', JSON.stringify(P));
  } catch (_) {}
  $$('[data-calc]').forEach(x => (x.innerHTML = CALC[x.dataset.calc]()));
});
Object.assign(A, {
  cerrar,
  tab: (v, b) => {
    TAB[b.dataset.k] = v;
    refrescar(1);
  },
  menu() {
    const ab = $('#app').classList.toggle('ab');
    $('#velo').hidden = !ab;
    $('#menu').setAttribute('aria-expanded', ab);
  },
  paleta() {
    const d = dlg(
        '<div class="pal"><label for="pq" hidden>Buscar</label><input id="pq" type="search" placeholder="Módulo, lote 113, partida, documento…" autocomplete="off"><div id="pr"></div></div>'
      ),
      q = $('#pq');
    const f = () => {
      const t = q.value.toLowerCase().trim(),
        r = [];
      Object.entries(MOD).forEach(([k, m]) => ve(k) && m.n.toLowerCase().includes(t) && r.push([`#${k}`, m.n, m.g]));
      if (t) {
        const n = +t.replace(/\D/g, '');
        if (ve('plano') && n)
          LOT.filter(l => String(l.n).startsWith(n))
            .slice(0, 5)
            .forEach(l => r.unshift([`#plano`, 'Lote ' + l.n, SEC[l.s].n, l.n]));
        if (ve('costos'))
          CAP.filter(c => c.n.toLowerCase().includes(t))
            .slice(0, 6)
            .forEach(c => r.push(['#costos', c.n, mus(c.b)]));
        if (ve('dataroom'))
          DR.filter(x => x.t.toLowerCase().includes(t))
            .slice(0, 6)
            .forEach(x => r.push([drv(x.id, x.k), x.t, 'Data room']));
      }
      $('#pr').innerHTML =
        r
          .slice(0, 14)
          .map(
            x =>
              `<a href="${x[0]}"${x[0][0] === '#' ? '' : ' target="_blank" rel="noopener"'}${x[3] ? ` data-l="${x[3]}"` : ''}><span>${esc(x[1])}</span><small>${esc(x[2])}</small></a>`
          )
          .join('') || '<p class="vac">Sin coincidencias.</p>';
    };
    q.oninput = f;
    f();
    q.onkeydown = e => {
      if (e.key === 'Enter') $('#pr a')?.click();
    };
    $('#pr').onclick = e => {
      const a = e.target.closest('a');
      if (!a) return;
      cerrar();
      if (a.dataset.l) {
        SELL = +a.dataset.l;
        if (vista === 'plano') refrescar(1);
      }
    };
    q.focus();
  }
});
let SELL = null;
