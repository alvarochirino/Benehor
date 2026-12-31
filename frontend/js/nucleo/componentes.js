/* Componentes de dibujo: encabezado, cifras, tablas, barras, etiquetas, pestañas y líneas. */
const cab = (t, d, b = '') => `<div class="cab"><div><h1>${t}</h1>${d ? `<p>${d}</p>` : ''}</div>${b ? `<div class="bts">${b}</div>` : ''}</div>`;
const kpi = a => `<div class="k">${a.map(([v, l]) => `<div><b>${v}</b><span>${l}</span></div>`).join('')}</div>`;
const tabla = (h, f, o = {}) =>
  `<div class="scroll"><table class="${o.x ? '' : 'stack'}"><thead><tr>${h.map(x => (x.n ? `<th class="n">${x.n}</th>` : `<th>${x}</th>`)).join('')}</tr></thead><tbody>${f
    .map(r => {
      const at = Array.isArray(r) ? '' : r.at || '',
        c = r.c || r;
      return `<tr ${at}>${c.map((x, i) => `<td data-l="${esc((h[i]?.n || h[i] || '').replace(/<[^>]+>/g, ''))}"${h[i]?.n ? ' class="n"' : ''}>${x ?? ''}</td>`).join('')}</tr>`;
    })
    .join('')}</tbody></table></div>`;
const barras = (a, f = v => nf(v), mx) => {
  mx = mx || Math.max(...a.map(x => x[1]), 1);
  return `<div class="br">${a.map(([n, v, t]) => `<span>${n}</span><i title="${esc(f(v))}"><u class="${t || ''}" style="width:${lim((v / mx) * 100, 0.5, 100)}%"></u></i><b>${f(v)}</b>`).join('')}</div>`;
};
const et = (t, c = '') => `<span class="e ${c}">${esc(t)}</span>`;
const tabs = (k, a) => {
  const on = TAB[k] || a[0][0];
  return `<div class="tabs" role="tablist">${a.map(([v, l]) => `<button type="button" role="tab" data-a="tab" data-k="${k}" data-v="${v}" aria-selected="${v === on}">${l}</button>`).join('')}</div>${(a.find(x => x[0] === on) || a[0])[2]()}`;
};
const vac = (t, d, b = '') => `<div class="vac"><b>${t}</b>${d}${b ? `<br>${b}` : ''}</div>`;
const bt = (a, t, o = {}) =>
  `<button type="button" class="b ${o.c || ''}" data-a="${a}"${o.v != null ? ` data-v="${esc(o.v)}"` : ''}${o.off ? ' disabled' : ''}>${t}</button>`;
/* Líneas: series [{n,c,v:[]}], etiquetas x */
function lineas(S, X, o = {}) {
  const W = 760,
    H = o.h || 250,
    L = 52,
    R = 12,
    T = 14,
    B = 28,
    mx = o.mx || Math.max(...S.flatMap(s => s.v), 1) * 1.08,
    x = i => L + (i * (W - L - R)) / Math.max(X.length - 1, 1),
    y = v => T + (H - T - B) * (1 - v / mx),
    f = o.f || (v => nf(v));
  return `<div class="gr"><svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(o.t || '')}">${[0, 0.25, 0.5, 0.75, 1].map(q => `<path d="M${L} ${y(mx * q)}H${W - R}" stroke="var(--lin)"/><text x="${L - 8}" y="${y(mx * q) + 4}" text-anchor="end">${f(mx * q)}</text>`).join('')}${X.map((t, i) => (i % (o.cada || 1) ? '' : `<text x="${x(i)}" y="${H - 7}" text-anchor="middle">${t}</text>`)).join('')}${S.map(s => `<path d="M${s.v.map((v, i) => `${x(i)} ${y(v)}`).join('L')}${s.a ? `L${x(s.v.length - 1)} ${y(0)}L${x(0)} ${y(0)}Z` : ''}" ${s.a ? `fill="${s.c}" fill-opacity=".28" stroke="none"` : `stroke="${s.c}" stroke-width="3"`}/>${s.v.map((v, i) => `<circle cx="${x(i)}" cy="${y(v)}" r="7" fill="transparent" stroke="none"><title>${esc(s.n)} · ${X[i]}: ${f(v)}</title></circle>`).join('')}`).join('')}</svg><p class="m">${S.map(s => `<span class="pt" style="background:${s.c}"></span>${esc(s.n)}`).join(' &nbsp; ')}</p></div>`;
}
