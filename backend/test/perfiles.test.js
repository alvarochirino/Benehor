// Qué ve y qué puede hacer cada perfil.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import { preparar, pedir, poner, leer, doc, NOMBRE, T } from './ayuda.js';

preparar();
const raiz = new URL('../../', import.meta.url),
  archivo = f => fs.readFileSync(new URL(f, raiz), 'utf8');
const datos = async (f, rol) => (await pedir('GET', `/data/${f}.json`, null, T[rol])).j;

test('las pantallas del servidor coinciden con las de la web', () => {
  // Se ejecuta solo la declaración { g, n, r, w } de cada mod() en frontend/js/modulos
  const web = {},
    C = {
      mod: (k, o) => {
        web[k] = { r: ['admin', ...(o.r || [])], w: ['admin', ...(o.w || [])], n: o.n, g: o.g };
      }
    };
  for (const [, s] of archivo('frontend/index.html').matchAll(/src="(js\/modulos\/[^"]+)"/g))
    for (const m of archivo('frontend/' + s).matchAll(/^mod\('(\w+)', \{([\s\S]*?)\n  (?:tras|html)\b/gm))
      vm.runInNewContext(`mod('${m[1]}', {${m[2]}})`, C);
  const { roles, modulos } = JSON.parse(archivo('database/semillas/datos/roles-y-modulos.json'));
  assert.deepEqual(
    modulos.map(m => [m.codigo, m.nombre, m.grupo]).sort(),
    Object.entries(web)
      .map(([k, m]) => [k, m.n, m.g])
      .sort()
  );
  for (const r of roles)
    for (const [k, m] of Object.entries(web))
      assert.equal(r.modulos[k] || '-', m.w.includes(r.codigo) ? 'E' : m.r.includes(r.codigo) ? 'L' : '-', `${r.codigo} en ${k}`);
});

test('los usuarios de la web sin servidor son los mismos de la base', () => {
  assert.deepEqual(
    vm.runInNewContext(`${archivo('frontend/js/datos/perfiles.js')};JSON.stringify(PERFILES)`),
    JSON.stringify(JSON.parse(archivo('database/semillas/datos/usuarios-demo.json')))
  );
});

test('catálogo de servicios y canales: igual en la web y en el servidor', async () => {
  const { SERVICIOS, CANALES, MEDIOS_PAGO } = await import('../src/servicios/catalogo.js');
  const lee = (f, n) => JSON.parse(vm.runInNewContext(`${new RegExp(`const ${n} = [\\s\\S]*?;\\n`).exec(archivo(f))[0]}JSON.stringify(${n})`));
  assert.deepEqual(
    SERVICIOS.map(s => [s.nombre, s.precio, s.unidad]),
    lee('frontend/js/modulos/direccion/residentes.js', 'SRV')
  );
  assert.deepEqual(CANALES, lee('frontend/js/modulos/comercial/alquiler.js', 'CAN'));
  assert.deepEqual(MEDIOS_PAGO, lee('frontend/js/modulos/finanzas/conta.js', 'MED'));
});

test('inversor: lee, no escribe', async () => {
  assert.equal((await leer('riesgos', 'inversor')).e, 200);
  assert.equal(await poner('riesgos', 'R01', { p: 1, i: 1 }, 'inversor'), 403);
  assert.equal(await poner('lotes', '1', { estado: 'bloqueado' }, 'inversor'), 403);
});

test('contratista: solo lo suyo, sin presupuesto de referencia, y no se certifica', async () => {
  const L = (await leer('avance', 'contratista')).j.docs;
  assert.ok(L.length === 2 && L.every(x => x.data.contratista === NOMBRE.contratista));
  assert.equal((await pedir('GET', '/api/db/avance/P3', null, T.contratista)).e, 403);
  assert.ok((await datos('benehor', 'contratista')).paq.every(p => p.b === undefined));
  assert.deepEqual(await datos('capex', 'contratista'), []);
  const v = await doc('avance', 'P1');
  assert.equal(await poner('avance', 'P1', { ...v, fis: 40, contrato: 9e9, prog: 1, cert: true, estado: 'Certificado' }, 'contratista'), 200);
  const n = await doc('avance', 'P1');
  assert.deepEqual([n.fis, n.cert, n.estado, n.contrato, n.prog], [40, false, 'Por certificar', v.contrato, v.prog]);
  assert.equal(await poner('avance', 'P1', { ...n, fis: 10 }, 'contratista'), 422);
  assert.equal(await poner('avance', 'P7', n, 'contratista'), 422);
});

test('fiscal: certifica, salvo con una observación crítica abierta', async () => {
  const v = await doc('avance', 'P1'),
    o = { paq: 'P1', contratista: NOMBRE.contratista, t: 'x', sev: 'Crítica', f: '2026-12-01', lim: '2026-12-30', estado: 'Abierta' },
    c = { ...v, cert: true, estado: 'Certificado' };
  assert.equal(await poner('inspec', 'T-1', o, 'fiscal'), 200);
  assert.equal(await poner('avance', 'P1', c, 'fiscal'), 422);
  assert.equal(await poner('inspec', 'T-1', { ...o, estado: 'Cerrada' }, 'contratista'), 422);
  assert.equal(await poner('inspec', 'T-1', { ...o, sev: 'Menor', estado: 'Respondida', resp: 'Hecho' }, 'contratista'), 200);
  assert.equal((await doc('inspec', 'T-1')).sev, 'Crítica');
  assert.equal(await poner('inspec', 'T-1', { ...o, estado: 'Cerrada' }, 'fiscal'), 200);
  assert.equal(await poner('avance', 'P1', c, 'fiscal'), 200);
  assert.equal(await poner('avance', 'P1', c, 'operativo'), 200);
  assert.equal((await doc('avance', 'P1')).cert, false); // administración informa, no certifica
});

test('empleo: el contratista reporta, el fiscal valida, el filántropo lee', async () => {
  const e = {
      paq: 'P1',
      per: '2020-01',
      contratista: NOMBRE.contratista,
      tot: 10,
      loc: 4,
      cor: 3,
      muj: 2,
      jov: 3,
      cap: 1,
      hh: 1760,
      pla: 6000,
      estado: 'Validado'
    },
    k = 'P1-2020-01';
  assert.equal(await poner('empleos', k, { ...e, loc: 9 }, 'contratista'), 422);
  assert.equal(await poner('empleos', k, e, 'contratista'), 200);
  assert.equal((await doc('empleos', k)).estado, 'Por validar');
  assert.equal(await poner('empleos', 'P3-2020-01', { ...e, paq: 'P3' }, 'contratista'), 422);
  assert.equal(await poner('empleos', k, e, 'filantropo'), 403);
  assert.equal(await poner('empleos', k, { ...e, estado: 'Observado' }, 'fiscal'), 422);
  assert.equal(await poner('empleos', k, e, 'fiscal'), 200);
  assert.equal(await poner('empleos', k, e, 'contratista'), 422);
  assert.ok((await leer('empleos', 'filantropo')).j.docs.some(x => x.id === k));
  assert.equal((await leer('movs', 'filantropo')).e, 403);
});

test('portero: accesos y visitas, nada más', async () => {
  const a = { tipo: 'Visita', nombre: 'Prueba', placa: 'TST-1', dest: 'Obra', aut: 'X', ent: '2026-12-28T10:00:00Z', sal: null };
  assert.equal(await poner('accesos', 'T-1', a, 'portero'), 200);
  assert.equal(await poner('accesos', 'T-2', { ...a, nombre: 'Otra' }, 'portero'), 422);
  assert.equal(await poner('accesos', 'T-2', { ...a, placa: '' }, 'portero'), 422);
  assert.equal(await poner('accesos', 'T-1', { ...a, sal: '2026-12-28T09:00:00Z' }, 'portero'), 422);
  assert.equal(await poner('accesos', 'T-1', { ...a, sal: '2026-12-28T11:00:00Z' }, 'portero'), 200);
  assert.equal(await poner('accesos', 'T-1', { ...a, nombre: 'Cambio' }, 'portero'), 422);
  assert.equal((await leer('visitas', 'portero')).e, 200);
  for (const c of ['lotes', 'avance', 'cargos', 'empleos']) assert.equal((await leer(c, 'portero')).e, 403, c);
});

test('consultor ambiental: mide, pero no verifica su propia evidencia', async () => {
  const m = { ind: 'sol', per: '2020-01', v: 100, fuente: 'Medidor', ev: '' };
  assert.equal(await poner('mrv', 'sol-2020-01', m, 'ambiental'), 200);
  assert.equal(await poner('mrv', 'red-2020-01', m, 'ambiental'), 400);
  assert.equal(await poner('mrv', 'sol-2020-01', { ...m, v: -1 }, 'ambiental'), 400);
  assert.equal(await poner('mrv', 'sol-2020-01', m, 'inversor'), 403);
  const e = { t: 'x', ind: 'Energía', sha: 'a'.repeat(64), estado: 'Verificada' };
  assert.equal(await poner('evidencias', 'T-1', e, 'ambiental'), 200);
  assert.equal((await doc('evidencias', 'T-1')).estado, 'Cargada');
  assert.equal(await poner('evidencias', 'T-1', e, 'ambiental'), 422);
  assert.equal(await poner('evidencias', 'T-1', e, 'operativo'), 200);
  assert.equal(await poner('verif', 'V01', { estado: 'Verificado', url: 'https://x.com' }, 'ambiental'), 422);
  assert.equal(await poner('verif', 'K1', { estado: 'Verificado' }, 'ambiental'), 200);
});

test('comercial: lotes, visitas y renta; sin finanzas', async () => {
  for (const c of ['movs', 'desemb', 'cargos', 'avance']) assert.equal((await leer(c, 'comercial')).e, 403, c);
  assert.deepEqual(await datos('capex', 'comercial'), []);
});

test('socio y propietario: solo sus registros', async () => {
  assert.deepEqual(
    (await leer('salidas', 'socio')).j.docs.map(d => d.data.nombre),
    [NOMBRE.socio]
  );
  assert.deepEqual(
    (await leer('lotes', 'prop')).j.docs.map(d => d.id),
    ['79']
  );
  assert.ok((await leer('cargos', 'prop')).j.docs.every(d => d.data.lote === 79));
  assert.equal((await pedir('GET', '/api/db/lotes/101', null, T.prop)).e, 403);
  assert.equal((await leer('visitas', 'prop')).e, 403);
});
