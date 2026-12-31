# 02 · Base de datos

PostgreSQL 16. Cuatro esquemas, cuatro migraciones (`database/migraciones/`), aplicadas en orden por `npm run db:migrar`.

| Esquema | Migración | Contenido |
|---|---|---|
| `territorio` | 001 | 8 sectores y 208 lotes del plano (catálogo fijo) |
| `seguridad` | 002 | Perfiles, pantallas, permisos, usuarios, sesiones y auditoría |
| `operacion` | 003 | Lo que se registra cada día: 21 tablas compartidas por la web y la app, y los archivos |
| `notificacion` | 004 | Teléfonos y bandeja de mensajes |

```mermaid
erDiagram
  SECTORES ||--o{ LOTES_PLANO : contiene
  LOTES_PLANO ||--o| LOTES : "estado de venta"
  LOTES_PLANO ||--o{ USUARIOS : "propietario de"
  LOTES_PLANO ||--o{ CARGOS : genera
  LOTES_PLANO ||--o{ PAGOS : recibe
  LOTES_PLANO ||--o{ SOLICITUDES : pide
  LOTES_PLANO ||--o{ RESERVAS : renta
  CARGOS |o--o| PAGOS : "se paga con"
  AVANCE ||--o{ INSPEC : observaciones
  AVANCE ||--o{ EMPLEOS : planillas
  AVANCE ||--o{ COTIZA : ofertas
  EVIDENCIAS ||--o{ MRV : respalda
  ROLES ||--o{ USUARIOS : tiene
  USUARIOS ||--o{ MENSAJES : recibe
  USUARIOS ||--o{ DISPOSITIVOS : usa
```

## Cómo guardan los datos las tablas de `operacion`

Cada fila tiene `id`, `datos` (el documento JSON que usan la web y la app), `version`, `actualizado_en` y `actualizado_por`. Además hay columnas legibles, como `comprador` o `monto`, que PostgreSQL **deriva sola** de `datos` (`GENERATED ALWAYS AS … STORED`). Sirven para consultar en SQL, indexar y relacionar; no se escriben a mano.

```sql
SELECT numero, comprador, precio, cuotas_pagadas FROM operacion.lotes WHERE estado = 'mora';
SELECT * FROM operacion.v_inventario WHERE estado = 'disponible' AND sector = 'S3';
```

Vistas: `v_inventario` (208 lotes con su venta), `v_presupuesto_1a`, `v_empleo_mensual`.

## Diccionario

| Tabla | Qué guarda | Columnas derivadas (campo en `datos`) |
|---|---|---|
| `lotes` | Estado comercial del lote. id = número de lote. Sin fila = disponible. | numero (`id`), estado (`estado`), comprador (`comprador`), producto (`producto`), precio (`precio`), modalidad (`modo`), inicial_pct (`inicial`), tasa_anual_pct (`tasa`), cuotas (`nc`), cuotas_pagadas (`pag`), tramo (`fase`) |
| `visitas` | Agenda comercial de visitas al predio. | interesado (`nombre`), fecha (`f`), hora (`h`), lote (`lote`), estado (`estado`) |
| `reservas` | Pool de renta: noches reservadas por lote. | lote (`lote`), entrada (`ini`), salida (`fin`), canal (`canal`), tarifa (`tarifa`) |
| `cargos` | Cargos por cobrar al propietario: condominio, consumos, servicios. | lote (`lote`), concepto (`con`), monto (`m`), estado (`est`) |
| `pagos` | Pagos declarados por el propietario. Solo cuentan cuando la administración los valida. | lote (`lote`), cuota (`k`), monto (`m`), medio (`medio`), referencia (`ref`), estado (`estado`), recibo (`recibo`) |
| `solicitudes` | Servicios pedidos por el propietario. | lote (`lote`), servicio (`srv`), estado (`estado`) |
| `avisos` | Comunicados de la administración a los propietarios. | tipo (`tipo`), titulo (`t`), fecha (`f`) |
| `verif` | Avance de las condiciones de las puertas G1, G1-A y G2, y de carbono (K1…K7). | estado (`estado`), responsable (`resp`), limite (`lim`) |
| `avance` | Avance de obra por paquete. id = P1, P2… | contratista (`contratista`), fisico_pct (`fis`), programado_pct (`prog`), costo (`costo`), contrato (`contrato`), estado (`estado`) |
| `inspec` | Observaciones del fiscal de obra (no conformidades). | paquete (`paq`), contratista (`contratista`), gravedad (`sev`), plazo (`lim`), estado (`estado`) |
| `empleos` | Planillas mensuales de empleo por paquete. id = P1-2026-11. Sin nombres de trabajadores. | paquete (`paq`), contratista (`contratista`), periodo (`per`), personas (`tot`), de_sarteneja (`loc`), resto_corozal (`cor`), estado (`estado`) |
| `cotiza` | Ofertas recibidas por paquete de obra. | paquete (`paq`), oferente (`of`), monto (`monto`), plazo_meses (`plazo`) |
| `movs` | Movimientos del presupuesto de Fase 1A: compromiso, gasto y pago. | partida (`p`), tipo (`t`), monto (`m`), fecha (`f`) |
| `desemb` | Solicitudes de desembolso del fideicomiso. | cuenta (`cta`), beneficiario (`ben`), tipo (`tipo`), monto (`m`), estado (`estado`) |
| `salidas` | Salida programada de socios y sus pagos por tramo. | socio (`nombre`), unidades (`un`), verificado (`kyc`) |
| `riesgos` | Calificación vigente de cada riesgo. id = R01… | probabilidad (`p`), impacto (`i`), estado (`estado`) |
| `tareas` | Plan de mantenimiento. | tarea (`t`), servicio (`s`), fecha (`f`), estado (`estado`) |
| `accesos` | Portería: ingresos, salidas y novedades. | tipo (`tipo`), nombre (`nombre`), placa (`placa`), destino (`dest`), entrada (`ent`), salida (`sal`) |
| `evidencias` | Pruebas ambientales y de obra con huella SHA-256. | indicador (`ind`), sha256 (`sha`), estado (`estado`) |
| `mrv` | Mediciones ambientales mensuales. id = sol-2026-11. | indicador (`ind`), periodo (`per`), valor (`v`), evidencia (`ev`) |
| `bitacora` | Registro legible de cambios para la pantalla «Usuarios y bitácora». | texto (`t`), momento (`f`), autor (`por`) |

Entre paréntesis, el nombre del campo dentro de `datos`.

## Datos iniciales

| Comando | Qué carga |
|---|---|
| `npm run db:sembrar` | Catálogo, permisos, **los datos ficticios del prototipo** (122 registros) y los 13 usuarios de prueba. Reemplaza lo que haya |
| `npm run db:sembrar -- --si-vacia` | Lo mismo, solo si aún no hay usuarios |
| `npm run db:sembrar -- --produccion` | Catálogo, permisos y el super usuario de `ADMIN_EMAIL`. Sin datos ficticios. No toca lo registrado |
| `npm run db:reiniciar` | Borra todo, migra y siembra la prueba. No funciona con `NODE_ENV=production` |

Los datos ficticios están en un solo archivo, `frontend/js/datos/demo.js`. De ahí salen el botón «Ver con ejemplo» y la base de prueba. Las fechas se calculan respecto de hoy.

## Cambiar la base

1. Agregue `database/migraciones/005_<descripcion>.sql`. No edite una migración que ya aplicó en Railway.
2. Colección nueva: cree la tabla con la misma forma, súmela a `COLECCIONES` (`backend/src/servicios/permisos.js`), a `COL` (`frontend/js/nucleo/base.js`), a `Colecciones` (`movil/src/api/tipos.ts`) y a `permisos.json`.
3. Dato nuevo en una colección existente: basta guardarlo en el documento. Agregue la columna derivada solo si la va a consultar en SQL.
