// =====================================================================
// Quién se entera de qué. Cada cambio de datos pasa por avisosDe(), que
// devuelve los mensajes; notificar() los guarda en la bandeja del usuario
// (notificacion.mensajes), los muestra en su sesión web y los envía a sus
// teléfonos por push. Quien hace el cambio no recibe su propio aviso.
//
// Destinatarios de un mensaje:
//   roles: ['fiscal']        todos los usuarios activos de esos perfiles
//   nombre: 'Constructora…'  el usuario con ese nombre (contratista, socio)
//   lote: 79                 los propietarios de ese lote
// =====================================================================
import { q } from '../db/pool.js';
import { emitirEvento } from './tiempo-real.js';
import { enviarATokens } from './push.js';

const usd = n => 'US$ ' + Number(n || 0).toLocaleString('es-BO', { minimumFractionDigits: 2, maximumFractionDigits: 2, useGrouping: 'always' });
const fecha = s =>
  String(s || '')
    .slice(0, 10)
    .split('-')
    .reverse()
    .join('-');
const GESTION = ['admin', 'operativo'];

/** Una función por colección: (id, antes, ahora) → [mensaje] */
const AVISOS = {
  lotes(id, a, d) {
    if (d.estado === a?.estado) return [];
    const t = {
      reservado: 'Lote reservado',
      vendido: a?.estado === 'mora' ? 'Mora regularizada' : 'Lote vendido',
      mora: 'Lote en mora',
      disponible: 'Lote liberado'
    }[d.estado];
    return t
      ? [
          {
            tipo: 'lote',
            roles: ['admin', 'comercial'],
            titulo: t,
            cuerpo: `Lote ${id}${d.comprador ? ' · ' + d.comprador : ''}`,
            modulo: 'ventas',
            canal: 'ventas'
          }
        ]
      : [];
  },
  visitas(_id, a, d) {
    if (d.estado !== 'Agendada' || (a && a.f === d.f && a.h === d.h)) return [];
    const m = { tipo: 'visita', titulo: 'Visita agendada', cuerpo: `${d.nombre}, ${fecha(d.f)} a las ${d.h}${d.lote ? ' · Lote ' + d.lote : ''}` };
    return [
      { ...m, roles: ['portero'], modulo: 'accesos', canal: 'porteria' },
      { ...m, roles: ['comercial'], modulo: 'ventas', canal: 'ventas' }
    ];
  },
  reservas(_id, a, d) {
    return a
      ? []
      : [
          {
            tipo: 'reserva',
            lote: d.lote,
            titulo: 'Nueva reserva de su villa',
            cuerpo: `Del ${fecha(d.ini)} al ${fecha(d.fin)}`,
            modulo: 'miunidad',
            canal: 'avisos'
          }
        ];
  },
  cargos(_id, a, d) {
    if (!a && d.est === 'Pendiente')
      return [
        { tipo: 'cargo', lote: d.lote, titulo: 'Nuevo cargo en su cuenta', cuerpo: `${d.con}: ${usd(d.m)}`, modulo: 'miunidad', canal: 'pagos' }
      ];
    if (a?.est === 'Pendiente' && d.est === 'Pagado')
      return [{ tipo: 'cargo', lote: d.lote, titulo: 'Cobro registrado', cuerpo: `${d.con}: ${usd(d.m)}`, modulo: 'miunidad', canal: 'pagos' }];
    return [];
  },
  pagos(_id, a, d) {
    if (!a)
      return [
        {
          tipo: 'pago_declarado',
          roles: ['admin'],
          titulo: 'Pago por validar',
          cuerpo: `Lote ${d.lote} · ${d.con} · ${usd(d.m)}`,
          modulo: 'residentes',
          canal: 'pagos'
        }
      ];
    if (a.estado === d.estado) return [];
    return [
      d.estado === 'Validado'
        ? {
            tipo: 'pago_validado',
            lote: d.lote,
            titulo: 'Pago validado',
            cuerpo: `${d.con}: ${usd(d.m)}. Recibo ${d.recibo}.`,
            modulo: 'miunidad',
            canal: 'pagos'
          }
        : { tipo: 'pago_rechazado', lote: d.lote, titulo: 'Pago rechazado', cuerpo: `${d.con}: ${d.mot}`, modulo: 'miunidad', canal: 'pagos' }
    ];
  },
  solicitudes(_id, a, d) {
    if (!a)
      return [
        {
          tipo: 'solicitud',
          roles: GESTION,
          titulo: 'Servicio solicitado',
          cuerpo: `Lote ${d.lote} · ${d.srv}, ${fecha(d.f)}`,
          modulo: 'residentes',
          canal: 'servicios'
        }
      ];
    if (a.estado === d.estado) return [];
    const m = { tipo: 'solicitud', titulo: `Solicitud ${d.estado.toLowerCase()}`, cuerpo: `${d.srv}, ${fecha(d.f)}`, canal: 'servicios' };
    return d.estado === 'Cancelada'
      ? [
          { ...m, roles: GESTION, cuerpo: `Lote ${d.lote} · ${m.cuerpo}`, modulo: 'residentes' },
          { ...m, lote: d.lote, modulo: 'miunidad' }
        ]
      : [{ ...m, lote: d.lote, modulo: 'miunidad' }];
  },
  avisos(_id, a, d) {
    return a ? [] : [{ tipo: 'aviso', roles: ['prop'], titulo: d.t, cuerpo: d.x, modulo: 'miunidad', canal: 'avisos' }];
  },
  avance(id, a, d, u) {
    if (d.estado === 'Por certificar' && (a?.estado !== d.estado || a.fis !== d.fis || a.f !== d.f))
      return [
        {
          tipo: 'avance_informado',
          roles: ['fiscal'],
          titulo: `${id}: avance por certificar`,
          cuerpo: `${d.contratista || 'Sin contratista'} informó ${String(d.fis).replace('.', ',')}%`,
          modulo: 'fiscal',
          canal: 'obra'
        },
        ...(!a?.contratista && d.contratista
          ? [
              {
                tipo: 'paquete_asignado',
                nombre: d.contratista,
                titulo: `Paquete ${id} asignado`,
                cuerpo: 'Ya puede informar su avance.',
                modulo: 'micontrato',
                canal: 'obra'
              }
            ]
          : [])
      ];
    if (a?.estado === d.estado || !['admin', 'fiscal'].includes(u.rol)) return [];
    const m = {
      tipo: 'avance_revisado',
      titulo: `${id}: avance ${d.cert ? 'certificado' : 'observado'}`,
      cuerpo: d.notaF || `Avance físico comprobado: ${String(d.fis).replace('.', ',')}%`,
      canal: 'obra'
    };
    return [{ ...m, nombre: d.contratista, modulo: 'micontrato' }, ...(d.cert ? [{ ...m, roles: ['operativo'], modulo: 'avance' }] : [])];
  },
  inspec(_id, a, d) {
    const obs = `${d.paq} · ${d.t}`;
    if (d.estado === 'Abierta' && a?.estado !== 'Abierta')
      return [
        {
          tipo: 'observacion',
          nombre: d.contratista,
          titulo: a ? 'Observación devuelta' : `Observación ${d.sev.toLowerCase()}`,
          cuerpo: `${obs}. Plazo: ${fecha(d.lim)}`,
          modulo: 'micontrato',
          canal: 'obra'
        },
        ...(d.sev === 'Crítica'
          ? [{ tipo: 'observacion', roles: GESTION, titulo: 'Observación crítica abierta', cuerpo: obs, modulo: 'fiscal', canal: 'obra' }]
          : [])
      ];
    if (d.estado === 'Respondida' && a?.estado !== 'Respondida')
      return [{ tipo: 'observacion', roles: ['fiscal'], titulo: 'Observación respondida', cuerpo: obs, modulo: 'fiscal', canal: 'obra' }];
    if (d.estado === 'Cerrada' && a?.estado !== 'Cerrada')
      return [{ tipo: 'observacion', nombre: d.contratista, titulo: 'Observación cerrada', cuerpo: obs, modulo: 'micontrato', canal: 'obra' }];
    return [];
  },
  empleos(_id, a, d) {
    const q_ = `${d.paq}, ${d.per}: ${d.tot} personas`;
    if (d.estado === 'Por validar')
      return [{ tipo: 'planilla', roles: ['fiscal'], titulo: 'Planilla de empleo por validar', cuerpo: q_, modulo: 'fiscal', canal: 'obra' }];
    if (a?.estado === d.estado) return [];
    return [
      {
        tipo: 'planilla',
        nombre: d.contratista,
        titulo: `Planilla ${d.estado === 'Validado' ? 'validada' : 'observada'}`,
        cuerpo: d.nota || q_,
        modulo: 'micontrato',
        canal: 'obra'
      },
      ...(d.estado === 'Validado'
        ? [
            {
              tipo: 'empleo',
              roles: ['filantropo'],
              titulo: 'Nuevo dato de empleo',
              cuerpo: `${q_}, ${d.loc} de Sarteneja`,
              modulo: 'empleo',
              canal: 'avisos'
            }
          ]
        : [])
    ];
  },
  desemb(_id, a, d) {
    if (!a)
      return [
        {
          tipo: 'desembolso',
          roles: ['fiduciario', 'admin'],
          titulo: 'Desembolso por revisar',
          cuerpo: `${d.ben} · ${usd(d.m)}`,
          modulo: 'fideicomiso',
          canal: 'finanzas'
        }
      ];
    return a.estado === d.estado
      ? []
      : [
          {
            tipo: 'desembolso',
            roles: ['operativo', 'admin'],
            titulo: `Desembolso ${d.estado.toLowerCase()}`,
            cuerpo: `${d.ben} · ${usd(d.m)}`,
            modulo: 'fideicomiso',
            canal: 'finanzas'
          }
        ];
  },
  salidas(_id, a, d) {
    const n = d.pagos?.length || 0,
      p = d.pagos?.[n - 1];
    return a && n > (a.pagos?.length || 0)
      ? [{ tipo: 'salida', nombre: d.nombre, titulo: 'Pago de su salida', cuerpo: `Tramo ${p.t}: ${usd(p.m)}`, modulo: 'socios', canal: 'finanzas' }]
      : [];
  },
  accesos(_id, a, d) {
    if (a) return [];
    if (d.tipo === 'Novedad')
      return [
        {
          tipo: 'novedad',
          roles: GESTION,
          titulo: 'Novedad en portería',
          cuerpo: `${d.nombre}${d.dest ? ' · ' + d.dest : ''}`,
          modulo: 'accesos',
          canal: 'porteria'
        }
      ];
    const l = /^lote\s+(\d+)/i.exec(d.dest || '')?.[1];
    return l
      ? [
          {
            tipo: 'ingreso',
            lote: Number(l),
            titulo: 'Ingreso a su lote',
            cuerpo: `${d.nombre} (${d.tipo.toLowerCase()}) entró al desarrollo.`,
            modulo: 'miunidad',
            canal: 'porteria'
          }
        ]
      : [];
  },
  evidencias(_id, a, d) {
    if (!a)
      return [
        { tipo: 'evidencia', roles: ['operativo', 'ambiental'], titulo: 'Evidencia por revisar', cuerpo: d.t, modulo: 'carbono', canal: 'avisos' }
      ];
    return a.estado === d.estado
      ? []
      : [
          {
            tipo: 'evidencia',
            nombre: d.por,
            roles: ['ambiental'],
            titulo: `Evidencia ${d.estado.toLowerCase()}`,
            cuerpo: d.nota || d.t,
            modulo: 'carbono',
            canal: 'avisos'
          }
        ];
  },
  mrv(_id, a, d) {
    return d.ind === 'oxi' && d.v < 5 && a?.v !== d.v
      ? [
          {
            tipo: 'alerta_agua',
            roles: GESTION,
            titulo: 'Oxígeno bajo en los canales',
            cuerpo: `${d.v} mg/L en ${d.per}; el mínimo de trabajo es 5`,
            modulo: 'mrv',
            canal: 'avisos'
          }
        ]
      : [];
  }
};

export const avisosDe = (coleccion, id, antes, ahora, usuario) => AVISOS[coleccion]?.(id, antes, ahora, usuario) || [];

/** Guarda y entrega los mensajes. No espera a los teléfonos ni hace fallar la operación que los origina. */
export async function notificar(mensajes, autor) {
  for (const m of mensajes)
    try {
      const u = (
        await q(
          `SELECT id, rol FROM seguridad.usuarios WHERE activo AND id <> $1
        AND (rol = ANY($2) OR (nombre = $3 AND rol IN ('contratista','socio','ambiental','operativo')) OR (rol = 'prop' AND lote = $4))`,
          [autor.id, m.roles || [], m.nombre || null, m.lote ?? null]
        )
      ).rows;
      if (!u.length) continue;
      const ids = u.map(x => x.id);
      await q('INSERT INTO notificacion.mensajes(usuario_id, tipo, titulo, cuerpo, modulo, canal) SELECT unnest($1::uuid[]), $2, $3, $4, $5, $6', [
        ids,
        m.tipo,
        m.titulo,
        m.cuerpo.slice(0, 500),
        m.modulo || null,
        m.canal
      ]);
      for (const id of ids) void emitirEvento('usuario:' + id, { tipo: m.tipo, titulo: m.titulo, cuerpo: m.cuerpo.slice(0, 500), modulo: m.modulo });
      const t = (await q('SELECT token FROM notificacion.dispositivos WHERE usuario_id = ANY($1)', [ids])).rows.map(x => x.token);
      void enviarATokens(t, m);
    } catch (e) {
      console.warn('[notificaciones]', e.message);
    }
}
