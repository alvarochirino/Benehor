/* Adaptador de ejecución.
 * En claude.ai la página ya trae window.claude (base compartida, archivos, descargas, asistente).
 * Fuera de allí este archivo crea la misma interfaz:
 *   · modo «api»: contra el servidor Node + PostgreSQL de este repositorio (JWT, permisos por rol, tiempo real)
 *   · modo «estatico»: en memoria, para retocar la interfaz sin servidor */
window.PLAT = { modo: 'claude', usuario: null, listo: Promise.resolve() };
if (!window.claude)
  (() => {
    const B = '/api',
      K = 'atlas-benehor-jwt';
    let tok = null,
      abierta = false; // true cuando la interfaz ya arrancó con una sesión
    try {
      tok = sessionStorage.getItem(K);
    } catch (_) {}
    const pide = async (m, u, d) => {
      const fd = d instanceof FormData,
        r = await fetch(B + u, {
          method: m,
          headers: { ...(tok ? { Authorization: 'Bearer ' + tok } : {}), ...(d && !fd ? { 'Content-Type': 'application/json' } : {}) },
          body: d ? (fd ? d : JSON.stringify(d)) : undefined
        });
      const j = r.status === 204 ? {} : await r.json().catch(() => ({}));
      if (!r.ok) {
        // La sesión venció o se revocó: volver al ingreso con el motivo a la vista
        if (r.status === 401 && tok && abierta) {
          abierta = false;
          guarda(null);
          try {
            sessionStorage.setItem('atlas-benehor-motivo', j.mensaje || 'La sesión venció. Ingrese de nuevo.');
          } catch (_) {}
          location.reload();
        }
        throw Object.assign(new Error(j.mensaje || j.message || j.error || (r.status >= 500 ? 'El servidor no responde. Intente de nuevo.' : 'Error ' + r.status)), {
          status: r.status,
          code: j.codigo || j.code || j.error
        });
      }
      return j;
    };
    const guarda = t => {
      tok = t;
      try {
        t ? sessionStorage.setItem(K, t) : sessionStorage.removeItem(K);
      } catch (_) {}
    };
    const snap = ds => ({ docs: ds.map(d => ({ id: d.id, data: () => d.data })), size: ds.length });
    const dbApi = () => {
      const subs = new Set();
      let es;
      const carga = s =>
        pide('GET', '/db/' + s.c)
          .then(r => s.cb(snap(r.docs)))
          .catch(e => s.err && s.err(e));
      const abre = () => {
        clearTimeout(abre.t);
        abre.t = setTimeout(() => {
          es && es.close();
          if (!tok) return;
          es = new EventSource(`${B}/db/_stream?cols=${[...new Set([...subs].map(s => s.c))].join(',')}&token=${encodeURIComponent(tok)}`);
          es.addEventListener('aviso', e => PLAT.alAvisar?.(JSON.parse(e.data)));
          es.addEventListener('cambio', e => {
            const c = JSON.parse(e.data).coleccion;
            subs.forEach(s => s.c === c && carga(s));
          });
          es.onopen = () => {
            // Tras un corte se recarga todo: pudo haber cambios mientras no había conexión
            if (abre.corte) subs.forEach(carga);
            abre.corte = false;
          };
          es.onerror = () => {
            abre.corte = true;
            // El navegador reintenta solo, salvo si el servidor respondió con error (redespliegue o sesión revocada)
            if (es.readyState !== EventSource.CLOSED) return;
            clearTimeout(abre.r);
            abre.r = setTimeout(
              () =>
                pide('GET', '/auth/yo')
                  .catch(() => {})
                  .finally(abre),
              5000
            );
          };
        }, 60);
      };
      return {
        collection: c => ({
          onSnapshot(cb, err) {
            const p = PLAT.permisos?.colecciones?.[c];
            if (p && !p.lectura) {
              cb(snap([]));
              return () => {};
            }
            const s = { c, cb, err };
            subs.add(s);
            carga(s);
            abre();
            return () => subs.delete(s);
          },
          doc: id => ({
            set: d => pide('PUT', `/db/${c}/${encodeURIComponent(id)}`, d),
            delete: () => pide('DELETE', `/db/${c}/${encodeURIComponent(id)}`)
          })
        })
      };
    };
    const dbMem = () => {
      const S = {},
        U = {};
      const em = c => (U[c] || []).forEach(f => f(snap(Object.entries(S[c] || {}).map(([id, data]) => ({ id, data })))));
      return {
        collection: c => ({
          onSnapshot(cb) {
            (U[c] ||= []).push(cb);
            em(c);
            return () => {};
          },
          doc: id => ({
            async set(d) {
              (S[c] ||= {})[id] = structuredClone(d);
              em(c);
            },
            async delete() {
              delete S[c]?.[id];
              em(c);
            }
          })
        })
      };
    };
    const downloads = {
      async save({ filename, data }) {
        const a = document.createElement('a');
        a.href = URL.createObjectURL(data instanceof Blob ? data : new Blob([data]));
        a.download = filename;
        document.body.append(a);
        a.click();
        setTimeout(() => a.remove(), 500);
      }
    };
    const assets = {
      async upload(b, o = {}) {
        const f = new FormData();
        f.append('archivo', b, b.name || 'archivo');
        if (o.type) f.append('tipo', o.type);
        return pide('POST', '/archivos', f);
      }
    };
    let db;
    window.claude = {
      async use(n) {
        if (n === 'db') return (db ||= PLAT.modo === 'api' ? dbApi() : dbMem());
        if (n === 'downloads') return downloads;
        if (n === 'assets') return PLAT.modo === 'api' && PLAT.permisos?.archivos ? assets : null;
        return null;
      }
    };
    PLAT.pide = pide;
    PLAT.cab = () => (tok ? { Authorization: 'Bearer ' + tok } : {});
    PLAT.ingresar = async (email, password) => {
      const r = await pide('POST', '/auth/ingresar', { email, password });
      guarda(r.token);
      PLAT.usuario = r.usuario;
      PLAT.permisos = r.permisos;
    };
    PLAT.salir = async () => {
      abierta = false;
      await pide('POST', '/auth/salir', {}).catch(() => {});
      guarda(null);
      location.reload();
    };
    PLAT.listo = (async () => {
      // Sin servidor (npm run estatico) /api/salud da 404. Un 5xx o un corte de red es el servidor caído, no la versión
      // de prueba: ahí no se muestran los usuarios de ejemplo ni se deja trabajar en memoria.
      const r = await fetch(B + '/salud').catch(() => null),
        salud = r?.ok && (r.headers.get('content-type') || '').includes('json') ? await r.json().catch(() => null) : null;
      PLAT.modo = salud ? 'api' : !r || r.status >= 500 ? 'caido' : 'estatico';
      PLAT.demo = !!salud?.modoDemo;
      if (PLAT.modo === 'api' && tok)
        try {
          const y = await pide('GET', '/auth/yo');
          PLAT.usuario = y.usuario;
          PLAT.permisos = y.permisos;
          abierta = true;
        } catch (e) {
          if (e.status === 401) guarda(null);
          else PLAT.modo = 'caido'; // un fallo pasajero no cierra la sesión
        }
    })();
  })();
