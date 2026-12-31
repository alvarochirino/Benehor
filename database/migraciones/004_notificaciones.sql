-- =====================================================================
-- 004 NOTIFICACIONES · avisos dentro de la web y la app, y push a teléfonos
-- =====================================================================
CREATE SCHEMA notificacion;

-- Teléfonos con sesión abierta. Un teléfono pertenece a una sola cuenta.
CREATE TABLE notificacion.dispositivos (
  token          text PRIMARY KEY CHECK (token ~ '^Expo(nent)?PushToken\[.+\]$'),
  usuario_id     uuid NOT NULL REFERENCES seguridad.usuarios(id) ON DELETE CASCADE,
  plataforma     text NOT NULL CHECK (plataforma IN ('ios','android')),
  registrado_en  timestamptz NOT NULL DEFAULT now(),
  actualizado_en timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX ON notificacion.dispositivos (usuario_id);

-- Bandeja de cada usuario: la misma en la web y en la app
CREATE TABLE notificacion.mensajes (
  id             bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  usuario_id     uuid NOT NULL REFERENCES seguridad.usuarios(id) ON DELETE CASCADE,
  tipo           text NOT NULL,                  -- pago_declarado, avance_informado…
  titulo         text NOT NULL,
  cuerpo         text NOT NULL,
  modulo         text,                           -- pantalla que abre al tocarla
  canal          text NOT NULL DEFAULT 'avisos', -- canal de Android
  creada_en      timestamptz NOT NULL DEFAULT now(),
  leida_en       timestamptz
);
CREATE INDEX ON notificacion.mensajes (usuario_id, creada_en DESC);
CREATE INDEX mensajes_sin_leer ON notificacion.mensajes (usuario_id) WHERE leida_en IS NULL;
