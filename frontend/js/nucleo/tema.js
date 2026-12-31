/* Tema claro u oscuro. Se carga en <head> para que la página no parpadee al abrir.
 * Sin elección guardada sigue al equipo; el botón fija el otro y, al volver al del equipo, lo sigue de nuevo. */
const TEMA = (() => {
  const K = 'atlas-benehor-tema',
    raiz = document.documentElement,
    equipo = matchMedia('(prefers-color-scheme: dark)');
  let fijo = null;
  try {
    fijo = localStorage.getItem(K);
  } catch (_) {}
  if (!['light', 'dark'].includes(fijo)) fijo = null;
  const sistema = () => (equipo.matches ? 'dark' : 'light'),
    actual = () => fijo || sistema();
  const pinta = () => {
    fijo ? (raiz.dataset.theme = fijo) : delete raiz.dataset.theme;
    const osc = actual() === 'dark';
    document.querySelectorAll('[data-a="tema"]').forEach(b => {
      const t = osc ? 'Cambiar a modo claro' : 'Cambiar a modo oscuro';
      b.setAttribute('aria-label', t);
      b.title = t;
      b.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${osc ? 'M12 8a4 4 0 100 8 4 4 0 000-8zM12 2v3M12 19v3M2 12h3M19 12h3M5 5l2 2M17 17l2 2M5 19l2-2M17 7l2-2' : 'M20 14.5A8.5 8.5 0 019.5 4a8.5 8.5 0 1010.5 10.5z'}"/></svg>`;
    });
  };
  equipo.addEventListener('change', pinta);
  // Otra pestaña abierta cambió el tema
  addEventListener('storage', e => {
    if (e.key !== K) return;
    fijo = ['light', 'dark'].includes(e.newValue) ? e.newValue : null;
    pinta();
  });
  pinta();
  document.addEventListener('DOMContentLoaded', pinta); // los botones aún no existen al cargar en <head>
  return {
    pinta,
    cambia() {
      const n = actual() === 'dark' ? 'light' : 'dark';
      fijo = n === sistema() ? null : n;
      try {
        fijo ? localStorage.setItem(K, fijo) : localStorage.removeItem(K);
      } catch (_) {}
      pinta();
    }
  };
})();
