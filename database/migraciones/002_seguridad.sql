-- =====================================================================
-- 002 SEGURIDAD · usuarios, perfiles, permisos, sesiones y auditoría
-- Los 13 perfiles y sus permisos se cargan desde database/semillas/datos/
-- (roles-y-modulos.json y permisos.json).
-- =====================================================================
CREATE EXTENSION IF NOT EXISTS pgcrypto;         -- gen_random_uuid()
CREATE SCHEMA seguridad;

CREATE TABLE seguridad.roles (
  codigo         text PRIMARY KEY CHECK (codigo IN
    ('admin','operativo','contratista','fiscal','comercial','prop','portero','inversor','filantropo','ambiental','tecnico','fiduciario','socio')),
  nombre         text NOT NULL,
  descripcion    text NOT NULL,
  inicio         text NOT NULL,                  -- módulo que abre al ingresar
  orden          int  NOT NULL
);

CREATE TABLE seguridad.modulos (
  codigo         text PRIMARY KEY,               -- inicio, plano, ventas, avance…
  nombre         text NOT NULL,
  grupo          text NOT NULL,                  -- grupo del menú lateral
  orden          int  NOT NULL
);

-- Qué pantallas ve cada perfil. L = solo lectura · E = lectura y edición
CREATE TABLE seguridad.rol_modulos (
  rol            text NOT NULL REFERENCES seguridad.roles(codigo) ON DELETE CASCADE,
  modulo         text NOT NULL REFERENCES seguridad.modulos(codigo) ON DELETE CASCADE,
  acceso         char(1) NOT NULL CHECK (acceso IN ('L','E')),
  PRIMARY KEY (rol, modulo)
);

-- Qué datos lee y escribe cada perfil en /api/db/:coleccion
CREATE TABLE seguridad.permisos_coleccion (
  coleccion      text NOT NULL,
  rol            text NOT NULL REFERENCES seguridad.roles(codigo) ON DELETE CASCADE,
  lectura        boolean NOT NULL DEFAULT false,
  escritura      boolean NOT NULL DEFAULT false,
  PRIMARY KEY (coleccion, rol)
);

CREATE TABLE seguridad.capacidades_rol (
  rol            text NOT NULL REFERENCES seguridad.roles(codigo) ON DELETE CASCADE,
  capacidad      text NOT NULL CHECK (capacidad IN ('archivos','usuarios','auditoria')),
  PRIMARY KEY (rol, capacidad)
);

CREATE TABLE seguridad.usuarios (
  id                uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  email             text NOT NULL UNIQUE CHECK (email = lower(email)),
  hash_contrasena   text NOT NULL,               -- bcrypt, costo 12
  nombre            text NOT NULL,
  cargo             text NOT NULL,
  rol               text NOT NULL REFERENCES seguridad.roles(codigo),
  iniciales         varchar(3) NOT NULL,
  color             varchar(7) NOT NULL CHECK (color ~ '^#[0-9A-Fa-f]{6}$'),
  lote              int REFERENCES territorio.lotes(numero),   -- obligatorio en propietarios
  activo            boolean NOT NULL DEFAULT true,
  mostrar_en_acceso boolean NOT NULL DEFAULT false,            -- tarjeta de prueba en la pantalla de acceso
  orden_acceso      int NOT NULL DEFAULT 100,
  intentos_fallidos int NOT NULL DEFAULT 0,
  bloqueado_hasta   timestamptz,
  ultimo_ingreso    timestamptz,
  creado_en         timestamptz NOT NULL DEFAULT now(),
  actualizado_en    timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT propietario_con_lote CHECK (rol <> 'prop' OR lote IS NOT NULL)
);
CREATE INDEX ON seguridad.usuarios (rol) WHERE activo;

CREATE TABLE seguridad.sesiones (
  jti            uuid PRIMARY KEY,
  usuario_id     uuid NOT NULL REFERENCES seguridad.usuarios(id) ON DELETE CASCADE,
  emitida_en     timestamptz NOT NULL DEFAULT now(),
  expira_en      timestamptz NOT NULL,
  revocada_en    timestamptz,
  ip             inet,
  agente         text
);
CREATE INDEX ON seguridad.sesiones (usuario_id);

CREATE TABLE seguridad.auditoria (
  id             bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  ocurrido_en    timestamptz NOT NULL DEFAULT now(),
  usuario_email  text,
  accion         text NOT NULL,                  -- ingresar, crear, actualizar, eliminar, validar_pago…
  entidad        text NOT NULL,                  -- colección o tabla
  entidad_id     text,
  antes          jsonb,
  despues        jsonb,
  ip             inet
);
CREATE INDEX ON seguridad.auditoria (entidad, entidad_id);
CREATE INDEX ON seguridad.auditoria (ocurrido_en DESC);

CREATE FUNCTION seguridad.tocar_actualizado() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN NEW.actualizado_en := now(); RETURN NEW; END $$;
CREATE TRIGGER usuarios_actualizado BEFORE UPDATE ON seguridad.usuarios
  FOR EACH ROW EXECUTE FUNCTION seguridad.tocar_actualizado();
