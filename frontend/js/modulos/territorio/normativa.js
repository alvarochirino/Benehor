/* Normativa y capacidad hotelera. */
const HOT = { S1: 30.65, S1p: 32.65, S2: 13.61, S5: 12.25 };
const calcap = () => {
  const ac = HOT[P.clot] ?? 30.65,
    n = (ac * P.cneto) / 100,
    k = Math.floor(n * P.cden),
    pl = Math.round(k * P.cpl),
    te = Math.floor(n * 120),
    m2 = k * P.cm2,
    t2 = n * 4046.856,
    oc = m2 / P.cpis / t2;
  const ok = P.cden <= 20 && pl <= te && oc <= 0.5 && P.cpis <= 3;
  return `<div class="res">${nf(k)} llaves</div><p>${nf(pl)} plazas-cama en ${nf(n, 2)} acres netos.</p>${tabla(
    ['Comprobación', 'Resultado', 'Límite', 'Estado'],
    [
      ['Densidad neta', nf(P.cden) + ' / ac', '20 / ac', et(P.cden <= 20 ? 'Cumple' : 'Excede', P.cden <= 20 ? 'ok' : 'mal')],
      ['Camas de huésped', nf(pl), nf(te), et(pl <= te ? 'Cumple' : 'Excede', pl <= te ? 'ok' : 'mal')],
      ['Ocupación del suelo', pct(oc), '50%', et(oc <= 0.5 ? 'Cumple' : 'Excede', oc <= 0.5 ? 'ok' : 'mal')],
      ['Índice de aprovechamiento (FAR)', nf(m2 / t2, 2), '—', ''],
      ['Altura', nf(P.cpis) + ' plantas', '3 plantas / 45 ft (ref.)', et(P.cpis <= 3 ? 'Prudente' : 'Sobre referencia', P.cpis <= 3 ? 'ok' : 'av')]
    ]
  )}<p class="no" style="margin-top:16px">${ok ? 'Escenario defendible ante la CZMAI con turismo de baja densidad.' : 'Este escenario supera al menos un límite: no lo presente sin una justificación de capacidad de carga.'}</p>`;
};
mod('normativa', {
  g: 'Territorio',
  n: 'Normativa y capacidad',
  i: 'regla',
  r: ['operativo', 'tecnico', 'inversor', 'ambiental'],
  w: ['tecnico'],
  html: () =>
    cab(
      'Normativa y capacidad hotelera',
      'Parámetros de las guías costeras de la CZMAI para Sarteneja y de las láminas de uso de suelo de Benehor.'
    ) +
    `<div class="g g2"><div class="c"><h2>Calculadora de capacidad</h2><div class="f">${inp('clot', 'Área', {
      op: [
        ['S1', 'S1 Hotelería (cuadro: 30,65 ac)'],
        ['S1p', 'S1 sumando polígonos (32,65 ac)'],
        ['S2', 'S2 Islas (13,61 ac)'],
        ['S5', 'S5 Senior (12,25 ac)']
      ]
    })}${inp('cneto', 'Superficie neta (%)', { b: 100 })}${inp('cden', 'Unidades por acre neto')}${inp('cpl', 'Plazas por unidad')}${inp('cpis', 'Plantas', { s: 1, a: 1 })}${inp('cm2', 'm² construidos por unidad')}</div></div><div class="c">${calc('cap', calcap)}</div></div><div class="g g2"><div><h2 style="margin-bottom:8px">Límites costeros en Sarteneja</h2>${tabla(['Parámetro', 'Valor'], D.cz)}<p class="m" style="margin-top:8px">CZMAI, guías de la Región Norte 2016 y actualización 2025. Una llave se trata como una unidad: hay que confirmarlo por escrito con la CZMAI. <a href="${D.meta.docs.capacidad}" target="_blank" rel="noopener">Análisis completo</a>.</p></div><div><h2 style="margin-bottom:8px">Reglamento de construcción del proyecto</h2>${tabla(
      ['Parámetro', 'S3 Villas', 'S7 Hangares'],
      [
        ['Lote mínimo', 'lote'],
        ['Frente mínimo', 'fr'],
        ['Retiro frontal', 'rf'],
        ['Retiro lateral', 'rl'],
        ['Altura máxima', 'alt'],
        ['Ocupación', 'occ'],
        ['Aprovechamiento', 'fos'],
        ['Nivel de piso', 'piso'],
        ['Acera', 'acera'],
        ['Nota', 'nota']
      ].map(([t, k]) => [t, ...D.norma.map(n => n[k])])
    )}</div></div><div class="gal"><figure class="foto"><img src="img/ficha-s3.jpg" alt="Lámina de uso de suelo S3, villas de lujo" loading="lazy"><figcaption>Lámina F3B, villas de lujo (junio 2020)</figcaption></figure><figure class="foto"><img src="img/ficha-s7.jpg" alt="Lámina de uso de suelo S7, hangares" loading="lazy"><figcaption>Lámina F7B, área de hangares (junio 2020)</figcaption></figure></div>`
});
