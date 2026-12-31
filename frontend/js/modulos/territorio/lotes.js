/* Lotes: estado, precio de lista, coordenadas y plan de pagos. Lo usan el plano, ventas, conta y la vista del propietario. */
const EST = {
  disponible: ['Disponible', '#9ed0c9', 'ok'],
  reservado: ['Reservado', '#f2c14e', 'av'],
  vendido: ['Vendido', '#0b7f79', 'ok'],
  mora: ['En mora', '#d64f24', 'mal'],
  bloqueado: ['Bloqueado', '#8d9396', '']
};
const lote = n => {
  const l = LOT.find(x => x.n === +n),
    s = (l && uno('lotes', n)) || {};
  return l && { ...l, estado: 'disponible', ...s, n: l.n };
};
const refPrecio = l => (SEC[l.s].pft ? r50(l.ac * FT2 * SEC[l.s].pft) : null),
  precioL = l => l.precio || refPrecio(l);
const utm = l => [380000 + l.c[0], 2030400 - l.c[1]];
function lonlat(E, N) {
  /* UTM 16N → WGS84 (Snyder) */ const a = 6378137,
    f = 1 / 298.257223563,
    k0 = 0.9996,
    e2 = f * (2 - f),
    ep = e2 / (1 - e2),
    x = E - 5e5,
    M = N / k0,
    mu = M / (a * (1 - e2 / 4 - (3 * e2 ** 2) / 64)),
    e1 = (1 - Math.sqrt(1 - e2)) / (1 + Math.sqrt(1 - e2)),
    p =
      mu + (1.5 * e1 - (27 * e1 ** 3) / 32) * Math.sin(2 * mu) + ((21 * e1 ** 2) / 16) * Math.sin(4 * mu) + ((151 * e1 ** 3) / 96) * Math.sin(6 * mu),
    s = Math.sin(p),
    c = Math.cos(p),
    t = Math.tan(p),
    C = ep * c * c,
    T = t * t,
    n = a / Math.sqrt(1 - e2 * s * s),
    r = (a * (1 - e2)) / (1 - e2 * s * s) ** 1.5,
    d = x / (n * k0);
  return [
    (((-87 * Math.PI) / 180 + (d - ((1 + 2 * T + C) * d ** 3) / 6) / c) * 180) / Math.PI,
    ((p - ((n * t) / r) * ((d * d) / 2 - ((5 + 3 * T + 10 * C - 4 * C * C - 9 * ep) * d ** 4) / 24)) * 180) / Math.PI
  ];
}
const sx = l => {
  const { n, s, ac, c, d, id, ...r } = l;
  return r;
};
const plan = l => {
  const q = uno('lotes', l.n) || {},
    i0 = (q.inicial || 0) / 100,
    P0 = (q.precio || 0) * (1 - i0),
    i = (q.tasa || 0) / 1200,
    n = q.nc || 1,
    k = q.pag || 0,
    c = cuota(P0, i, n);
  return {
    ini: (q.precio || 0) * i0,
    P0,
    i,
    n,
    k,
    c,
    sal: q.modo === 'contado' ? 0 : Math.max(0, saldo(P0, i, n, k)),
    cob: q.modo === 'contado' ? q.precio : (q.precio || 0) * i0 + c * k
  };
};
