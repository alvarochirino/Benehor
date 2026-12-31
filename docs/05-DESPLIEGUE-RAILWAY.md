# 05 · Despliegue en Railway

El proyecto ya trae `railway.json`, `Dockerfile` y `docker-entrypoint.sh`. En cada despliegue se aplican las migraciones pendientes y se actualizan perfiles y permisos.

## Pasos

1. Suba la carpeta `atlas-benehor` a un repositorio **privado** de GitHub. `.gitignore` deja fuera `.env` y `node_modules`.
2. En Railway: **New Project → Deploy from GitHub repo**. Si el repositorio tiene más carpetas, indique `atlas-benehor` en **Settings → Root Directory**.
3. **+ New → Database → PostgreSQL**.
4. En el servicio de la aplicación, **Variables**:

   | Variable | Prueba con datos ficticios | Producción |
   |---|---|---|
   | `DATABASE_URL` | `${{Postgres.DATABASE_URL}}` | igual |
   | `NODE_ENV` | `production` | `production` |
   | `JWT_SECRET` | 96 caracteres al azar | igual, otro valor |
   | `SEMILLA` | `demo` | `produccion` |
   | `DEMO_MODE` | `true` | `false` |
   | `ADMIN_EMAIL`, `ADMIN_PASSWORD`, `ADMIN_NOMBRE` | no hacen falta | super usuario inicial; contraseña de 12 o más caracteres, con letras y números |

   Para generar el secreto: `node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"`. No defina `PORT`: la asigna Railway.
5. **Volumen** montado en `/app/backend/almacenamiento`. Sin él, los comprobantes y evidencias se pierden en cada despliegue.
6. **Settings → Networking → Generate Domain**. Compruebe `https://su-dominio/api/salud`: debe responder `{"ok":true,…}`.
7. Ponga esa dirección, con `/api` al final, en `movil/eas.json` para compilar la app.

> **Prueba y producción van en proyectos separados.** Las contraseñas de prueba son públicas. Pasar de `demo` a `produccion` en la misma base no borra los datos ficticios ni los 13 usuarios.

Con `SEMILLA=demo` los datos ficticios se cargan solo la primera vez: lo que registre se conserva al redesplegar.

## Si falla

| Mensaje en los registros | Solución |
|---|---|
| `Defina JWT_SECRET en producción` | Cargue `JWT_SECRET`, 32 caracteres o más |
| `No hay ningún super usuario` | Cargue `ADMIN_EMAIL` y `ADMIN_PASSWORD` |
| `la base aún no responde` | Normal los primeros segundos: reintenta un minuto. Si no termina, revise la fila siguiente |
| `ECONNREFUSED` o `getaddrinfo` | `DATABASE_URL` no apunta a la base: use `${{Postgres.DATABASE_URL}}` |
| `self-signed certificate` | `DB_SSL=true` con la dirección pública de la base; `false` con la interna |
| `Healthcheck failed`, sin más | Falta alguna variable: el servidor no arrancó |

## Actualizar

Cada `git push` vuelve a desplegar. Para cambiar la base, agregue una migración `005_….sql`; no edite las ya aplicadas.

**Respaldos:** active los de PostgreSQL en Railway e incluya el volumen de archivos.

## Otras opciones

- **Docker en un servidor propio:** `docker compose up --build` levanta base y aplicación con datos de prueba. Para producción pase `SEMILLA=produccion`, `DEMO_MODE=false`, `NODE_ENV=production`, `JWT_SECRET` y el super usuario. Ponga HTTPS delante y desactive el búfer del proxy en `/api/db/_stream`.
- **Sin Docker:** `cd backend && npm ci --omit=dev`, y como inicio `node scripts/migrar.js && node scripts/sembrar.js --produccion && node src/server.js`.

## Antes de publicar con datos reales

- [ ] `DEMO_MODE=false` y `SEMILLA=produccion` en una base nueva
- [ ] `JWT_SECRET` propio y contraseña del super usuario cambiada
- [ ] Volumen y respaldos activos
- [ ] `permisos.json` revisado con el equipo
- [ ] Precios de servicios confirmados (`SRV` y `catalogo.js`; hoy son de ejemplo)
