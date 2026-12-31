// =====================================================================
// Validación de pagos declarados: /api/pagos (solo el super usuario)
//   POST /:id/validar     acredita el pago: marca el cargo como pagado o avanza una cuota
//   POST /:id/rechazar    { motivo } devuelve el cargo a «Pendiente»
//   GET  /:id/comprobante archivo que adjuntó el propietario (también lo ve Administración)
// =====================================================================
import { Router } from 'express';
import { q, transaccion } from '../db/pool.js';
import { requiereSesion } from '../middleware/autenticacion.js';
import { puedeLeer } from '../servicios/permisos.js';
import { abrir } from '../servicios/almacenamiento.js';
import { guardarDoc, anotar } from '../servicios/registro.js';
import { avisosDe, notificar } from '../servicios/notificaciones.js';
import { bloquear, texto } from '../reglas/comunes.js';
import { prohibido, noEncontrado, conflicto, reglaNegocio, invalido } from '../servicios/errores.js';

export const pagos = Router();
pagos.use(requiereSesion);

export async function enviarComprobante(res, archivo) {
  const a = archivo && (await q('SELECT nombre, tipo_contenido, bytes FROM operacion.archivos WHERE id=$1', [archivo])).rows[0];
  if (!a) throw noEncontrado('El pago no tiene comprobante.');
  res.set({
    'Content-Type': a.tipo_contenido,
    'Content-Length': a.bytes,
    'Cache-Control': 'private, no-store',
    'X-Content-Type-Options': 'nosniff',
    'Content-Disposition': `inline; filename*=UTF-8''${encodeURIComponent(a.nombre)}`
  });
  abrir(archivo)
    .on('error', () => res.status(404).end())
    .pipe(res);
}

pagos.get('/:id/comprobante', async (req, res) => {
  if (req.usuario.rol === 'prop' || !(await puedeLeer(req.usuario.rol, 'pagos'))) throw prohibido();
  await enviarComprobante(res, (await q('SELECT datos FROM operacion.pagos WHERE id=$1', [req.params.id])).rows[0]?.datos.comp);
});

/** Bloquea la cuenta del lote, comprueba que el pago siga en revisión y aplica el resultado. */
async function resolver(req, res, aplicar) {
  const { id } = req.params,
    u = req.usuario,
    ctx = { usuario: u, ip: req.ip };
  if (u.rol !== 'admin') throw prohibido('Solo el super usuario valida pagos.');
  const [p, n] = await transaccion(async db => {
    const lote = (await db.query('SELECT lote FROM operacion.pagos WHERE id=$1', [id])).rows[0]?.lote;
    if (!lote) throw noEncontrado('No se encontró el pago.');
    await bloquear(db, 'cuenta:' + lote);
    const antes = (await db.query('SELECT datos FROM operacion.pagos WHERE id=$1', [id])).rows[0].datos;
    if (antes.estado !== 'En revisión') throw conflicto(`El pago ya está ${antes.estado.toLowerCase()}.`);
    const ahora = await aplicar(db, antes, ctx);
    await guardarDoc(db, 'pagos', id, ahora, { ...ctx, antes, accion: ahora.estado === 'Validado' ? 'validar_pago' : 'rechazar_pago' });
    await anotar(db, `Pago ${ahora.estado.toLowerCase()}, lote ${lote}`, u, 'residentes');
    return [antes, ahora];
  });
  void notificar(avisosDe('pagos', id, p, n, u), u);
  res.json({ id, ...n });
}
const cargoDe = async (db, p) => p.cargo && (await db.query('SELECT datos FROM operacion.cargos WHERE id=$1', [p.cargo])).rows[0]?.datos;

pagos.post('/:id/validar', (req, res) =>
  resolver(req, res, async (db, p, ctx) => {
    if (p.cargo) {
      const c = await cargoDe(db, p);
      if (!c) throw reglaNegocio('El cargo de este pago ya no existe.');
      await guardarDoc(db, 'cargos', p.cargo, { ...c, est: 'Pagado', medio: p.medio }, { ...ctx, antes: c });
    } else {
      const l = (await db.query('SELECT datos FROM operacion.lotes WHERE numero=$1', [p.lote])).rows[0]?.datos;
      if (!l || (l.pag || 0) + 1 !== p.k) throw reglaNegocio(`La siguiente cuota impaga es la ${(l?.pag || 0) + 1}.`);
      await guardarDoc(db, 'lotes', String(p.lote), { ...l, pag: p.k, estado: 'vendido' }, { ...ctx, antes: l });
    }
    return { ...p, estado: 'Validado', recibo: `BH-L${p.lote}-${req.params.id}` };
  })
);

pagos.post('/:id/rechazar', (req, res) => {
  const mot = texto(req.body?.motivo).slice(0, 500);
  if (mot.length < 5) throw invalido('Explique el motivo en al menos 5 letras.');
  return resolver(req, res, async (db, p, ctx) => {
    const c = await cargoDe(db, p);
    if (c) await guardarDoc(db, 'cargos', p.cargo, { ...c, est: 'Pendiente' }, { ...ctx, antes: c });
    return { ...p, estado: 'Rechazado', mot };
  });
});
