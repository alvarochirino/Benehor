/* Imágenes del proyecto. */
mod('galeria', {
  g: 'Dirección',
  n: 'Imágenes del proyecto',
  i: 'foto',
  r: ['operativo', 'tecnico', 'inversor', 'prop', 'fiscal', 'comercial', 'ambiental', 'filantropo', 'contratista'],
  html: () =>
    cab(
      'Imágenes del proyecto',
      'Selección del archivo de Benehor en Drive. Los renders son conceptuales.',
      `<a class="b" target="_blank" rel="noopener" href="${drv('1xzWShOBlnb6_4yFzQEgYMVHU6x61QQ7b', 'carpeta')}">Todas las vistas</a><a class="b" target="_blank" rel="noopener" href="${drv('1VEjW-8MuhWkQ8YPkuOl8grOoqBYlVU3O', 'carpeta')}">Registro fotográfico</a>`
    ) +
    `<div class="gal">${[
      ['atardecer.jpg', 'Atardecer sobre la bahía, con villas entre el bosque.'],
      ['aerea.jpg', 'Vista aérea del destino terminado. Los hoteles de unas 10 plantas no son compatibles con la baja densidad de Sarteneja (V24).'],
      ['sitio.jpg', 'El predio hoy: vías abiertas, pista existente al fondo y laguna al este.'],
      ['villas.jpg', 'Villas frente a canal.'],
      ['aeronautica.jpg', 'Hangares, centro comercial y bulevar.'],
      ['terminal.jpg', 'Terminal aérea, concepto.'],
      ['hoteles.jpg', 'Lámina 3.3: polígonos hoteleros de 2,24, 27,38 y 3,03 acres.'],
      ['plano.jpg', 'Lámina 3.1: plano maestro general, 208 lotes.']
    ]
      .map(([f, t]) => `<figure class="foto"><img src="img/${f}" alt="${esc(t)}" loading="lazy"><figcaption>${t}</figcaption></figure>`)
      .join('')}</div>`
});
