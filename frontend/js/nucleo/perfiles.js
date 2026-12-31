/* Perfiles: nombre, descripción, pantalla de entrada y firma. */
const ROLES = {
  admin: { n: 'Super usuario', d: 'Todo el sistema' },
  operativo: { n: 'Administración', d: 'Obra, servicios y permisos' },
  contratista: { n: 'Contratista', d: 'Su contrato, avance y planillas' },
  fiscal: { n: 'Fiscal de obra', d: 'Certifica avance y calidad' },
  comercial: { n: 'Comercial', d: 'Lotes, reservas, visitas y renta' },
  portero: { n: 'Portero', d: 'Ingresos, salidas y visitas' },
  filantropo: { n: 'Filántropo', d: 'Empleo y capacitación' },
  ambiental: { n: 'Consultor ambiental', d: 'Monitoreo MRV y evidencias' },
  tecnico: { n: 'Consultor técnico', d: 'Territorio, normativa y TDR' },
  inversor: { n: 'Inversor o banco', d: 'Lectura de costos, avance y riesgos' },
  fiduciario: { n: 'Fiduciario', d: 'Cuentas, desembolsos y salida de socios' },
  socio: { n: 'Socio saliente', d: 'Su salida programada' },
  prop: { n: 'Propietario', d: 'Su lote, pagos y servicios' }
};
let rol = 'admin',
  USR = null;
const ROL = () => ROLES[rol];
/* Pantalla de entrada de cada perfil y nombre con el que firma */
const INICIO = {
    prop: 'miunidad',
    socio: 'socios',
    contratista: 'micontrato',
    portero: 'accesos',
    fiscal: 'fiscal',
    comercial: 'ventas',
    filantropo: 'empleo',
    ambiental: 'mrv'
  },
  ini = () => INICIO[rol] || 'inicio';
const yo = () => (USR?.rol === rol ? USR.nombre : PERFILES.find(p => p.rol === rol)?.nombre || ROL().n);
