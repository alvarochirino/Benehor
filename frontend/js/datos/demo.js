/* Datos de ejemplo: viven solo en memoria, nunca se guardan en la base compartida */
function datosDemo() {
  const d = vacio(),
    h = n => {
      const t = new Date(hoy() + 'T12:00');
      t.setDate(t.getDate() + n);
      return new Date(t - t.getTimezoneOffset() * 6e4).toJSON().slice(0, 10);
    };
  const L = [
    [101, 'S3', 'vendido', 18],
    [102, 'S3', 'vendido', 14],
    [103, 'S3', 'vendido', 11],
    [104, 'S3', 'mora', 6],
    [105, 'S3', 'reservado', 0],
    [113, 'S3', 'vendido', 9],
    [114, 'S3', 'reservado', 0],
    [176, 'S3', 'vendido', 0],
    [79, 'S4', 'vendido', 12],
    [80, 'S4', 'vendido', 7],
    [81, 'S4', 'reservado', 0],
    [95, 'S4', 'vendido', 3]
  ];
  L.forEach(([n, s, e, k], i) =>
    d.lotes.push({
      id: String(n),
      estado: e,
      fase: '1B',
      comprador: 'Comprador de ejemplo ' + (i + 1),
      producto: s === 'S3' ? 'Villa llave en mano' : 'Residencia estándar',
      precio: s === 'S3' ? 682273 : 313307,
      modo: n === 176 ? 'contado' : 'credito',
      inicial: 30,
      tasa: 10,
      nc: 120,
      pag: k,
      fecha: h(-30 * k - 20)
    })
  );
  [
    ['V03', 'Verificado'],
    ['V14', 'En gestión'],
    ['V02', 'En gestión'],
    ['V05', 'En gestión'],
    ['V07', 'Obtenido']
  ].forEach(([id, estado]) =>
    d.verif.push({ id, estado, resp: 'Responsable de ejemplo', lim: h(40), url: estado === 'Verificado' ? 'https://example.com/ejemplo.pdf' : '' })
  );
  [
    ['P1', 34, 38, 720000],
    ['P2', 18, 22, 470000],
    ['P3', 12, 12, 600000],
    ['P6', 9, 11, 1230000]
  ].forEach(([id, fis, prog, costo]) =>
    d.avance.push({
      id,
      fis,
      prog,
      costo,
      contratista: id === 'P1' || id === 'P2' ? 'Constructora de ejemplo' : 'Contratista de ejemplo B',
      estado: id === 'P2' ? 'Por certificar' : 'Certificado',
      contrato: D.paq.find(p => p.id === id).b * 1e6,
      f: h(-12),
      cert: id !== 'P2'
    })
  );
  [
    ['A-12', 'comp', 46000],
    ['A-12', 'gasto', 46000],
    ['A-12', 'pago', 46000],
    ['A-04', 'comp', 180000],
    ['A-04', 'gasto', 95000],
    ['A-04', 'pago', 60000],
    ['A-02', 'comp', 310000],
    ['A-02', 'gasto', 120000],
    ['A-07', 'comp', 85000]
  ].forEach(([p, t, m], i) => d.movs.push({ id: 'EJ' + i, p, t, m, f: h(-40 + i * 3), prov: 'Proveedor de ejemplo', ref: 'EJ-' + (100 + i) }));
  ['P1', 'P3'].forEach((q, j) =>
    [0.96, 1.07, 1.18].forEach((k, i) =>
      d.cotiza.push({
        id: q + i,
        paq: q,
        of: 'Oferente de ejemplo ' + 'ABC'[i],
        monto: Math.round(D.paq.find(p => p.id === q).b * 1e6 * k),
        plazo: 10 + i,
        f: h(-20),
        exp: 80 - i * 6,
        sol: 75 + i * 5,
        cap: 78,
        loc: 60,
        esg: 70
      })
    )
  );
  [
    [101, -4, 3, 'booking', 210],
    [102, 1, 5, 'airbnb', 195],
    [103, 6, 4, 'directo', 220],
    [101, 4, 5, 'expedia', 205],
    [113, -2, 6, 'directo', 230]
  ].forEach(([l, a, n, c, t], i) =>
    d.reservas.push({ id: 'RE' + i, lote: l, ini: h(a), fin: h(a + n), canal: c, tarifa: t, huesped: 'Huésped de ejemplo ' + (i + 1) })
  );
  d.cargos.push(
    { id: 'C1', lote: 101, con: 'Condominio', m: 300, f: h(-10), est: 'Pendiente' },
    { id: 'C2', lote: 101, con: 'Agua', m: 58.5, f: h(-10), est: 'En revisión' },
    { id: 'C3', lote: 102, con: 'Condominio', m: 300, f: h(-10), est: 'Pagado', medio: 'Wire' }
  );
  d.pagos.push({
    id: 'P1',
    lote: 101,
    quien: 'Comprador de ejemplo 1',
    con: 'Agua',
    m: 58.5,
    medio: 'Zelle',
    ref: 'EJ-7741',
    f: h(-2),
    cargo: 'C2',
    estado: 'En revisión'
  });
  d.solicitudes.push({
    id: 'S1',
    lote: 101,
    srv: 'Limpieza de la vivienda',
    cant: 3,
    m: 120,
    f: h(2),
    nota: 'Llaves en portería',
    estado: 'Solicitada'
  });
  d.avisos.push(
    { id: 'A1', tipo: 'servicio', t: 'Corte programado de agua', x: 'De 9:00 a 13:00 por conexión de la estación de bombeo.', f: h(-1) },
    { id: 'A2', tipo: 'clima', t: 'Plan ante huracanes', x: 'Revise sus datos de contacto antes del 1 de junio.', f: h(-9) }
  );
  d.visitas.push(
    {
      id: 'V1',
      nombre: 'Interesado de ejemplo 1',
      contacto: 'ejemplo@example.com',
      f: h(3),
      h: '10:00',
      lote: 106,
      canal: 'Referido',
      estado: 'Agendada'
    },
    { id: 'V2', nombre: 'Interesado de ejemplo 2', contacto: '555-0142', f: h(-6), h: '15:00', lote: 114, canal: 'Sitio web', estado: 'Reservó' }
  );
  d.desemb.push(
    {
      id: 'D1',
      tipo: 'Estudio o diseño',
      cta: 'C2',
      ben: 'Consultor de ejemplo',
      m: 84000,
      con: 'Topografía y batimetría, primer entregable',
      f: h(-3),
      estado: 'Solicitado',
      docs: [0, 1]
    },
    {
      id: 'D2',
      tipo: 'Firma de contrato',
      cta: 'C2',
      ben: 'Asesor de ejemplo',
      m: 60000,
      con: 'Asesoría legal',
      f: h(-20),
      estado: 'Pagado',
      docs: [0, 1, 2, 3, 4]
    }
  );
  d.salidas.push(
    {
      id: 'S1',
      nombre: 'Socio de ejemplo A',
      un: 2,
      kyc: true,
      f: h(-60),
      pagos: [{ t: 'S1', m: 60000, fu: 'Nuevo inversionista (C8)', f: h(-15) }]
    },
    { id: 'S2', nombre: 'Socio de ejemplo B', un: 1, kyc: false, f: h(-50), pagos: [] }
  );
  d.tareas.push(
    { id: 'T1', t: 'Limpieza de drenes y descargas', s: 'Vías y drenaje', f: h(-3), r: 'Equipo de ejemplo', estado: 'Programada' },
    { id: 'T2', t: 'Análisis de agua del pozo', s: 'Agua potable', f: h(12), r: 'Laboratorio de ejemplo', estado: 'Programada' }
  );
  const mes = n => {
    const [y, m] = hoy().split('-').map(Number),
      t = new Date(Date.UTC(y, m - 1 - n, 15));
    return t.toJSON().slice(0, 7);
  };
  // Planillas de empleo de ejemplo: [paquete, contratista, [total por mes], % Sarteneja, % resto de Corozal]
  [
    ['P1', 'Constructora de ejemplo', [18, 26, 34, 41, 47, 52], 0.34, 0.38],
    ['P2', 'Constructora de ejemplo', [0, 0, 12, 19, 24, 28], 0.29, 0.36],
    ['P3', 'Contratista de ejemplo B', [0, 9, 15, 22, 26, 31], 0.22, 0.33]
  ].forEach(([p, c, T, a, b]) =>
    T.forEach((t, i) => {
      if (!t) return;
      const n = 6 - i;
      d.empleos.push({
        id: `${p}-${mes(n)}`,
        paq: p,
        contratista: c,
        per: mes(n),
        tot: t,
        loc: Math.round(t * a),
        cor: Math.round(t * b),
        muj: Math.round(t * 0.17),
        jov: Math.round(t * 0.28),
        hh: t * 176,
        cap: Math.round(t * 0.2),
        pla: t * 640,
        estado: n === 1 ? 'Por validar' : 'Validado',
        f: h(-n * 30 + 5)
      });
    })
  );
  d.inspec.push(
    {
      id: 'NC1',
      paq: 'P2',
      contratista: 'Constructora de ejemplo',
      t: 'Junta de hormigonado sin tratamiento en drenaje norte',
      sev: 'Mayor',
      f: h(-6),
      lim: h(4),
      estado: 'Abierta'
    },
    {
      id: 'NC2',
      paq: 'P1',
      contratista: 'Constructora de ejemplo',
      t: 'Señalización incompleta en frente de excavación',
      sev: 'Menor',
      f: h(-15),
      lim: h(-8),
      estado: 'Respondida',
      resp: 'Señalización repuesta, fotos enviadas.'
    },
    {
      id: 'NC3',
      paq: 'P3',
      contratista: 'Contratista de ejemplo B',
      t: 'Ensayos de compactación faltantes',
      sev: 'Crítica',
      f: h(-4),
      lim: h(3),
      estado: 'Abierta'
    }
  );
  [
    ['sol', [41, 43, 46, 49, 50, 47], 1e3],
    ['red', [21, 19, 18, 17, 17, 18], 1e3],
    ['die', [5.2, 4.9, 4.1, 3.8, 3.1, 2.9], 1e3],
    ['agp', [2.1, 2.3, 2.6, 2.8, 3, 3.1], 1e3],
    ['reu', [0.4, 0.5, 0.7, 0.8, 1, 1.1], 1e3],
    ['res', [1.2, 1.5, 1.4, 1.9, 2.2, 2.4], 1e3],
    ['oxi', [5.9, 6.1, 5.6, 5.2, 4.7, 5.3], 1]
  ].forEach(([k, V, f]) =>
    V.forEach((v, i) => {
      const n = 6 - i;
      if (k === 'res' && n < 3) return;
      d.mrv.push({
        id: `${k}-${mes(n)}`,
        ind: k,
        per: mes(n),
        v: +(v * f).toFixed(2),
        fuente: k === 'oxi' ? 'Sonda multiparámetro, 3 puntos' : 'Medidor de ejemplo',
        ev: k === 'sol' || k === 'red' ? 'EV1' : k === 'agp' ? 'EV2' : '',
        resp: 'Consultora ambiental de ejemplo'
      });
    })
  );
  d.mrv.push({
    id: `man-${mes(2)}`,
    ind: 'man',
    per: mes(2),
    v: 0.8,
    fuente: 'Conteo de parcelas de siembra',
    ev: '',
    resp: 'Consultora ambiental de ejemplo'
  });
  d.evidencias.push(
    {
      id: 'EV1',
      t: 'Lecturas de inversores y medidor de red (ejemplo)',
      ind: 'Energía',
      f: h(-20),
      arch: 'lecturas-ejemplo.pdf',
      sha: '3f1c9a7be0d24c55a1f0',
      url: '',
      estado: 'Verificada'
    },
    {
      id: 'EV2',
      t: 'Planilla de macromedidor (ejemplo)',
      ind: 'Agua',
      f: h(-20),
      arch: 'agua-ejemplo.pdf',
      sha: '9b02e47d1aa8c3f67e10',
      url: '',
      estado: 'Cargada'
    }
  );
  const iso = min => new Date(Date.now() - min * 6e4).toISOString();
  d.accesos.push(
    {
      id: 'AC1',
      tipo: 'Contratista',
      nombre: 'Trabajador de ejemplo 1',
      placa: 'EJ-1020',
      dest: 'Obra P1',
      aut: 'Constructora de ejemplo',
      ent: iso(210),
      sal: null
    },
    {
      id: 'AC2',
      tipo: 'Proveedor',
      nombre: 'Proveedor de ejemplo',
      placa: 'EJ-3344',
      dest: 'Obra P3',
      aut: 'Administración',
      ent: iso(95),
      sal: null
    },
    {
      id: 'AC3',
      tipo: 'Visita',
      nombre: 'Visitante de ejemplo',
      placa: '',
      dest: 'Lote 101',
      aut: 'Propietario del lote 101',
      ent: iso(1560),
      sal: iso(1500)
    },
    { id: 'AC4', tipo: 'Novedad', nombre: 'Luminaria apagada en el acceso', dest: '', ent: iso(700), sal: iso(700) }
  );
  d.visitas.push({
    id: 'V3',
    nombre: 'Interesado de ejemplo 3',
    contacto: '555-0177',
    f: h(0),
    h: '16:00',
    lote: 105,
    canal: 'Referido',
    estado: 'Agendada'
  });
  return d;
}
let demoC = null;
const demoDe = () => (demoC ||= datosDemo()); // se conserva al cambiar de usuario
A.modo = () => {
  DEMO = DEMO ? null : demoDe();
  barraModo();
  refrescar(1);
  menu();
  aviso(DEMO ? 'Datos de ejemplo activos: nada de lo que haga se guarda' : 'De vuelta a los datos reales');
};
function barraModo() {
  const b = $('#modo');
  b.textContent = DEMO ? 'Salir del ejemplo' : 'Ver con ejemplo';
  b.setAttribute('aria-pressed', !!DEMO);
  const f = $('#franja');
  f.hidden = !DEMO;
  f.textContent = 'Datos de ejemplo. Costos, lotes y permisos son los reales; nada se guarda.';
}
