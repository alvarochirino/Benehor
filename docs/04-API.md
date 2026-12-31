# 04 · API

Base: `/api`. Sesión: cabecera `Authorization: Bearer <token>` (en la dirección, `?token=`, solo para `/db/_stream`). Errores: `{ "codigo", "mensaje" }`, con el mensaje listo para mostrar. En VS Code, `api.http` trae ejemplos para la extensión REST Client.

| Código | Cuándo |
|---|---|
| 400 | Falta un dato o tiene mal formato |
| 401 | Sin sesión o vencida |
| 403 | El perfil no puede, o el registro no es suyo |
| 404 | No existe |
| 409 | Ya se hizo (pago ya validado, correo repetido) |
| 422 | Una regla de negocio lo impide |
| 423 | Cuenta bloqueada o inactiva |

## Acceso

| Ruta | Qué hace |
|---|---|
| `GET /salud` | Estado del servidor y de la base (la usa Railway) |
| `GET /auth/perfiles` | Usuarios de prueba. Vacío si `DEMO_MODE=false` |
| `POST /auth/ingresar` | `{ email, password, dispositivo?: "movil" }` → `{ token, usuario, permisos }` |
| `GET /auth/yo` · `POST /auth/salir` | Sesión actual · cerrar |
| `POST /auth/cambiar-contrasena` | `{ actual, nueva }` |

## Datos compartidos

| Ruta | Qué hace |
|---|---|
| `GET /db/:coleccion` · `GET /db/:coleccion/:id` | Leer lo que el perfil puede ver |
| `PUT /db/:coleccion/:id` | Crear o reemplazar |
| `PATCH /db/:coleccion/:id` | Cambiar algunos campos |
| `DELETE /db/:coleccion/:id` | Borrar. No se borran pagos, accesos, avance, empleos, observaciones, desembolsos, salidas, lotes ni bitácora |
| `GET /db/_stream?cols=a,b&token=…` | Cambios en vivo (`cambio`) y notificaciones (`aviso`), por Server-Sent Events |
| `GET /data/:archivo.json` | Datos fijos, recortados según el perfil |

Colecciones: ver [02](02-BASE-DE-DATOS.md#diccionario).

## Propietario y pagos

| Ruta | Quién | Qué hace |
|---|---|---|
| `GET /propietario/resumen` | Propietario | Lote, plan, cargos, pagos, solicitudes, avisos y catálogo |
| `GET /propietario/renta` | Propietario | Reservas de su villa y neto estimado |
| `POST /propietario/pagos` | Propietario | Formulario con `cargo` (o nada, para la siguiente cuota), `medio`, `ref`, `f`, `comprobante`. El monto lo calcula el servidor |
| `POST /propietario/solicitudes` | Propietario | `{ srv, cant, f, nota }`: crea la solicitud y su cargo |
| `POST /propietario/solicitudes/:id/cancelar` | Propietario | Solo si sigue «Solicitada» y sin pago |
| `POST /pagos/:id/validar` | Super usuario | Marca el cargo pagado o avanza una cuota, y emite el recibo |
| `POST /pagos/:id/rechazar` | Super usuario | `{ motivo }`: devuelve el cargo a «Pendiente» |
| `GET /pagos/:id/comprobante` | Super usuario y administración | Archivo privado |

El super usuario puede usar las rutas de propietario con `?lote=79`.

## Notificaciones, archivos y usuarios

| Ruta | Qué hace |
|---|---|
| `GET /notificaciones` · `POST /notificaciones/leidas` | Bandeja |
| `POST /notificaciones/dispositivos` · `/dispositivos/baja` | Registrar o quitar un teléfono (lo hace la app) |
| `POST /notificaciones/prueba` | Notificación de prueba a los teléfonos propios |
| `GET /notificaciones/push` | Diagnóstico de envíos. Super usuario |
| `POST /archivos` | Subir foto o PDF (20 MB). Devuelve la huella SHA-256 |
| `GET`, `POST /usuarios` · `PATCH /usuarios/:id` | Administrar usuarios. Super usuario |
| `POST /usuarios/:id/cerrar-sesiones` | Cierra las sesiones web y móviles de esa persona. Super usuario |
| `GET /usuarios/auditoria` | Últimos cambios. Super usuario |
