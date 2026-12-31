/* Base compartida: colecciones, lectura en vivo, guardar y borrar con bitácora. */
const COL = [
  'lotes',
  'verif',
  'movs',
  'avance',
  'cotiza',
  'reservas',
  'cargos',
  'pagos',
  'solicitudes',
  'avisos',
  'visitas',
  'desemb',
  'salidas',
  'riesgos',
  'evidencias',
  'tareas',
  'bitacora',
  'accesos',
  'inspec',
  'empleos',
  'mrv'
];
const vacio = () => Object.fromEntries(COL.map(c => [c, []]));
let REAL = vacio(),
  DEMO = null,
  DB = null,
  cargadas = new Set();
const ST = new Proxy({}, { get: (_, c) => (DEMO || REAL)[c] || [] }),
  uno = (c, id) => ST[c].find(x => x.id === String(id));
async function conectar() {
  DB = await window.claude?.use('db').catch(() => null);
  if (!DB) return aviso('Base compartida no disponible: los cambios no se guardarán.');
  for (const c of COL)
    DB.collection(c).onSnapshot(
      s => {
        REAL[c] = s.docs.map(d => ({ ...d.data(), id: d.id }));
        cargadas.add(c);
        if (!DEMO) refrescar();
      },
      () => {
        cargadas.add(c);
        if (!DEMO) refrescar();
      }
    );
}
/* Con servidor los datos llegan después de pintar: mientras tanto no se dice «no hay» */
const cargando = c => conApi() && !DEMO && !cargadas.has(c);
async function guardar(c, id, o, txt) {
  const { id: _, ...doc } = o;
  id = String(id);
  const reg = txt && { t: txt, f: new Date().toISOString(), por: yo(), m: vista };
  if (DEMO) {
    DEMO[c] = DEMO[c].filter(x => x.id !== id).concat({ ...doc, id });
    if (reg) DEMO.bitacora.push({ ...reg, id: uid('B') });
    refrescar(1);
    return true;
  }
  if (!DB) {
    aviso('Sin base compartida: no se guardó.');
    return false;
  }
  try {
    await DB.collection(c)
      .doc(id)
      .set(JSON.parse(JSON.stringify(doc)));
    if (reg)
      DB.collection('bitacora')
        .doc(uid('B'))
        .set(reg)
        .catch(() => {});
    return true;
  } catch (e) {
    aviso(e.message || 'No se pudo guardar.');
    return false;
  }
}
async function borrar(c, id, txt) {
  if (DEMO) {
    DEMO[c] = DEMO[c].filter(x => x.id !== id);
    refrescar(1);
    return;
  }
  try {
    await DB.collection(c).doc(id).delete();
    if (txt) DB.collection('bitacora').doc(uid('B')).set({ t: txt, f: new Date().toISOString(), por: yo(), m: vista });
  } catch (e) {
    aviso(e.message || 'No se pudo eliminar.');
  }
}
