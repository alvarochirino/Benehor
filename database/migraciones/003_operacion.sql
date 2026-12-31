-- =====================================================================
-- 003 OPERACIÓN · lo que los usuarios registran cada día
--
-- Web y app leen y escriben estas tablas por /api/db/:coleccion.
-- «datos» guarda el documento completo que usa la interfaz; las demás
-- columnas se derivan de él (GENERATED) para consultar, indexar y
-- relacionar en SQL sin duplicar información. Nunca se escriben a mano.
-- Las reglas de negocio están en backend/src/reglas/; aquí quedan las que
-- deben cumplirse aunque alguien escriba directo en la base.
-- =====================================================================
CREATE SCHEMA operacion;

CREATE TABLE operacion.archivos (
  id             char(32) PRIMARY KEY,           -- identificador opaco
  nombre         text NOT NULL,
  tipo_contenido text NOT NULL,
  bytes          bigint NOT NULL CHECK (bytes > 0 AND bytes <= 20971520),
  sha256         char(64) NOT NULL,
  ruta           text NOT NULL,                  -- ubicación dentro de STORAGE_DIR
  privado        boolean NOT NULL DEFAULT false, -- comprobantes: solo por su ruta con permisos
  subido_por     text NOT NULL,
  subido_en      timestamptz NOT NULL DEFAULT now()
);

-- Estado comercial del lote. id = número de lote. Sin fila = disponible.
CREATE TABLE operacion.lotes (
  id             text PRIMARY KEY,
  datos          jsonb NOT NULL,
  numero         int GENERATED ALWAYS AS (id::int) STORED REFERENCES territorio.lotes(numero),
  estado         text GENERATED ALWAYS AS (datos->>'estado') STORED,
  comprador      text GENERATED ALWAYS AS (datos->>'comprador') STORED,
  producto       text GENERATED ALWAYS AS (datos->>'producto') STORED,
  precio         numeric GENERATED ALWAYS AS ((datos->>'precio')::numeric) STORED,
  modalidad      text GENERATED ALWAYS AS (datos->>'modo') STORED,
  inicial_pct    numeric GENERATED ALWAYS AS ((datos->>'inicial')::numeric) STORED,
  tasa_anual_pct numeric GENERATED ALWAYS AS ((datos->>'tasa')::numeric) STORED,
  cuotas         int GENERATED ALWAYS AS ((datos->>'nc')::numeric::int) STORED,
  cuotas_pagadas int GENERATED ALWAYS AS ((datos->>'pag')::numeric::int) STORED,
  tramo          text GENERATED ALWAYS AS (datos->>'fase') STORED,
  version        int NOT NULL DEFAULT 1,
  actualizado_en timestamptz NOT NULL DEFAULT now(),
  actualizado_por text,
  CHECK (datos->>'estado' IS NULL OR datos->>'estado' IN ('disponible','reservado','vendido','mora','bloqueado')),
  CHECK ((datos->>'modo') IS NULL OR datos->>'modo' IN ('credito','contado')),
  CHECK (COALESCE((datos->>'pag')::int,0) BETWEEN 0 AND COALESCE((datos->>'nc')::int,360))
);
CREATE INDEX ON operacion.lotes (estado);
COMMENT ON TABLE operacion.lotes IS 'Estado comercial del lote. id = número de lote. Sin fila = disponible.';

-- Agenda comercial de visitas al predio.
CREATE TABLE operacion.visitas (
  id             text PRIMARY KEY,
  datos          jsonb NOT NULL,
  interesado     text GENERATED ALWAYS AS (datos->>'nombre') STORED,
  fecha          text GENERATED ALWAYS AS (datos->>'f') STORED,
  hora           text GENERATED ALWAYS AS (datos->>'h') STORED,
  lote           int GENERATED ALWAYS AS ((datos->>'lote')::numeric::int) STORED,
  estado         text GENERATED ALWAYS AS (datos->>'estado') STORED,
  version        int NOT NULL DEFAULT 1,
  actualizado_en timestamptz NOT NULL DEFAULT now(),
  actualizado_por text,
  CHECK (datos->>'estado' IN ('Agendada','Realizada','Reservó','No asistió'))
);
CREATE INDEX ON operacion.visitas (fecha);
COMMENT ON TABLE operacion.visitas IS 'Agenda comercial de visitas al predio.';

-- Pool de renta: noches reservadas por lote.
CREATE TABLE operacion.reservas (
  id             text PRIMARY KEY,
  datos          jsonb NOT NULL,
  lote           int GENERATED ALWAYS AS ((datos->>'lote')::numeric::int) STORED REFERENCES territorio.lotes(numero),
  entrada        text GENERATED ALWAYS AS (datos->>'ini') STORED,
  salida         text GENERATED ALWAYS AS (datos->>'fin') STORED,
  canal          text GENERATED ALWAYS AS (datos->>'canal') STORED,
  tarifa         numeric GENERATED ALWAYS AS ((datos->>'tarifa')::numeric) STORED,
  version        int NOT NULL DEFAULT 1,
  actualizado_en timestamptz NOT NULL DEFAULT now(),
  actualizado_por text,
  CHECK (datos->>'fin' > datos->>'ini')
);
CREATE INDEX ON operacion.reservas (lote, entrada);
COMMENT ON TABLE operacion.reservas IS 'Pool de renta: noches reservadas por lote.';

-- Cargos por cobrar al propietario: condominio, consumos, servicios.
CREATE TABLE operacion.cargos (
  id             text PRIMARY KEY,
  datos          jsonb NOT NULL,
  lote           int GENERATED ALWAYS AS ((datos->>'lote')::numeric::int) STORED REFERENCES territorio.lotes(numero),
  concepto       text GENERATED ALWAYS AS (datos->>'con') STORED,
  monto          numeric GENERATED ALWAYS AS ((datos->>'m')::numeric) STORED,
  estado         text GENERATED ALWAYS AS (datos->>'est') STORED,
  version        int NOT NULL DEFAULT 1,
  actualizado_en timestamptz NOT NULL DEFAULT now(),
  actualizado_por text,
  CHECK (datos->>'est' IN ('Pendiente','En revisión','Pagado')),
  CHECK ((datos->>'m')::numeric > 0)
);
CREATE INDEX ON operacion.cargos (lote, estado);
COMMENT ON TABLE operacion.cargos IS 'Cargos por cobrar al propietario: condominio, consumos, servicios.';

-- Pagos declarados por el propietario. Solo cuentan cuando la administración los valida.
CREATE TABLE operacion.pagos (
  id             text PRIMARY KEY,
  datos          jsonb NOT NULL,
  lote           int GENERATED ALWAYS AS ((datos->>'lote')::numeric::int) STORED REFERENCES territorio.lotes(numero),
  cuota          int GENERATED ALWAYS AS ((datos->>'k')::numeric::int) STORED,
  monto          numeric GENERATED ALWAYS AS ((datos->>'m')::numeric) STORED,
  medio          text GENERATED ALWAYS AS (datos->>'medio') STORED,
  referencia     text GENERATED ALWAYS AS (datos->>'ref') STORED,
  estado         text GENERATED ALWAYS AS (datos->>'estado') STORED,
  recibo         text GENERATED ALWAYS AS (datos->>'recibo') STORED,
  version        int NOT NULL DEFAULT 1,
  actualizado_en timestamptz NOT NULL DEFAULT now(),
  actualizado_por text,
  CHECK (datos->>'estado' IN ('En revisión','Validado','Rechazado')),
  CHECK ((datos->>'m')::numeric > 0)
);
CREATE INDEX ON operacion.pagos (lote);
CREATE INDEX ON operacion.pagos (estado);
COMMENT ON TABLE operacion.pagos IS 'Pagos declarados por el propietario. Solo cuentan cuando la administración los valida.';

-- Servicios pedidos por el propietario.
CREATE TABLE operacion.solicitudes (
  id             text PRIMARY KEY,
  datos          jsonb NOT NULL,
  lote           int GENERATED ALWAYS AS ((datos->>'lote')::numeric::int) STORED REFERENCES territorio.lotes(numero),
  servicio       text GENERATED ALWAYS AS (datos->>'srv') STORED,
  estado         text GENERATED ALWAYS AS (datos->>'estado') STORED,
  version        int NOT NULL DEFAULT 1,
  actualizado_en timestamptz NOT NULL DEFAULT now(),
  actualizado_por text,
  CHECK (datos->>'estado' IN ('Solicitada','Programada','Completada','Cancelada'))
);
CREATE INDEX ON operacion.solicitudes (lote);
COMMENT ON TABLE operacion.solicitudes IS 'Servicios pedidos por el propietario.';

-- Comunicados de la administración a los propietarios.
CREATE TABLE operacion.avisos (
  id             text PRIMARY KEY,
  datos          jsonb NOT NULL,
  tipo           text GENERATED ALWAYS AS (datos->>'tipo') STORED,
  titulo         text GENERATED ALWAYS AS (datos->>'t') STORED,
  fecha          text GENERATED ALWAYS AS (datos->>'f') STORED,
  version        int NOT NULL DEFAULT 1,
  actualizado_en timestamptz NOT NULL DEFAULT now(),
  actualizado_por text,
  CHECK (datos->>'tipo' IN ('general','servicio','clima','pagos'))
);
CREATE INDEX ON operacion.avisos (fecha);
COMMENT ON TABLE operacion.avisos IS 'Comunicados de la administración a los propietarios.';

-- Avance de las condiciones de las puertas G1, G1-A y G2, y de carbono (K1…K7).
CREATE TABLE operacion.verif (
  id             text PRIMARY KEY,
  datos          jsonb NOT NULL,
  estado         text GENERATED ALWAYS AS (datos->>'estado') STORED,
  responsable    text GENERATED ALWAYS AS (datos->>'resp') STORED,
  limite         text GENERATED ALWAYS AS (datos->>'lim') STORED,
  version        int NOT NULL DEFAULT 1,
  actualizado_en timestamptz NOT NULL DEFAULT now(),
  actualizado_por text
);
CREATE INDEX ON operacion.verif (estado);
COMMENT ON TABLE operacion.verif IS 'Avance de las condiciones de las puertas G1, G1-A y G2, y de carbono (K1…K7).';

-- Avance de obra por paquete. id = P1, P2…
CREATE TABLE operacion.avance (
  id             text PRIMARY KEY,
  datos          jsonb NOT NULL,
  contratista    text GENERATED ALWAYS AS (datos->>'contratista') STORED,
  fisico_pct     numeric GENERATED ALWAYS AS ((datos->>'fis')::numeric) STORED,
  programado_pct numeric GENERATED ALWAYS AS ((datos->>'prog')::numeric) STORED,
  costo          numeric GENERATED ALWAYS AS ((datos->>'costo')::numeric) STORED,
  contrato       numeric GENERATED ALWAYS AS ((datos->>'contrato')::numeric) STORED,
  estado         text GENERATED ALWAYS AS (datos->>'estado') STORED,
  version        int NOT NULL DEFAULT 1,
  actualizado_en timestamptz NOT NULL DEFAULT now(),
  actualizado_por text,
  CHECK ((datos->>'fis')::numeric BETWEEN 0 AND 100),
  CHECK ((datos->>'prog')::numeric BETWEEN 0 AND 100)
);
CREATE INDEX ON operacion.avance (contratista);
COMMENT ON TABLE operacion.avance IS 'Avance de obra por paquete. id = P1, P2…';

-- Observaciones del fiscal de obra (no conformidades).
CREATE TABLE operacion.inspec (
  id             text PRIMARY KEY,
  datos          jsonb NOT NULL,
  paquete        text GENERATED ALWAYS AS (datos->>'paq') STORED,
  contratista    text GENERATED ALWAYS AS (datos->>'contratista') STORED,
  gravedad       text GENERATED ALWAYS AS (datos->>'sev') STORED,
  plazo          text GENERATED ALWAYS AS (datos->>'lim') STORED,
  estado         text GENERATED ALWAYS AS (datos->>'estado') STORED,
  version        int NOT NULL DEFAULT 1,
  actualizado_en timestamptz NOT NULL DEFAULT now(),
  actualizado_por text,
  CHECK (datos->>'sev' IN ('Menor','Mayor','Crítica')),
  CHECK (datos->>'estado' IN ('Abierta','Respondida','Cerrada'))
);
CREATE INDEX ON operacion.inspec (paquete, estado);
COMMENT ON TABLE operacion.inspec IS 'Observaciones del fiscal de obra (no conformidades).';

-- Planillas mensuales de empleo por paquete. id = P1-2026-11. Sin nombres de trabajadores.
CREATE TABLE operacion.empleos (
  id             text PRIMARY KEY,
  datos          jsonb NOT NULL,
  paquete        text GENERATED ALWAYS AS (datos->>'paq') STORED,
  contratista    text GENERATED ALWAYS AS (datos->>'contratista') STORED,
  periodo        text GENERATED ALWAYS AS (datos->>'per') STORED,
  personas       int GENERATED ALWAYS AS ((datos->>'tot')::numeric::int) STORED,
  de_sarteneja   int GENERATED ALWAYS AS ((datos->>'loc')::numeric::int) STORED,
  resto_corozal  int GENERATED ALWAYS AS ((datos->>'cor')::numeric::int) STORED,
  estado         text GENERATED ALWAYS AS (datos->>'estado') STORED,
  version        int NOT NULL DEFAULT 1,
  actualizado_en timestamptz NOT NULL DEFAULT now(),
  actualizado_por text,
  CHECK (datos->>'estado' IN ('Por validar','Validado','Observado'))
);
CREATE INDEX ON operacion.empleos (periodo);
COMMENT ON TABLE operacion.empleos IS 'Planillas mensuales de empleo por paquete. id = P1-2026-11. Sin nombres de trabajadores.';

-- Ofertas recibidas por paquete de obra.
CREATE TABLE operacion.cotiza (
  id             text PRIMARY KEY,
  datos          jsonb NOT NULL,
  paquete        text GENERATED ALWAYS AS (datos->>'paq') STORED,
  oferente       text GENERATED ALWAYS AS (datos->>'of') STORED,
  monto          numeric GENERATED ALWAYS AS ((datos->>'monto')::numeric) STORED,
  plazo_meses    int GENERATED ALWAYS AS ((datos->>'plazo')::numeric::int) STORED,
  version        int NOT NULL DEFAULT 1,
  actualizado_en timestamptz NOT NULL DEFAULT now(),
  actualizado_por text,
  CHECK ((datos->>'monto')::numeric > 0)
);
CREATE INDEX ON operacion.cotiza (paquete);
COMMENT ON TABLE operacion.cotiza IS 'Ofertas recibidas por paquete de obra.';

-- Movimientos del presupuesto de Fase 1A: compromiso, gasto y pago.
CREATE TABLE operacion.movs (
  id             text PRIMARY KEY,
  datos          jsonb NOT NULL,
  partida        text GENERATED ALWAYS AS (datos->>'p') STORED,
  tipo           text GENERATED ALWAYS AS (datos->>'t') STORED,
  monto          numeric GENERATED ALWAYS AS ((datos->>'m')::numeric) STORED,
  fecha          text GENERATED ALWAYS AS (datos->>'f') STORED,
  version        int NOT NULL DEFAULT 1,
  actualizado_en timestamptz NOT NULL DEFAULT now(),
  actualizado_por text,
  CHECK (datos->>'t' IN ('comp','gasto','pago')),
  CHECK ((datos->>'m')::numeric > 0)
);
CREATE INDEX ON operacion.movs (partida);
COMMENT ON TABLE operacion.movs IS 'Movimientos del presupuesto de Fase 1A: compromiso, gasto y pago.';

-- Solicitudes de desembolso del fideicomiso.
CREATE TABLE operacion.desemb (
  id             text PRIMARY KEY,
  datos          jsonb NOT NULL,
  cuenta         text GENERATED ALWAYS AS (datos->>'cta') STORED,
  beneficiario   text GENERATED ALWAYS AS (datos->>'ben') STORED,
  tipo           text GENERATED ALWAYS AS (datos->>'tipo') STORED,
  monto          numeric GENERATED ALWAYS AS ((datos->>'m')::numeric) STORED,
  estado         text GENERATED ALWAYS AS (datos->>'estado') STORED,
  version        int NOT NULL DEFAULT 1,
  actualizado_en timestamptz NOT NULL DEFAULT now(),
  actualizado_por text,
  CHECK (datos->>'estado' IN ('Solicitado','Observado','Aprobado','Pagado','Rechazado')),
  CHECK ((datos->>'m')::numeric > 0)
);
CREATE INDEX ON operacion.desemb (estado);
COMMENT ON TABLE operacion.desemb IS 'Solicitudes de desembolso del fideicomiso.';

-- Salida programada de socios y sus pagos por tramo.
CREATE TABLE operacion.salidas (
  id             text PRIMARY KEY,
  datos          jsonb NOT NULL,
  socio          text GENERATED ALWAYS AS (datos->>'nombre') STORED,
  unidades       numeric GENERATED ALWAYS AS ((datos->>'un')::numeric) STORED,
  verificado     boolean GENERATED ALWAYS AS ((datos->>'kyc')::boolean) STORED,
  version        int NOT NULL DEFAULT 1,
  actualizado_en timestamptz NOT NULL DEFAULT now(),
  actualizado_por text,
  CHECK ((datos->>'un')::numeric > 0)
);
COMMENT ON TABLE operacion.salidas IS 'Salida programada de socios y sus pagos por tramo.';

-- Calificación vigente de cada riesgo. id = R01…
CREATE TABLE operacion.riesgos (
  id             text PRIMARY KEY,
  datos          jsonb NOT NULL,
  probabilidad   int GENERATED ALWAYS AS ((datos->>'p')::numeric::int) STORED,
  impacto        int GENERATED ALWAYS AS ((datos->>'i')::numeric::int) STORED,
  estado         text GENERATED ALWAYS AS (datos->>'estado') STORED,
  version        int NOT NULL DEFAULT 1,
  actualizado_en timestamptz NOT NULL DEFAULT now(),
  actualizado_por text
);
COMMENT ON TABLE operacion.riesgos IS 'Calificación vigente de cada riesgo. id = R01…';

-- Plan de mantenimiento.
CREATE TABLE operacion.tareas (
  id             text PRIMARY KEY,
  datos          jsonb NOT NULL,
  tarea          text GENERATED ALWAYS AS (datos->>'t') STORED,
  servicio       text GENERATED ALWAYS AS (datos->>'s') STORED,
  fecha          text GENERATED ALWAYS AS (datos->>'f') STORED,
  estado         text GENERATED ALWAYS AS (datos->>'estado') STORED,
  version        int NOT NULL DEFAULT 1,
  actualizado_en timestamptz NOT NULL DEFAULT now(),
  actualizado_por text
);
CREATE INDEX ON operacion.tareas (fecha);
COMMENT ON TABLE operacion.tareas IS 'Plan de mantenimiento.';

-- Portería: ingresos, salidas y novedades.
CREATE TABLE operacion.accesos (
  id             text PRIMARY KEY,
  datos          jsonb NOT NULL,
  tipo           text GENERATED ALWAYS AS (datos->>'tipo') STORED,
  nombre         text GENERATED ALWAYS AS (datos->>'nombre') STORED,
  placa          text GENERATED ALWAYS AS (datos->>'placa') STORED,
  destino        text GENERATED ALWAYS AS (datos->>'dest') STORED,
  entrada        text GENERATED ALWAYS AS (datos->>'ent') STORED,
  salida         text GENERATED ALWAYS AS (datos->>'sal') STORED,
  version        int NOT NULL DEFAULT 1,
  actualizado_en timestamptz NOT NULL DEFAULT now(),
  actualizado_por text
);
CREATE INDEX ON operacion.accesos (entrada);
COMMENT ON TABLE operacion.accesos IS 'Portería: ingresos, salidas y novedades.';

-- Pruebas ambientales y de obra con huella SHA-256.
CREATE TABLE operacion.evidencias (
  id             text PRIMARY KEY,
  datos          jsonb NOT NULL,
  indicador      text GENERATED ALWAYS AS (datos->>'ind') STORED,
  sha256         text GENERATED ALWAYS AS (datos->>'sha') STORED,
  estado         text GENERATED ALWAYS AS (datos->>'estado') STORED,
  version        int NOT NULL DEFAULT 1,
  actualizado_en timestamptz NOT NULL DEFAULT now(),
  actualizado_por text,
  CHECK (datos->>'estado' IN ('Cargada','Verificada','Observada'))
);
COMMENT ON TABLE operacion.evidencias IS 'Pruebas ambientales y de obra con huella SHA-256.';

-- Mediciones ambientales mensuales. id = sol-2026-11.
CREATE TABLE operacion.mrv (
  id             text PRIMARY KEY,
  datos          jsonb NOT NULL,
  indicador      text GENERATED ALWAYS AS (datos->>'ind') STORED,
  periodo        text GENERATED ALWAYS AS (datos->>'per') STORED,
  valor          numeric GENERATED ALWAYS AS ((datos->>'v')::numeric) STORED,
  evidencia      text GENERATED ALWAYS AS (datos->>'ev') STORED,
  version        int NOT NULL DEFAULT 1,
  actualizado_en timestamptz NOT NULL DEFAULT now(),
  actualizado_por text,
  CHECK ((datos->>'v')::numeric >= 0)
);
CREATE INDEX ON operacion.mrv (indicador, periodo);
COMMENT ON TABLE operacion.mrv IS 'Mediciones ambientales mensuales. id = sol-2026-11.';

-- Registro legible de cambios para la pantalla «Usuarios y bitácora».
CREATE TABLE operacion.bitacora (
  id             text PRIMARY KEY,
  datos          jsonb NOT NULL,
  texto          text GENERATED ALWAYS AS (datos->>'t') STORED,
  momento        text GENERATED ALWAYS AS (datos->>'f') STORED,
  autor          text GENERATED ALWAYS AS (datos->>'por') STORED,
  version        int NOT NULL DEFAULT 1,
  actualizado_en timestamptz NOT NULL DEFAULT now(),
  actualizado_por text
);
CREATE INDEX ON operacion.bitacora (momento);
COMMENT ON TABLE operacion.bitacora IS 'Registro legible de cambios para la pantalla «Usuarios y bitácora».';

-- Reglas que no dependen del servidor -----------------------------------
-- Un solo pago de cuotas en revisión por lote
CREATE UNIQUE INDEX pagos_cuota_en_revision ON operacion.pagos (lote) WHERE cuota IS NOT NULL AND estado = 'En revisión';
-- Un recibo no se repite
CREATE UNIQUE INDEX pagos_recibo ON operacion.pagos (recibo) WHERE recibo IS NOT NULL;
-- Un vehículo no puede figurar dos veces dentro del predio
CREATE UNIQUE INDEX accesos_placa_dentro ON operacion.accesos (placa) WHERE salida IS NULL AND placa <> '';
-- El mismo archivo no se carga dos veces como evidencia
CREATE UNIQUE INDEX evidencias_sha ON operacion.evidencias (sha256) WHERE sha256 IS NOT NULL;

-- Vistas para reportes y herramientas externas ---------------------------
CREATE VIEW operacion.v_inventario AS
SELECT t.numero, t.sector, s.nombre AS uso, t.acres, t.precio_lista,
       COALESCE(o.estado, 'disponible') AS estado, o.comprador, o.precio AS precio_pactado, o.cuotas_pagadas, o.cuotas, o.tramo
FROM territorio.lotes t JOIN territorio.sectores s ON s.codigo = t.sector
LEFT JOIN operacion.lotes o ON o.numero = t.numero;

CREATE VIEW operacion.v_presupuesto_1a AS
SELECT partida, COALESCE(sum(monto) FILTER (WHERE tipo = 'comp'), 0)  AS comprometido,
       COALESCE(sum(monto) FILTER (WHERE tipo = 'gasto'), 0) AS gastado,
       COALESCE(sum(monto) FILTER (WHERE tipo = 'pago'), 0)  AS pagado
FROM operacion.movs GROUP BY partida;

CREATE VIEW operacion.v_empleo_mensual AS
SELECT periodo, sum(personas) AS personas, sum(de_sarteneja) AS de_sarteneja, sum(resto_corozal) AS resto_corozal
FROM operacion.empleos WHERE estado = 'Validado' GROUP BY periodo;
