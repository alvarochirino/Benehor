# Atlas Benehor

Plataforma de **Benehor · Paraíso Escondido** (Sarteneja, Corozal, Belice): plano, obra, ventas, portería, finanzas, impacto y atención a propietarios. Web y app móvil comparten el mismo servidor y la misma base.

| Carpeta | Qué es | Tecnología |
|---|---|---|
| `frontend/` | Plataforma web: 32 módulos, 13 perfiles | HTML, CSS y JavaScript, sin compilación |
| `backend/` | API, permisos, reglas de negocio y notificaciones | Node 22, Express 5 |
| `database/` | Esquema y datos iniciales | PostgreSQL 16 |
| `movil/` | App para los 13 perfiles | Expo SDK 54, React Native, TypeScript |
| `docs/` | Documentación | |

## Arrancar en su computadora

Necesita [Node 22](https://nodejs.org), [Docker Desktop](https://www.docker.com/products/docker-desktop/) (para PostgreSQL) y Visual Studio Code. Abra la carpeta en VS Code y, en la terminal:

```bash
cp .env.example .env            # en Windows: copy .env.example .env
docker compose up -d db         # base de datos
npm run preparar                # instala, crea las tablas y carga los datos de prueba
npm run dev                     # http://localhost:3000
```

Elija un usuario en la pantalla de acceso; todos usan la contraseña `Benehor2026`. Los mismos pasos están en **Terminal → Ejecutar tarea**.

Para la app: [docs/06-APP-MOVIL.md](docs/06-APP-MOVIL.md). Para publicar: [docs/05-DESPLIEGUE-RAILWAY.md](docs/05-DESPLIEGUE-RAILWAY.md).

Solo la interfaz, sin servidor ni base: `npm run estatico` y abra http://localhost:5500. Trabaja en memoria con los mismos datos de ejemplo.

## Documentos

1. [Estructura del código y dónde se cambia cada cosa](docs/01-ESTRUCTURA.md)
2. [Base de datos](docs/02-BASE-DE-DATOS.md)
3. [Usuarios, vistas y acciones, en web y app](docs/03-USUARIOS-VISTAS-ACCIONES.md)
4. [API](docs/04-API.md)
5. [Despliegue en Railway](docs/05-DESPLIEGUE-RAILWAY.md)
6. [App móvil, APK y notificaciones push](docs/06-APP-MOVIL.md)

## Comandos

| Comando | Qué hace |
|---|---|
| `npm run dev` | Servidor y web, con recarga al guardar |
| `npm test` | 37 pruebas del servidor. Recarga los datos de prueba antes y después |
| `npm run db:reiniciar` | Borra la base y vuelve a los datos de prueba |
| `npm run usuario:crear -- --email … --nombre … --cargo … --rol … --password …` | Crea un usuario |
| `npm run movil:instalar` y `npm run movil` | Instala e inicia la app con Expo |
| `npm run movil:revisar` | Revisa los tipos de la app |
