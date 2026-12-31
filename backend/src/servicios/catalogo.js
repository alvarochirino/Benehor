// Catálogos que comparten la web y la app. La web los tiene en frontend/js/modulos (SRV, CAN y MED).
export const MEDIOS_PAGO = ['Transferencia', 'Wire', 'Zelle', 'PayPal'];

/** Precios de ejemplo heredados de Atlas, por confirmar por la administración. */
export const SERVICIOS = [
  { nombre: 'Limpieza de la vivienda', precio: 40, unidad: 'día' },
  { nombre: 'Mantenimiento preventivo', precio: 75, unidad: 'día' },
  { nombre: 'Limpieza de piscina', precio: 30, unidad: 'día' },
  { nombre: 'Jardinería', precio: 35, unidad: 'día' },
  { nombre: 'Muelle y embarcación', precio: 60, unidad: 'día' },
  { nombre: 'Traslado al aeródromo o a Corozal', precio: 55, unidad: 'viaje' },
  { nombre: 'Internet', precio: 65, unidad: 'mes' }
];

/** Canales de renta y su comisión (%). */
export const CANALES = {
  directo: ['Web directa', 3],
  booking: ['Booking', 15],
  airbnb: ['Airbnb', 15],
  expedia: ['Expedia / Vrbo', 18],
  google: ['Google Hotel Ads', 8]
};
/** Supuestos del simulador de renta: gestión del operador (%) y limpieza por reserva (US$). */
export const RENTA = { gestion: 20, limpieza: 55 };
