-- =====================================================================
-- 001 TERRITORIO · catálogo fijo del plano maestro de Benehor
-- 8 sectores y 208 lotes georreferenciados (UTM 16N). No guarda ventas:
-- el estado comercial de cada lote vive en operacion.lotes.
-- Se carga desde frontend/data/{benehor,lotes}.json con `npm run db:sembrar`.
-- =====================================================================
CREATE SCHEMA territorio;

CREATE TABLE territorio.sectores (
  codigo         text PRIMARY KEY,               -- S1 … S8
  nombre         text NOT NULL,                  -- Hotelería, Villas de lujo…
  uso            text NOT NULL,
  acres          numeric NOT NULL,
  desarrolla     text,                           -- Benehor o franquicia
  usd_por_pie2   numeric,                        -- precio de lista 2021; NULL = a negociar
  color          varchar(7) NOT NULL
);

CREATE TABLE territorio.lotes (
  numero         int PRIMARY KEY CHECK (numero BETWEEN 1 AND 208),
  sector         text NOT NULL REFERENCES territorio.sectores(codigo),
  acres          numeric NOT NULL CHECK (acres > 0),
  este_utm       numeric NOT NULL,
  norte_utm      numeric NOT NULL,
  precio_lista   numeric                         -- acres × 43.560 × US$/pie², redondeado a 50
);
CREATE INDEX ON territorio.lotes (sector);

COMMENT ON TABLE territorio.lotes IS 'Catálogo de los 208 lotes del plano. El lindero digitalizado no reemplaza el replanteo topográfico.';
