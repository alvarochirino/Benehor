// =====================================================================
// Cuenta del propietario: /api/propietario
//   GET  /resumen              lote, plan de pagos, cargos, pagos, solicitudes y avisos
//   GET  /renta                sus reservas y la liquidación estimada del mes
//   POST /pagos                declara un pago con su comprobante (multipart)
//   GET  /pagos/:id/comprobante
//   POST /solicitudes          pide un servicio y crea su cargo
//   POST /solicitudes/:id/cancelar
// El propietario actúa sobre su lote (seguridad.usuarios.lote); el super usuario puede indicar ?lote=.
// La plataforma no cobra: el propietario paga en su banco y declara. Nada cambia hasta que se valida (rutas/pagos.js).
// =====================================================================
import { Router } from 'express';
import multer from 'multer';
import { q, transaccion } from '../db/pool.js';
import { requiereSesion } from '../middleware/autenticacion.js';
import { registrarArchivo, borrar } from '../servicios/almacenamiento.js';
import { guardarDoc, borrarDoc, anotar } from '../servicios/registro.js';
import { avisosDe, notificar } from '../servicios/notificaciones.js';
import { MEDIOS_PAGO, SERVICIOS, CANALES, RENTA } from '../servicios/catalogo.js';
import { planDe, resumenPlan, r2 } from '../servicios/plan-pagos.js';
import { DATOS, LOTES, bloquear, fechaValida, hoyBelice, texto, uid } from '../reglas/comunes.js';
import { enviarComprobante } from './pagos.js';
import { ErrorApi, prohibido, invalido, noEncontrado, conflicto, reglaNegocio } from '../servicios/errores.js';

export const propietario = Router();
propietario.use(requiereSesion, (req, _res, next) => {
  const { rol, lote } = req.usuario;
  if (rol !== 'prop' && rol !== 'admin') throw prohibido('Esta sección es para propietarios.');
  req.lote = rol === 'prop' ? lote : Number(req.query.lote);
  if (!LOTES.has(req.lote)) throw invalido('Indique el lote.');
  next();
});

const docs = async (col, lote) =>
  (await q(`SELECT id, datos, actualizado_en FROM operacion.${col} WHERE lote=$1 ORDER BY actualizado_en DESC`, [lote])).rows.map(r => ({
    id: r.id,
    ...r.datos
  }));
async function miLote(lote, db) {
  const d = (await (db || { query: q }).query('SELECT datos FROM operacion.lotes WHERE numero=$1', [lote])).rows[0]?.datos;
  if (!d || !['vendido', 'mora', 'reservado'].includes(d.estado))
    throw noEncontrado('El lote no tiene una venta registrada. Consulte a la administración.');
  return d;
}

propietario.get('/resumen', async (req, res) => {
  const [l, cargos, pagos, solicitudes, avisos] = await Promise.all([
    miLote(req.lote),
    docs('cargos', req.lote),
    docs('pagos', req.lote),
    docs('solicitudes', req.lote),
    q('SELECT id, datos FROM operacion.avisos ORDER BY fecha DESC, id DESC LIMIT 50')
  ]);
  const c = LOTES.get(req.lote),
    s = DATOS.sectores.find(x => x.id === c.s);
  res.json({
    lote: {
      numero: c.n,
      sector: c.s,
      uso: s.n,
      acres: c.ac,
      producto: l.producto || null,
      comprador: l.comprador,
      precio: l.precio,
      modo: l.modo,
      estado: l.estado,
      tramo: l.fase || null
    },
    plan: resumenPlan(l, pagos.find(p => p.k && p.estado === 'En revisión')?.k ?? null),
    cargos,
    pagos: pagos.map(({ comp, ...p }) => ({ ...p, comp: !!comp })),
    solicitudes,
    avisos: avisos.rows.map(a => ({ id: a.id, ...a.datos })),
    servicios: SERVICIOS,
    medios: MEDIOS_PAGO
  });
});

propietario.get('/renta', async (req, res) => {
  await miLote(req.lote);
  const reservas = (await docs('reservas', req.lote))
    .sort((a, b) => a.ini.localeCompare(b.ini))
    .map(r => {
      const noches = Math.round((Date.parse(r.fin) - Date.parse(r.ini)) / 864e5),
        bruto = noches * r.tarifa,
        [canal, com] = CANALES[r.canal] || [r.canal, 0];
      const comision = (bruto * com) / 100,
        gestion = ((bruto - comision) * RENTA.gestion) / 100;
      return {
        id: r.id,
        ini: r.ini,
        fin: r.fin,
        canal,
        tarifa: r.tarifa,
        noches,
        bruto: r2(bruto),
        comision: r2(comision),
        gestion: r2(gestion),
        limpieza: RENTA.limpieza,
        neto: r2(bruto - comision - gestion - RENTA.limpieza)
      };
    });
  const suma = k => r2(reservas.reduce((s, r) => s + r[k], 0));
  res.json({
    elegible: ['S2', 'S3'].includes(LOTES.get(req.lote).s),
    supuestos: RENTA,
    reservas,
    total: Object.fromEntries(['noches', 'bruto', 'comision', 'gestion', 'limpieza', 'neto'].map(k => [k, suma(k)]))
  });
});

// ---------- Declarar un pago ----------
const TIPOS = new Set(['image/jpeg', 'image/png', 'image/webp', 'application/pdf']);
const subida = multer({ storage: multer.memoryStorage(), limits: { fileSize: 10 * 1048576, files: 1, fields: 20 } });
const recibir = (req, res, next) =>
  subida.single('comprobante')(req, res, e =>
    next(e?.code === 'LIMIT_FILE_SIZE' ? new ErrorApi(413, 'too_large', 'El comprobante supera 10 MB.') : e)
  );

// Campos: cargo (id) o cuota=1 · medio · ref · f (AAAA-MM-DD) · comprobante (archivo)
propietario.post('/pagos', recibir, async (req, res) => {
  const b = req.body || {},
    u = req.usuario,
    archivo = req.file,
    ref = texto(b.ref).slice(0, 80),
    f = String(b.f || '');
  if (!MEDIOS_PAGO.includes(b.medio)) throw invalido('Medio de pago no válido.');
  if (ref.length < 3) throw invalido('Escriba la referencia del banco (3 caracteres o más).');
  if (!fechaValida(f)) throw invalido('La fecha del pago no es válida.');
  if (f > hoyBelice()) throw invalido('La fecha no puede ser futura.');
  if (!archivo?.size) throw invalido('Adjunte el comprobante (foto o PDF).');
  if (!TIPOS.has(archivo.mimetype)) throw new ErrorApi(415, 'unsupported_type', 'El comprobante debe ser una foto (JPG, PNG, WEBP) o un PDF.');
  let guardado = null;
  try {
    const id = uid('P'),
      pago = await transaccion(async db => {
        await bloquear(db, 'cuenta:' + req.lote);
        const l = await miLote(req.lote, db),
          ctx = { usuario: u, ip: req.ip },
          d = { medio: b.medio, ref, f, lote: req.lote, quien: l.comprador, estado: 'En revisión' };
        if (b.cargo) {
          const c = (await db.query('SELECT datos FROM operacion.cargos WHERE id=$1 AND lote=$2', [b.cargo, req.lote])).rows[0]?.datos;
          if (!c) throw noEncontrado('Ese cargo no es de su lote.');
          if (c.est !== 'Pendiente') throw conflicto(c.est === 'Pagado' ? 'Ese cargo ya está pagado.' : 'Ese cargo ya tiene un pago en revisión.');
          Object.assign(d, { con: c.con, m: r2(c.m), cargo: String(b.cargo) });
          await guardarDoc(db, 'cargos', d.cargo, { ...c, est: 'En revisión' }, { ...ctx, antes: c, accion: 'declarar_pago' });
        } else {
          const p = planDe(l);
          if (p.contado || l.estado === 'reservado') throw reglaNegocio('El lote no tiene cuotas pendientes.');
          if (p.k >= p.n) throw reglaNegocio('El plan de pagos está completo.');
          if ((await db.query(`SELECT 1 FROM operacion.pagos WHERE lote=$1 AND cuota IS NOT NULL AND estado='En revisión'`, [req.lote])).rowCount)
            throw conflicto('Ya hay una cuota en revisión. Espere a que la administración la valide.');
          Object.assign(d, { con: `Cuota ${p.k + 1} de ${p.n}`, m: r2(p.cuota), k: p.k + 1 });
        }
        guardado = await registrarArchivo(db, {
          buffer: archivo.buffer,
          nombre: Buffer.from(archivo.originalname || 'comprobante', 'latin1').toString('utf8'),
          tipo: archivo.mimetype,
          subidoPor: u.email,
          privado: true
        });
        d.comp = guardado.id;
        await guardarDoc(db, 'pagos', id, d, { ...ctx, accion: 'declarar_pago' });
        await anotar(db, `Pago declarado, lote ${req.lote}: ${d.con}`, u, 'miunidad');
        return d;
      });
    void notificar(avisosDe('pagos', id, null, pago, u), u);
    res.status(201).json({ id, ...pago, comp: true });
  } catch (e) {
    if (guardado) await borrar(guardado.id).catch(() => {});
    throw e;
  }
});

propietario.get('/pagos/:id/comprobante', async (req, res) => {
  const p = (await q('SELECT datos FROM operacion.pagos WHERE id=$1 AND lote=$2', [req.params.id, req.lote])).rows[0]?.datos;
  await enviarComprobante(res, p?.comp);
});

// ---------- Servicios ----------
propietario.post('/solicitudes', async (req, res) => {
  const b = req.body || {},
    u = req.usuario,
    s = SERVICIOS.find(x => x.nombre === b.srv),
    cant = Number(b.cant),
    f = String(b.f || '');
  if (!s) throw invalido('Elija un servicio del catálogo.');
  if (!Number.isInteger(cant) || cant < 1 || cant > 60) throw invalido('La cantidad va de 1 a 60.');
  if (!fechaValida(f) || f < hoyBelice()) throw invalido('Elija una fecha desde hoy.');
  const id = uid('S'),
    cargo = uid('C'),
    m = s.precio * cant,
    ctx = { usuario: u, ip: req.ip };
  const d = { lote: req.lote, srv: s.nombre, cant, f, nota: texto(b.nota).slice(0, 500), m, estado: 'Solicitada', cargo };
  await transaccion(async db => {
    await miLote(req.lote, db);
    await guardarDoc(db, 'cargos', cargo, { lote: req.lote, con: s.nombre, m, f: hoyBelice(), est: 'Pendiente' }, ctx);
    await guardarDoc(db, 'solicitudes', id, d, ctx);
    await anotar(db, `Solicitud: ${s.nombre}, lote ${req.lote}`, u, 'miunidad');
  });
  void notificar(avisosDe('solicitudes', id, null, d, u), u);
  res.status(201).json({ id, ...d });
});

propietario.post('/solicitudes/:id/cancelar', async (req, res) => {
  const { id } = req.params,
    u = req.usuario,
    ctx = { usuario: u, ip: req.ip };
  const [antes, d] = await transaccion(async db => {
    await bloquear(db, 'cuenta:' + req.lote);
    const s = (await db.query('SELECT datos FROM operacion.solicitudes WHERE id=$1 AND lote=$2', [id, req.lote])).rows[0]?.datos;
    if (!s) throw noEncontrado('No se encontró la solicitud.');
    if (s.estado !== 'Solicitada') throw reglaNegocio(`La solicitud está «${s.estado}»: pida el cambio a la administración.`);
    if (s.cargo) {
      const c = (await db.query('SELECT estado FROM operacion.cargos WHERE id=$1', [s.cargo])).rows[0];
      if (c && c.estado !== 'Pendiente') throw conflicto('El servicio ya tiene un pago: no se puede cancelar.');
      await borrarDoc(db, 'cargos', s.cargo, ctx);
    }
    const n = { ...s, estado: 'Cancelada' };
    await guardarDoc(db, 'solicitudes', id, n, { ...ctx, antes: s });
    await anotar(db, `Solicitud ${id}: Cancelada`, u, 'miunidad');
    return [s, n];
  });
  void notificar(
    avisosDe('solicitudes', id, antes, d, u).filter(m => m.roles),
    u
  );
  res.json({ id, ...d });
});
