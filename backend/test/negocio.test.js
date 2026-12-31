// Reglas de negocio: ventas, cuenta del propietario, fideicomiso y notificaciones.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { preparar, pedir, poner, leer, doc, mensajes, esperar, T } from './ayuda.js';

preparar();
const VENTA = {
  estado: 'reservado',
  comprador: 'Ana Prueba',
  producto: 'Solo lote',
  precio: 100_000,
  modo: 'credito',
  inicial: 20,
  tasa: 10,
  nc: 60,
  pag: 0,
  fecha: '2026-12-01'
};
const HOY = new Date().toLocaleDateString('en-CA', { timeZone: 'America/Belize' });
const pago = (extra = {}) => {
  const f = new FormData();
  for (const [k, v] of Object.entries({ medio: 'Wire', ref: 'TR-001', f: HOY, ...extra })) f.append(k, v);
  f.append('comprobante', new Blob(['prueba'], { type: 'application/pdf' }), 'recibo.pdf');
  return f;
};
// Los avisos se guardan en segundo plano: se consulta hasta que llegue (máximo 5 s)
const tiene = async (rol, titulo) => {
  for (const limite = Date.now() + 5000; ; ) {
    await esperar(150);
    if ((await mensajes(rol)).some(m => m.titulo === titulo)) return true;
    if (Date.now() > limite) return false;
  }
};

test('un lote no se vende dos veces ni cambia sus cuotas a mano', async () => {
  assert.equal(await poner('lotes', '106', { ...VENTA, comprador: 'X' }, 'comercial'), 422);
  assert.equal(await poner('lotes', '106', VENTA, 'comercial'), 200);
  assert.equal(await poner('lotes', '106', { ...VENTA, comprador: 'Otra Persona' }, 'comercial'), 422);
  assert.equal(await poner('lotes', '106', { ...VENTA, estado: 'vendido', pag: 9 }, 'comercial'), 422);
  assert.equal(await poner('lotes', '106', { ...VENTA, estado: 'vendido' }, 'comercial'), 200);
  assert.equal(await poner('lotes', '106', { estado: 'disponible' }, 'comercial'), 422);
  assert.equal(await poner('lotes', '999', VENTA, 'comercial'), 400);
  assert.ok(await tiene('admin', 'Lote vendido'));
});

test('dos reservas simultáneas del mismo lote: gana una', async () => {
  const r = await Promise.all(['Ana Uno', 'Ana Dos', 'Ana Tres'].map(c => poner('lotes', '107', { ...VENTA, comprador: c }, 'comercial')));
  assert.deepEqual(r.sort(), [200, 422, 422]);
});

test('visitas y reservas de renta no se cruzan', async () => {
  const v = { nombre: 'A', f: '2027-03-01', h: '10:00', estado: 'Agendada' };
  assert.equal(await poner('visitas', 'T-1', v, 'comercial'), 200);
  assert.equal(await poner('visitas', 'T-2', v, 'comercial'), 422);
  assert.ok(await tiene('portero', 'Visita agendada'));
  const r = { lote: 113, huesped: 'A', ini: '2027-03-01', fin: '2027-03-05', canal: 'directo', tarifa: 200 };
  assert.equal(await poner('reservas', 'T-1', r, 'comercial'), 200);
  assert.equal(await poner('reservas', 'T-2', { ...r, ini: '2027-03-04', fin: '2027-03-06' }, 'comercial'), 422);
  assert.equal(await poner('reservas', 'T-2', { ...r, ini: '2027-03-05', fin: '2027-03-06' }, 'comercial'), 200);
  assert.equal(await poner('reservas', 'T-3', { ...r, lote: 79 }, 'comercial'), 422);
});

test('cuota: se declara con comprobante, se valida una vez y avanza el plan', async () => {
  const antes = (await pedir('GET', '/api/propietario/resumen', null, T.prop)).j;
  assert.deepEqual([antes.lote.numero, antes.plan.cuotasPagadas, antes.plan.proxima.numero], [79, 12, 13]);
  const P = 313_307 * 0.7,
    i = 10 / 1200;
  assert.equal(antes.plan.cuota, Math.round(((P * i) / (1 - (1 + i) ** -120)) * 100) / 100);
  assert.equal((await pedir('POST', '/api/propietario/pagos', pago({ f: '2999-01-01' }), T.prop)).e, 400);
  assert.equal((await pedir('POST', '/api/propietario/pagos', pago({ medio: 'Efectivo' }), T.prop)).e, 400);
  const r = await pedir('POST', '/api/propietario/pagos', pago(), T.prop);
  assert.deepEqual([r.e, r.j.k, r.j.estado], [201, 13, 'En revisión']);
  assert.equal((await pedir('POST', '/api/propietario/pagos', pago(), T.prop)).e, 409);
  assert.ok(await tiene('admin', 'Pago por validar'));
  assert.equal((await pedir('POST', `/api/pagos/${r.j.id}/validar`, {}, T.operativo)).e, 403);
  assert.equal((await pedir('POST', `/api/pagos/${r.j.id}/validar`, {}, T.prop)).e, 403);
  const v = await Promise.all([1, 2].map(() => pedir('POST', `/api/pagos/${r.j.id}/validar`, {}, T.admin)));
  assert.deepEqual(v.map(x => x.e).sort(), [200, 409]);
  assert.equal((await doc('lotes', '79')).pag, 13);
  assert.equal((await doc('pagos', r.j.id)).recibo, `BH-L79-${r.j.id}`);
  assert.ok(await tiene('prop', 'Pago validado'));
  assert.equal((await pedir('GET', `/api/propietario/pagos/${r.j.id}/comprobante`, null, T.prop)).e, 200);
  assert.equal((await pedir('GET', `/_blob/${(await doc('pagos', r.j.id)).comp}`)).e, 404); // el comprobante es privado
  assert.equal(await poner('pagos', r.j.id, { estado: 'Validado' }, 'admin'), 403);
});

test('servicio: crea su cargo; el rechazo del pago lo devuelve a pendiente', async () => {
  const s = await pedir('POST', '/api/propietario/solicitudes', { srv: 'Jardinería', cant: 2, f: HOY }, T.prop);
  assert.deepEqual([s.e, s.j.m], [201, 70]);
  assert.ok(await tiene('operativo', 'Servicio solicitado'));
  const p = await pedir('POST', '/api/propietario/pagos', pago({ cargo: s.j.cargo }), T.prop);
  assert.equal((await doc('cargos', s.j.cargo)).est, 'En revisión');
  assert.equal((await pedir('POST', `/api/propietario/solicitudes/${s.j.id}/cancelar`, {}, T.prop)).e, 409);
  assert.equal(await poner('cargos', s.j.cargo, { ...(await doc('cargos', s.j.cargo)), est: 'Pagado', ref: 'x' }, 'admin'), 422);
  assert.equal((await pedir('POST', `/api/pagos/${p.j.id}/rechazar`, { motivo: 'no' }, T.admin)).e, 400);
  assert.equal((await pedir('POST', `/api/pagos/${p.j.id}/rechazar`, { motivo: 'No figura en el banco' }, T.admin)).e, 200);
  assert.equal((await doc('cargos', s.j.cargo)).est, 'Pendiente');
  assert.ok(await tiene('prop', 'Pago rechazado'));
  const d = await doc('solicitudes', s.j.id);
  assert.equal(await poner('solicitudes', s.j.id, { ...d, estado: 'Completada' }, 'operativo'), 422);
  assert.equal(await poner('solicitudes', s.j.id, { ...d, estado: 'Programada', m: 1 }, 'operativo'), 200);
  assert.equal((await doc('solicitudes', s.j.id)).m, 70);
  assert.ok(await tiene('prop', 'Solicitud programada'));
});

test('cargos solo a lotes con dueño', async () => {
  assert.equal(await poner('cargos', 'T-1', { lote: 1, con: 'Agua', m: 10, f: HOY, est: 'Pendiente' }, 'admin'), 422);
  assert.equal(await poner('cargos', 'T-1', { lote: 79, con: 'Agua', m: 10, f: HOY, est: 'Pendiente' }, 'admin'), 200);
  assert.ok(await tiene('prop', 'Nuevo cargo en su cuenta'));
});

test('presupuesto 1A: compromiso, gasto y pago en orden', async () => {
  assert.equal(await poner('movs', 'T-1', { p: 'A-01', t: 'comp', m: 10_000_000 }, 'operativo'), 422);
  assert.equal(await poner('movs', 'T-1', { p: 'A-01', t: 'gasto', m: 10 }, 'operativo'), 422);
  assert.equal(await poner('movs', 'T-1', { p: 'A-01', t: 'comp', m: 100 }, 'operativo'), 200);
  assert.equal(await poner('movs', 'T-2', { p: 'A-01', t: 'gasto', m: 60 }, 'operativo'), 200);
  assert.equal((await pedir('DELETE', '/api/db/movs/T-1', null, T.operativo)).e, 422);
  assert.equal((await pedir('DELETE', '/api/db/movs/T-2', null, T.operativo)).e, 204);
});

test('fideicomiso: C3 bloqueada, paquete completo, acta y orden de estados', async () => {
  const d = { tipo: 'Firma de contrato', cta: 'C2', ben: 'Prueba', m: 150_000, con: 'x', f: HOY, estado: 'Solicitado', docs: [] };
  assert.equal(await poner('desemb', 'T-1', { ...d, cta: 'C3' }, 'operativo'), 422);
  assert.equal(await poner('desemb', 'T-1', d, 'operativo'), 200);
  assert.ok(await tiene('fiduciario', 'Desembolso por revisar'));
  assert.equal(await poner('desemb', 'T-1', { ...d, estado: 'Aprobado' }, 'fiduciario'), 422);
  const c = { ...d, docs: [0, 1, 2, 3, 4, 5, 6] };
  assert.equal(await poner('desemb', 'T-1', { ...c, estado: 'Aprobado' }, 'fiduciario'), 422);
  assert.equal(await poner('desemb', 'T-1', { ...c, com: 'Acta 1', estado: 'Pagado' }, 'fiduciario'), 422);
  assert.equal(await poner('desemb', 'T-1', { ...c, com: 'Acta 1', estado: 'Aprobado' }, 'fiduciario'), 200);
  assert.equal(await poner('desemb', 'T-1', { ...c, com: 'Acta 1', estado: 'Pagado' }, 'fiduciario'), 200);
  assert.ok(await tiene('operativo', 'Desembolso pagado'));
});

test('salida de socios: sin beneficiario verificado no hay pago', async () => {
  const b = await doc('salidas', 'S2'),
    a = await doc('salidas', 'S1'),
    p = { t: 'S1', m: 1000, fu: 'Nuevo inversionista (C8)' };
  assert.equal(await poner('salidas', 'S2', { ...b, pagos: [p] }, 'fiduciario'), 422);
  assert.equal(await poner('salidas', 'S1', { ...a, pagos: [...a.pagos, { ...p, m: 90_000 }] }, 'fiduciario'), 422);
  assert.equal(await poner('salidas', 'S1', { ...a, pagos: [...a.pagos, p] }, 'fiduciario'), 200);
  assert.ok(await tiene('socio', 'Pago de su salida'));
});

test('avisos entre perfiles: obra, portería y comunicados', async () => {
  const v = await doc('avance', 'P1');
  await poner('avance', 'P1', { ...v, fis: v.fis + 1, f: HOY }, 'contratista');
  assert.ok(await tiene('fiscal', 'P1: avance por certificar'));
  await poner('avance', 'P1', { ...(await doc('avance', 'P1')), cert: true, estado: 'Certificado' }, 'fiscal');
  assert.ok(await tiene('contratista', 'P1: avance certificado'));
  await poner(
    'accesos',
    'T-9',
    { tipo: 'Visita', nombre: 'Visita Prueba', placa: '', dest: 'Lote 79', aut: 'María Delgado', ent: new Date().toISOString(), sal: null },
    'portero'
  );
  assert.ok(await tiene('prop', 'Ingreso a su lote'));
  await poner('avisos', 'T-1', { tipo: 'clima', t: 'Alerta de prueba', x: 'Texto', f: HOY }, 'operativo');
  assert.ok(await tiene('prop', 'Alerta de prueba'));
  assert.ok(!(await mensajes('inversor')).length);
});

test('bandeja y teléfonos', async () => {
  const token = 'ExponentPushToken[pruebaprueba123]',
    n = async r => (await pedir('GET', '/api/notificaciones', null, T[r])).j.sinLeer;
  assert.ok((await n('prop')) > 0);
  assert.equal((await pedir('POST', '/api/notificaciones/leidas', {}, T.prop)).e, 204);
  assert.equal(await n('prop'), 0);
  assert.equal((await pedir('POST', '/api/notificaciones/dispositivos', { token: 'malo', plataforma: 'ios' }, T.fiscal)).e, 400);
  assert.equal((await pedir('POST', '/api/notificaciones/dispositivos', { token, plataforma: 'android' }, T.fiscal)).e, 204);
  assert.equal((await pedir('POST', '/api/notificaciones/dispositivos', { token, plataforma: 'android' }, T.portero)).e, 204);
  assert.equal((await pedir('POST', '/api/notificaciones/prueba', {}, T.fiscal)).j.telefonos, 0);
  assert.equal((await pedir('POST', '/api/notificaciones/prueba', {}, T.portero)).j.telefonos, 1);
  await pedir('POST', '/api/notificaciones/dispositivos/baja', { token }, T.portero);
});
