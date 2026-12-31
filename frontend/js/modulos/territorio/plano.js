/* Plano maestro: 208 lotes georreferenciados, ficha, reserva y venta. */
const VB0 = [118, 66, 1470, 1262];
let VB = [...VB0],
  CAPA = 'sector',
  OCU = new Set();
const COLF = { '1B': '#d64f24', 2: '#0b7f79', 3: '#6d8fd1', '': '#c3cecb' };
const colL = l => (CAPA === 'estado' ? EST[l.estado][1] : CAPA === 'fase' ? COLF[l.fase || ''] : SEC[l.s].color);
function mapa(o = {}) {
  const L = LOT.map(x => lote(x.n)),
    g = VB[2] < 900;
  return `<div class="mapa"><svg class="pl" viewBox="${VB.join(' ')}" role="group" aria-label="Plano maestro de Benehor con 208 lotes"><path d="${PLA.water}" fill="var(--agua)" fill-rule="evenodd" stroke="none"/><path d="${PLA.deep}" fill="var(--hondo)" fill-rule="evenodd" stroke="none"/><path d="${PLA.green}" fill="var(--verde)" fill-rule="evenodd" stroke="none"/><path d="${PLA.strip}" fill="var(--pista)" fill-rule="evenodd" stroke="none"/><path d="${PLA.perim}" stroke="var(--ink)" stroke-width="2.5" stroke-dasharray="10 6"/>${L.map(l => `<path class="lo${l.n === SELL ? ' sel' : ''}${OCU.has(CAPA === 'estado' ? l.estado : CAPA === 'fase' ? l.fase || '' : l.s) ? ' ap' : ''}" d="${l.d}" fill="${colL(l)}" data-a="lote" data-v="${l.n}" tabindex="${o.tab ? 0 : -1}" role="button" aria-label="Lote ${l.n}"><title>Lote ${l.n} · ${SEC[l.s].n} · ${nf(l.ac, 2)} ac</title></path>`).join('')}${L.filter(
    l => g || l.ac > 1
  )
    .map(l => `<text x="${l.c[0]}" y="${l.c[1] + 3}"${l.ac > 2 ? ' style="font-size:18px"' : ''}>${l.n}</text>`)
    .join(
      ''
    )}<text class="geo" x="215" y="190">Bahía de Chetumal</text><text class="geo" x="860" y="1285" transform="rotate(12 860 1285)" style="fill:var(--ink);font-size:16px">Aeródromo de Sarteneja</text></svg><div class="zoom"><button type="button" data-a="zoom" data-v="0.7" aria-label="Acercar">+</button><button type="button" data-a="zoom" data-v="1.43" aria-label="Alejar">−</button><button type="button" data-a="zoom" data-v="0" aria-label="Ver todo">⤢</button></div></div>`;
}
const leyenda = () => {
  const I =
    CAPA === 'estado'
      ? Object.entries(EST).map(([k, v]) => [k, v[0], v[1], LOT.filter(l => lote(l.n).estado === k).length])
      : CAPA === 'fase'
        ? [
            ['1B', 'Fase 1B'],
            ['2', 'Tramo 2'],
            ['3', 'Tramo 3'],
            ['', 'Sin asignar']
          ].map(([k, n]) => [k, n, COLF[k], LOT.filter(l => (lote(l.n).fase || '') === k).length])
        : D.sectores.filter(s => s.id !== 'S8').map(s => [s.id, s.n, s.color, s.u]);
  return `<div class="ley">${I.map(([k, n, c, q]) => `<button type="button" data-a="oculta" data-v="${k}" aria-pressed="${!OCU.has(k)}"><span class="pt" style="background:${c}"></span>${n} ${q}</button>`).join('')}</div>`;
};
function gestos(M) {
  const s = $('svg.pl', M);
  if (!s) return;
  let p = null,
    mov = 0;
  const set = () => s.setAttribute('viewBox', VB.join(' '));
  s.onpointerdown = e => {
    if (e.pointerType === 'touch' && VB[2] > 1400) return;
    p = [e.clientX, e.clientY, ...VB];
    mov = 0;
  };
  s.onpointermove = e => {
    if (!p) return;
    const k = VB[2] / s.clientWidth,
      dx = e.clientX - p[0],
      dy = e.clientY - p[1];
    mov = Math.abs(dx) + Math.abs(dy);
    if (mov > 6) {
      s.classList.add('arr');
      if (!s.hasPointerCapture(e.pointerId)) s.setPointerCapture(e.pointerId);
      VB[0] = p[2] - dx * k;
      VB[1] = p[3] - dy * k;
      set();
    }
  };
  s.onpointerup = s.onpointercancel = () => {
    p = null;
    s.classList.remove('arr');
  };
  s.addEventListener(
    'click',
    e => {
      if (mov > 6) {
        e.stopPropagation();
        mov = 0;
      }
    },
    true
  );
  s.onwheel = e => {
    if (!e.ctrlKey && !e.metaKey) return;
    e.preventDefault();
    const r = s.getBoundingClientRect();
    acerca(e.deltaY > 0 ? 1.15 : 0.87, (e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height);
    set();
  };
}
function acerca(k, fx = 0.5, fy = 0.5) {
  const w = lim(VB[2] * k, 180, VB0[2] * 1.05),
    h = (w * VB0[3]) / VB0[2];
  VB = [VB[0] + (VB[2] - w) * fx, VB[1] + (VB[3] - h) * fy, w, h];
}
Object.assign(A, {
  zoom(v) {
    if (v === '0') VB = [...VB0];
    else acerca(+v);
    refrescar(1);
  },
  capa(v) {
    CAPA = v;
    OCU.clear();
    refrescar(1);
  },
  oculta(v) {
    OCU.has(v) ? OCU.delete(v) : OCU.add(v);
    refrescar(1);
  },
  lote(v) {
    SELL = +v;
    if (vista !== 'plano') {
      location.hash = '#plano';
      return;
    }
    refrescar(1);
    if (innerWidth < 1100) setTimeout(() => $('#ficha')?.scrollIntoView({ block: 'nearest', behavior: 'smooth' }), 90);
  },
  accion(v, b) {
    const l = lote(SELL),
      ac = v;
    if (ac === 'liberar')
      return conf(`¿Liberar el lote ${l.n}?`, 'Vuelve a estar disponible y se borra el comprador.', () =>
        guardar('lotes', l.n, { estado: 'disponible', fase: l.fase || '' }, `Lote ${l.n} liberado`)
      );
    if (ac === 'confirmar')
      return guardar('lotes', l.n, { ...sx(l), estado: 'vendido', fecha: hoy() }, `Venta confirmada del lote ${l.n}`).then(
        k => k && aviso('Venta confirmada')
      );
    if (ac === 'fase')
      return forma(
        `Asignar lote ${l.n} a un tramo`,
        [
          {
            k: 'fase',
            t: 'Tramo de ejecución',
            op: [
              ['', 'Sin asignar'],
              ['1B', 'Fase 1B'],
              ['2', 'Tramo 2'],
              ['3', 'Tramo 3']
            ],
            v: l.fase || ''
          }
        ],
        x => guardar('lotes', l.n, { ...sx(l), ...x }, `Lote ${l.n} asignado a ${x.fase || 'ningún tramo'}`)
      );
    if (ac === 'mora')
      return guardar(
        'lotes',
        l.n,
        { ...sx(l), estado: l.estado === 'mora' ? 'vendido' : 'mora' },
        `Lote ${l.n}: ${l.estado === 'mora' ? 'mora regularizada' : 'en mora'}`
      );
    const res = ac === 'reservar';
    forma(
      `${res ? 'Reservar' : 'Vender'} lote ${l.n}`,
      [
        { k: 'comprador', t: 'Comprador', req: 1, w: 1 },
        {
          k: 'producto',
          t: 'Producto',
          op: l.s === 'S3' ? ['Villa llave en mano', 'Solo lote'] : l.s === 'S4' ? ['Residencia estándar', 'Solo lote'] : ['Solo lote']
        },
        { k: 'precio', t: 'Precio pactado (US$)', tipo: 'number', min: 1, req: 1, v: refPrecio(l) || '' },
        {
          k: 'modo',
          t: 'Modalidad',
          op: [
            ['credito', 'Crédito directo'],
            ['contado', 'Contado']
          ]
        },
        { k: 'inicial', t: 'Inicial (%)', tipo: 'number', min: 0, max: 100, v: 20 },
        { k: 'tasa', t: 'Tasa anual (%)', tipo: 'number', min: 0, max: 40, v: 10 },
        { k: 'nc', t: 'Cuotas', tipo: 'number', min: 1, max: 360, v: 120 }
      ],
      x =>
        x.comprador.length < 3
          ? 'Escriba el nombre completo del comprador.'
          : guardar(
              'lotes',
              l.n,
              { ...sx(l), ...x, pag: 0, estado: res ? 'reservado' : 'vendido', fecha: hoy() },
              `Lote ${l.n} ${res ? 'reservado' : 'vendido'}`
            ),
      {
        nota: 'La planilla de agosto de 2021 marca cuatro lotes como vendidos con una numeración anterior. Confirme la equivalencia antes de vender (verificación V21).'
      }
    );
  }
});
function ficha() {
  const l = SELL && lote(SELL);
  if (!l)
    return `<div class="c" id="ficha"><h2>Uso del suelo</h2>${barras(
      D.sectores.map(s => [`${s.id} ${s.n}`, s.ac]),
      v => nf(v, 2) + ' ac'
    )}<p class="m" style="margin-top:16px">Suman ${nf(
      sum(D.sectores, s => s.ac),
      2
    )} acres; el resto hasta ${nf(D.meta.ac, 2)} son vías, canales, playas y reserva de pista. Toque un lote para ver su ficha.</p></div>`;
  const s = SEC[l.s],
    [E, N] = utm(l),
    [lo, la] = lonlat(E, N),
    w = puede('ventas') || puede('plano');
  return `<div class="c" id="ficha"><h2>Lote ${l.n} ${et(EST[l.estado][0], EST[l.estado][2])}</h2><p><span class="pt" style="background:${s.color}"></span>${s.id} · ${s.n}. ${s.uso}.</p>${tabla(['Dato', 'Valor'], [['Superficie', `${nf(l.ac, 2)} ac · ${nf(l.ac * 4046.856)} m² · ${nf(l.ac * FT2)} ft²`], ['Precio de lista 2021', s.pft ? `${usd(refPrecio(l))} <small>(${usd(s.pft, 2)}/ft², por re-basar)</small>` : 'A negociar con el operador'], l.precio && ['Precio pactado', usd(l.precio)], l.comprador && ['Comprador', esc(l.comprador)], l.producto && ['Producto', esc(l.producto)], ['Tramo', l.fase ? (l.fase === '1B' ? 'Fase 1B' : 'Tramo ' + l.fase) : 'Sin asignar'], ['Desarrolla', s.por], ['Centro UTM 16N', `${nf(E, 1)} E<br>${nf(N, 1)} N`], ['Coordenadas', `<a href="https://www.google.com/maps/search/?api=1&query=${la.toFixed(6)},${lo.toFixed(6)}" target="_blank" rel="noopener">${la.toFixed(5)}, ${lo.toFixed(5)}</a>`]].filter(Boolean))}${w ? `<div class="bts" style="display:flex;gap:8px;flex-wrap:wrap;margin-top:16px">${l.estado === 'disponible' ? bt('accion', 'Reservar', { v: 'reservar', c: 'p' }) + bt('accion', 'Vender', { v: 'vender' }) : ''}${l.estado === 'reservado' ? bt('accion', 'Confirmar venta', { v: 'confirmar', c: 'p' }) + bt('accion', 'Liberar', { v: 'liberar' }) : ''}${/vendido|mora/.test(l.estado) ? bt('accion', l.estado === 'mora' ? 'Regularizar' : 'Marcar en mora', { v: 'mora' }) : ''}${bt('accion', 'Asignar tramo', { v: 'fase' })}</div>` : ''}<p class="m" style="margin-top:16px">Lindero digitalizado del plano 3.1; la superficie se ajustó al total oficial del sector${l.s === 'S1' ? ' (en hotelería es la rotulada en el plano)' : ''}. No reemplaza el replanteo topográfico.</p></div>`;
}
mod('plano', {
  g: 'Territorio',
  n: 'Plano maestro',
  i: 'mapa',
  r: ['operativo', 'tecnico', 'inversor', 'fiduciario', 'fiscal', 'comercial', 'ambiental'],
  w: ['operativo', 'tecnico'],
  tras: gestos,
  html: () => {
    const f = LOT.map(l => lote(l.n)).filter(l => l.fase === '1B');
    return (
      cab(
        'Plano maestro',
        '208 lotes georreferenciados en UTM 16N a partir del plano de subdivisión y de los seis vértices del levantamiento.',
        bt('csvlotes', 'Descargar lotes CSV') + bt('geojson', 'Descargar GeoJSON')
      ) +
      `<div class="ley" role="group" aria-label="Colorear por">${[
        ['sector', 'Por uso'],
        ['estado', 'Por estado de venta'],
        ['fase', 'Por tramo']
      ]
        .map(([v, t]) => bt('capa', t, { v, c: 's' + (CAPA === v ? ' p' : '') }))
        .join(
          ''
        )}</div><div class="mando"><div>${mapa({ tab: 1 })}${leyenda()}${CAPA === 'fase' ? `<p class="no">Fase 1B necesita 24 lotes S3 y 20 lotes S4. Asignados: ${f.filter(l => l.s === 'S3').length} de S3 y ${f.filter(l => l.s === 'S4').length} de S4. Abra un lote y use «Asignar tramo».</p>` : ''}<p class="m">Arrastre para mover. Use los botones o Ctrl + rueda para acercar; los números aparecen al acercarse.</p></div>${ficha()}</div>`
    );
  }
});
const LCSV = () =>
  csv(
    ['Lote', 'Sector', 'Uso', 'Acres', 'm2', 'ft2', 'E UTM16N', 'N UTM16N', 'Precio lista 2021 US$', 'Estado', 'Tramo', 'Precio pactado US$'],
    LOT.map(x => lote(x.n)).map(l => [
      l.n,
      l.s,
      SEC[l.s].n,
      l.ac,
      Math.round(l.ac * 4046.856),
      Math.round(l.ac * FT2),
      ...utm(l).map(v => v.toFixed(1)),
      refPrecio(l) || '',
      EST[l.estado][0],
      l.fase || '',
      l.precio || ''
    ])
  );
A.csvlotes = () => bajar('Benehor lotes.csv', LCSV());
A.geojson = () =>
  bajar(
    'Benehor lotes.geojson',
    JSON.stringify({
      type: 'FeatureCollection',
      name: 'Benehor lotes',
      features: LOT.map(x => {
        const l = lote(x.n),
          r = l.d
            .slice(1, -1)
            .split('L')
            .map(p => {
              const [a, b] = p.split(' ').map(Number);
              return lonlat(380000 + a, 2030400 - b).map(v => +v.toFixed(7));
            });
        r.push(r[0]);
        return {
          type: 'Feature',
          properties: { lote: l.n, sector: l.s, uso: SEC[l.s].n, acres: l.ac, estado: l.estado, tramo: l.fase || null },
          geometry: { type: 'Polygon', coordinates: [r] }
        };
      })
    })
  );
