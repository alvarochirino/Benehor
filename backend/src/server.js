// =====================================================================
// Atlas Benehor — servidor HTTP
// Sirve la API (/api), los archivos (/_blob/:id) y el frontend (carpeta /frontend).
// =====================================================================
import express from 'express';
import helmet from 'helmet';
import compression from 'compression';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { config } from './config.js';
import { pool } from './db/pool.js';
import { auth, limpiarSesiones } from './rutas/auth.js';
import { colecciones } from './rutas/colecciones.js';
import { archivos, servirBlob } from './rutas/archivos.js';
import { usuarios } from './rutas/usuarios.js';
import { propietario } from './rutas/propietario.js';
import { pagos } from './rutas/pagos.js';
import { notificaciones } from './rutas/notificaciones.js';
import { datosProtegidos } from './rutas/datos-benehor.js';
import { iniciarTiempoReal, detenerTiempoReal } from './servicios/tiempo-real.js';
import { desdePostgres, invalido, noEncontrado } from './servicios/errores.js';

export function crearApp() {
  const app = express();
  app.set('trust proxy', 1);
  app.disable('x-powered-by');
  app.use(
    helmet({
      contentSecurityPolicy: {
        useDefaults: true,
        directives: {
          'script-src': ["'self'"],
          'script-src-attr': ["'unsafe-inline'"], // la interfaz usa onclick en algunas plantillas
          'style-src': ["'self'", "'unsafe-inline'"],
          'font-src': ["'self'"],
          'img-src': ["'self'", 'data:', 'blob:'],
          'connect-src': ["'self'"],
          'upgrade-insecure-requests': config.produccion ? [] : null
        }
      },
      crossOriginEmbedderPolicy: false
    })
  );
  app.use(compression({ filter: (req, res) => !req.path.endsWith('/_stream') && compression.filter(req, res) })); // SSE sin compresión
  app.use(express.json({ limit: '1mb' }));

  // ---------- API ----------
  const api = express.Router();
  if (config.corsOrigenes.length)
    api.use((req, res, next) => {
      const o = req.headers.origin;
      if (o && config.corsOrigenes.includes(o)) {
        res.set({
          'Access-Control-Allow-Origin': o,
          Vary: 'Origin',
          'Access-Control-Allow-Headers': 'authorization, content-type',
          'Access-Control-Allow-Methods': 'GET, POST, PUT, PATCH, DELETE',
          'Access-Control-Max-Age': '600',
          'Cross-Origin-Resource-Policy': 'cross-origin'
        });
        if (req.method === 'OPTIONS') return res.status(204).end();
      }
      next();
    });
  // Salud: la usa Railway (healthcheckPath) y la interfaz para detectar el modo API.
  api.get('/salud', async (_req, res) => {
    try {
      await pool.query('SELECT 1');
      res.json({ ok: true, servicio: 'atlas-benehor', modoDemo: config.modoDemo });
    } catch (_) {
      res.status(503).json({ ok: false, servicio: 'atlas-benehor', codigo: 'db_unavailable', mensaje: 'La base de datos no responde.' });
    }
  });
  api.use('/auth', auth);
  api.use('/db', colecciones); // datos compartidos por la web y la app
  api.use('/propietario', propietario); // cuenta del propietario
  api.use('/pagos', pagos); // validación de pagos declarados
  api.use('/notificaciones', notificaciones); // bandeja y teléfonos
  api.use('/archivos', archivos);
  api.use('/usuarios', usuarios);
  api.use('/data', datosProtegidos); // la app los pide aquí; la web, en /data
  api.use((_req, _res, next) => next(Object.assign(new Error('Ruta no encontrada'), { estado: 404, codigo: 'not_found' })));
  app.use('/api', api);

  app.get('/_blob/:id', servirBlob);

  // Costos, permisos y data room: solo con sesión (los propietarios y socios reciben un extracto)
  app.use('/data', datosProtegidos);
  // Variantes de la misma dirección (//data, /data%2F…, /x/../data) no pasan por la ruta anterior, pero express.static
  // sí las resuelve: se rechazan para que esos archivos nunca salgan sin sesión.
  app.use((req, _res, next) => {
    let ruta;
    try {
      ruta = path.posix.normalize('/' + decodeURIComponent(req.path).replace(/\\/g, '/')).toLowerCase();
    } catch {
      return next(invalido('Dirección no válida.'));
    }
    next(/^\/data(\/|$)/.test(ruta) ? noEncontrado() : undefined);
  });

  // ---------- Frontend ----------
  // HTML, JS, CSS y JSON se revalidan siempre (ETag): tras un despliegue nadie queda con una versión vieja.
  // Imágenes e íconos se guardan una semana.
  app.use(
    express.static(config.frontend, {
      index: 'index.html',
      setHeaders(res, ruta) {
        if (/[\\/]img[\\/]/.test(ruta)) res.setHeader('Cross-Origin-Resource-Policy', 'cross-origin'); // la app muestra estas imágenes
        res.setHeader('Cache-Control', /\.(png|jpe?g|webp|svg|ico|woff2?)$/i.test(ruta) && config.produccion ? 'public, max-age=604800' : 'no-cache');
      }
    })
  );

  // ---------- Errores ----------
  app.use((err, req, res, _next) => {
    const pg = desdePostgres(err);
    if (pg) err = pg;
    if (err.name === 'MulterError') err = invalido('El formulario de archivos no es válido.');
    // err.status: errores del propio Express (JSON mal formado, cuerpo muy grande, dirección mal codificada)
    const estado = err.estado || (err.status >= 400 && err.status < 500 ? err.status : 500);
    if (estado >= 500) console.error('[error]', req.method, req.path, err); // sin la consulta: puede llevar el token
    if (res.headersSent) return res.end();
    res
      .status(estado)
      .json({
        codigo: err.codigo || (estado === 413 ? 'too_large' : estado === 400 ? 'invalid_request' : 'upstream_error'),
        mensaje: estado >= 500 ? 'Error interno del servidor.' : err.message
      });
  });
  return app;
}

// ¿Se ejecuta como programa principal? (fileURLToPath también resuelve bien las rutas de Windows: D:\…)
const esPrincipal = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);

if (esPrincipal) {
  await iniciarTiempoReal();
  void limpiarSesiones();
  setInterval(limpiarSesiones, 24 * 3600_000).unref();
  const servidor = crearApp().listen(config.puerto, '0.0.0.0', () => {
    console.log(`Atlas Benehor escuchando en el puerto ${config.puerto} · entorno: ${config.entorno} · demo: ${config.modoDemo ? 'sí' : 'no'}`);
  });
  // Railway, Docker y Kubernetes envían SIGTERM al redesplegar: cerrar ordenadamente.
  const cerrar = senal => {
    console.log(`${senal} recibido: cerrando el servidor…`);
    detenerTiempoReal();
    servidor.close(() => pool.end().finally(() => process.exit(0)));
    servidor.closeAllConnections?.(); // corta los flujos SSE abiertos
    setTimeout(() => process.exit(0), 8000).unref();
  };
  process.on('SIGTERM', () => cerrar('SIGTERM'));
  process.on('SIGINT', () => cerrar('SIGINT'));
}
