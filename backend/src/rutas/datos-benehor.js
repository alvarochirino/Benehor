// Archivos de frontend/data entregados según el rol. Sin sesión no se entrega nada.
import { Router } from 'express';
import fs from 'node:fs';
import path from 'node:path';
import { config } from '../config.js';
import { requiereSesion } from '../middleware/autenticacion.js';
import { noEncontrado } from '../servicios/errores.js';

const D = path.join(config.raiz, 'frontend/data'),
  leer = f => JSON.parse(fs.readFileSync(path.join(D, f + '.json'), 'utf8'));
const TODO = Object.fromEntries(['benehor', 'capex', 'lotes', 'plano', 'dataroom'].map(f => [f, leer(f)]));
const { meta, sectores, modelos, precios, grupos } = TODO.benehor;
const EXTRACTO = {
  benehor: { meta: { ...meta, docs: {}, drive: '' }, sectores, modelos, precios, grupos, verif: [], paq: [], f1a: [], casc: [], riesgos: [] },
  capex: [],
  lotes: TODO.lotes,
  plano: TODO.plano,
  dataroom: []
};

// Extractos: el contratista no ve el presupuesto de referencia de los paquetes en licitación
const B = TODO.benehor,
  nombres = B.paq.map(({ id, n }) => ({ id, n })),
  con = x => ({ ...EXTRACTO, benehor: { ...EXTRACTO.benehor, ...x } });
const POR_ROL = {
  prop: EXTRACTO,
  socio: EXTRACTO,
  portero: EXTRACTO,
  comercial: con({ kpi: B.kpi }),
  contratista: con({ paq: nombres }),
  filantropo: con({ paq: nombres, fte: B.fte, local: B.local, capac: B.capac }),
  ambiental: {
    ...TODO,
    benehor: { ...B, f1a: [], f1b: [], fuentes: [], paq: nombres, casc: [], ctas: [] },
    capex: TODO.capex.filter(c => ['D', 'E', 'I'].includes(c.g))
  }
};

export const datosProtegidos = Router();
datosProtegidos.get('/:f.json', requiereSesion, (req, res) => {
  const o = POR_ROL[req.usuario.rol] || TODO;
  if (!o[req.params.f]) throw noEncontrado('Conjunto desconocido.');
  res.set('Cache-Control', 'private, no-store').json(o[req.params.f]);
});
