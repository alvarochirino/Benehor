/* Usuarios de prueba para la versión sin servidor. Son públicos: no protegen nada.
 * Con servidor se usan los de la base (seguridad.usuarios). Mantener igual a database/semillas/datos/usuarios-demo.json. */
const PERFILES = [
  {
    email: 'super@benehor.test',
    pass: 'Benehor2026',
    nombre: 'Álvaro Chirino',
    cargo: 'Super usuario',
    rol: 'admin',
    ini: 'AC',
    color: '#053B3F',
    desc: 'Todo el sistema y los usuarios'
  },
  {
    email: 'administracion@benehor.test',
    pass: 'Benehor2026',
    nombre: 'Administración de ejemplo',
    cargo: 'Administración',
    rol: 'operativo',
    ini: 'AD',
    color: '#0B7F79',
    desc: 'Obra, servicios y permisos'
  },
  {
    email: 'contratista@benehor.test',
    pass: 'Benehor2026',
    nombre: 'Constructora de ejemplo',
    cargo: 'Contratista',
    rol: 'contratista',
    ini: 'CO',
    color: '#9C4A12',
    desc: 'Su contrato, avance y planillas'
  },
  {
    email: 'fiscal@benehor.test',
    pass: 'Benehor2026',
    nombre: 'Fiscal de ejemplo',
    cargo: 'Fiscal de obra',
    rol: 'fiscal',
    ini: 'FO',
    color: '#7A3E9D',
    desc: 'Certifica avance y calidad'
  },
  {
    email: 'comercial@benehor.test',
    pass: 'Benehor2026',
    nombre: 'Comercial de ejemplo',
    cargo: 'Comercial',
    rol: 'comercial',
    ini: 'CM',
    color: '#C8451D',
    desc: 'Lotes, reservas, visitas y renta'
  },
  {
    email: 'propietario@benehor.test',
    pass: 'Benehor2026',
    nombre: 'María Delgado',
    cargo: 'Propietaria',
    rol: 'prop',
    ini: 'MD',
    color: '#B0355B',
    desc: 'Su lote, pagos y servicios',
    lote: 79
  },
  {
    email: 'portero@benehor.test',
    pass: 'Benehor2026',
    nombre: 'Portería de ejemplo',
    cargo: 'Portero',
    rol: 'portero',
    ini: 'PO',
    color: '#4B6668',
    desc: 'Ingresos, salidas y visitas'
  },
  {
    email: 'inversor@benehor.test',
    pass: 'Benehor2026',
    nombre: 'Comité de inversión de ejemplo',
    cargo: 'Inversor',
    rol: 'inversor',
    ini: 'IN',
    color: '#1D7A45',
    desc: 'Costos, avance y riesgos'
  },
  {
    email: 'filantropo@benehor.test',
    pass: 'Benehor2026',
    nombre: 'Fundación de ejemplo',
    cargo: 'Filántropo',
    rol: 'filantropo',
    ini: 'FI',
    color: '#8F5D00',
    desc: 'Empleo y capacitación'
  },
  {
    email: 'ambiental@benehor.test',
    pass: 'Benehor2026',
    nombre: 'Consultora ambiental de ejemplo',
    cargo: 'Consultor ambiental',
    rol: 'ambiental',
    ini: 'CA',
    color: '#2F6B2F',
    desc: 'Monitoreo MRV y evidencias'
  },
  {
    email: 'tecnico@benehor.test',
    pass: 'Benehor2026',
    nombre: 'Consultoría técnica de ejemplo',
    cargo: 'Consultor técnico',
    rol: 'tecnico',
    ini: 'CT',
    color: '#3C6799',
    desc: 'Territorio, normativa y TDR'
  },
  {
    email: 'fiduciario@benehor.test',
    pass: 'Benehor2026',
    nombre: 'Fiduciario de ejemplo',
    cargo: 'Fiduciario',
    rol: 'fiduciario',
    ini: 'FD',
    color: '#5B4B8A',
    desc: 'Cuentas y desembolsos'
  },
  {
    email: 'socio@benehor.test',
    pass: 'Benehor2026',
    nombre: 'Socio de ejemplo A',
    cargo: 'Socio saliente',
    rol: 'socio',
    ini: 'SO',
    color: '#6B7378',
    desc: 'Su salida programada'
  }
];
