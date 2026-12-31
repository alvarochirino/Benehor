// Utilidades compartidas por las reglas de negocio.
import fs from 'node:fs';
import path from 'node:path';
import { config } from '../config.js';

const leer = f => JSON.parse(fs.readFileSync(path.join(config.raiz, 'frontend/data', f + '.json'), 'utf8'));

/** Datos fijos del proyecto: los mismos archivos que usa la interfaz (frontend/data). */
export const DATOS = leer('benehor');
export const LOTES = new Map(leer('lotes').map(l => [l.n, l]));

export const num = v => typeof v === 'number' && Number.isFinite(v);
export const texto = v => String(v ?? '').trim();
export const HTTPS = /^https:\/\//;
export const FECHA = /^\d{4}-\d{2}-\d{2}$/;
export const MES = /^\d{4}-(0[1-9]|1[0-2])$/;

/** Fecha de hoy en Belice (AAAA-MM-DD). */
export const hoyBelice = () => new Date().toLocaleDateString('en-CA', { timeZone: 'America/Belize' });
export const fechaValida = s => FECHA.test(s) && !Number.isNaN(Date.parse(s)) && new Date(s + 'T00:00:00Z').toISOString().slice(0, 10) === s;

/** Impide que dos registros simultáneos sobre lo mismo se crucen. Se libera al terminar la transacción. */
export const bloquear = (db, clave) => db.query('SELECT pg_advisory_xact_lock(hashtext($1))', [clave]);

/** Identificador corto, como el que genera la interfaz (uid() en frontend/js/nucleo). */
export const uid = p => p + Date.now().toString(36).slice(-6).toUpperCase() + Math.random().toString(36).slice(2, 4).toUpperCase();
