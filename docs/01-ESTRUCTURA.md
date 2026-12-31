# 01 · Estructura del código

```
atlas-benehor/
├── frontend/                    WEB
│   ├── index.html               Marco de la página y lista de archivos, en orden
│   ├── css/app.css              Colores, tipografía, capas y componentes
│   ├── data/                    Datos fijos: benehor, capex (costos), lotes, plano, dataroom
│   ├── fonts/                   Red Hat Display y Text (servidas aquí, sin depender de Google)
│   ├── img/                     Logos, fotos y escena/ (fondos por perfil)
│   └── js/
│       ├── nucleo/              Base común
│       │   ├── tema.js          Modo claro u oscuro
│       │   ├── plataforma.js    Conexión con el servidor (o modo sin servidor)
│       │   ├── utilidades.js    Formatos y fórmulas financieras
│       │   ├── base.js          Leer, guardar y borrar datos compartidos
│       │   ├── perfiles.js      Nombre y pantalla de inicio de cada perfil
│       │   ├── registro.js      mod(): cómo se declara un módulo
│       │   ├── componentes.js   Encabezado, cifras, tablas, barras, pestañas
│       │   ├── dialogos.js      Formularios y avisos
│       │   ├── navegacion.js    Menú, barra inferior y escena de fondo
│       │   ├── acceso.js        Pantalla de ingreso
│       │   ├── cuenta.js        Mi cuenta y cambio de contraseña
│       │   ├── notificaciones.js  Campana
│       │   └── inicio.js        Arranque
│       ├── datos/               demo.js (datos ficticios) y perfiles.js (usuarios de prueba)
│       └── modulos/             UN ARCHIVO POR PANTALLA
│           ├── direccion/       inicio, decisiones, residentes, galeria, asistente, reportes, usuarios
│           ├── territorio/      lotes (cálculos), plano, normativa, aereo
│           ├── comercial/       ventas, alquiler
│           ├── obra/            avance, tdr, dataroom, micontrato, fiscal, planillas
│           ├── finanzas/        costos, fase1, poa, fideicomiso, socios, conta
│           ├── servicios/       energia, agua, operacion, accesos
│           ├── clima/           carbono, empleo, riesgos, mrv
│           └── propietario/     miunidad
├── backend/                     SERVIDOR
│   ├── src/
│   │   ├── server.js            Arma la aplicación
│   │   ├── config.js            Variables de entorno
│   │   ├── rutas/               Una por tema: auth, colecciones, propietario, pagos, notificaciones, archivos, usuarios, datos-benehor
│   │   ├── reglas/              REGLAS DE NEGOCIO: comercial, propietarios, obra, finanzas, operacion, ambiente
│   │   ├── servicios/           Permisos, notificaciones, push, plan de pagos, catálogos, archivos, auditoría, tiempo real
│   │   ├── middleware/ y db/    Sesión y conexión a PostgreSQL
│   ├── scripts/                 migrar, sembrar, crear-usuario
│   └── test/                    acceso, perfiles, negocio, seguridad
├── database/
│   ├── migraciones/             001 territorio · 002 seguridad · 003 operación · 004 notificaciones
│   └── semillas/datos/          roles-y-modulos, permisos, usuarios-demo
├── movil/                       APP
│   ├── app/                     Pantallas (un archivo = una dirección)
│   │   ├── (auth)/ingresar
│   │   └── (app)/               (propietario) (obra) (comercial) (finanzas) (operacion) (impacto) (direccion) (cuenta)
│   └── src/                     api, datos, negocio, componentes, notificaciones, modulos.ts, sesion, tema
├── Dockerfile · docker-entrypoint.sh · railway.json · docker-compose.yml
└── .vscode/                     Tareas, depuración y extensiones
```

## Dónde se cambia cada cosa

| Quiero cambiar… | Web | App | Servidor |
|---|---|---|---|
| Colores y tipografía | `css/app.css` (`:root`) | `src/tema.ts` | |
| Una pantalla | `js/modulos/<grupo>/<modulo>.js` | `app/(app)/(<grupo>)/<pantalla>.tsx` | |
| Quién ve un módulo | `r` y `w` en `mod()` | lo toma del servidor | `roles-y-modulos.json` |
| Quién lee o escribe un dato | | | `permisos.json` |
| Una regla de negocio | el formulario del módulo | el formulario de la pantalla | `src/reglas/<tema>.js` |
| A quién se notifica | | | `src/servicios/notificaciones.js` |
| Pestañas de la app | | `src/modulos.ts` | |
| Servicios para propietarios y sus precios | `SRV` en `direccion/residentes.js` | lo toma del servidor | `src/servicios/catalogo.js` |
| Datos ficticios | `js/datos/demo.js` | | el mismo archivo |
| Usuarios de prueba | `js/datos/perfiles.js` | lo toma del servidor | `usuarios-demo.json` |
| Costos, puertas, presupuesto 1A, riesgos | `data/benehor.json`, `data/capex.json` | | los mismos archivos |
| Lotes y plano | `data/lotes.json`, `data/plano.json` | | los mismos archivos |
| Imágenes de fondo | `img/escena/` | `assets/escena/` | |

Tras cambiar un `.json` de `database/semillas/datos`, ejecute `npm run db:sembrar` (en Railway se aplica solo al redesplegar). `npm test` avisa si la web y el servidor dejan de coincidir en permisos, usuarios de prueba, servicios o canales.

## Agregar un módulo

1. **Web:** cree `js/modulos/<grupo>/<clave>.js` con `mod('clave', { g, n, i, r, w, html })` y súmelo a `index.html`.
2. **Permisos:** agregue el módulo y su acceso por perfil en `roles-y-modulos.json`.
3. **App:** cree la pantalla, regístrela en `src/modulos.ts` y en la lista `PANTALLAS` de `app/(app)/_layout.tsx`.

## Cómo viaja un dato

La web o la app guardan en `/api/db/<colección>/<id>`. El servidor comprueba el permiso, que el registro sea del usuario y las reglas; guarda, deja constancia en la auditoría, actualiza en vivo las pantallas web abiertas y notifica a quien corresponde. La app recibe el cambio con la notificación, al volver a abrirla o, con la pantalla abierta, en 20 segundos como máximo.

Pagos y servicios del propietario no van por ahí: tienen rutas propias, porque mueven dos registros a la vez (el pago y su cargo o cuota).

## Sistema visual

Cuadrícula de 8, escala tipográfica Red Hat, imagen a pantalla completa, vidrio en capas y luz según la hora de Belice. Los colores de la web y de la app son los mismos.

**Modo oscuro.** Sin elección guardada, web y app siguen al equipo. En la web se cambia con el botón de sol o luna de la barra superior (también en el ingreso); en la app, en **Más → Apariencia**. Se recuerda en cada equipo. En `app.css` cada color se define una vez con `light-dark(claro, oscuro)`.
