/* Utilidades de contratista, fiscal y empleo: meses, estados y paquetes. */
const porCert = v => !v.cert && v.estado !== 'Observado',
  PQ = id => (id === 'OP' ? 'Operación permanente de Benehor' : D.paq.find(p => p.id === id)?.n || id);
const mesT = p => {
    const [y, m] = String(p).split('-');
    return ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'][m - 1] + ' ' + y;
  },
  mesHoy = () => hoy().slice(0, 7);
const estE = e => et(e, /Validado|Certificado|Cerrada/.test(e) ? 'ok' : /Observad|Crítica|Vencida/.test(e) ? 'mal' : 'av');
const ncEst = x => (x.estado !== 'Cerrada' && x.lim && dias(x.lim) > 0 ? 'Vencida' : x.estado);
