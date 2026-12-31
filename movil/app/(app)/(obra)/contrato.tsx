import { useState } from 'react';
import { useColeccion, useDatos, useGuardar } from '@/datos/colecciones';
import type { Doc } from '@/api/tipos';
import { useFormulario } from '@/componentes/Formulario';
import { CAMPOS_EMPLEO, PIDE_ENLACE, errorEmpleo, esEnlace, estadoAvance, estadoObservacion, nombrePaquete } from '@/negocio/obra';
import { fechaCorta, hoy, mesActual, mesTexto, pct, suma, usd } from '@/formato';
import { usePermisos } from '@/sesion';
import { Barra, Boton, Fila, Vacio } from '@/componentes/ui';
import { Pestanas, Registro } from '@/componentes/listas';
import { Vista } from '@/componentes/Vista';

/** Contratista: informa avance, responde observaciones y reporta la planilla de empleo del mes. */
export default function Contrato() {
  const av = useColeccion('avance'),
    ob = useColeccion('inspec'),
    em = useColeccion('empleos'),
    b = useDatos('benehor');
  const { usuario, rol } = usePermisos(),
    { guardar } = useGuardar(),
    abrir = useFormulario(),
    [t, setT] = useState<'a' | 'o' | 'e'>('a');
  // El servidor ya entrega al contratista solo lo suyo; el super usuario ve todos los contratos
  const L = av.docs,
    O = ob.docs,
    E = [...em.docs].sort((x, y) => y.per.localeCompare(x.per)),
    C = suma(L, v => v.contrato),
    u = E[0]?.per;

  const informar = (v: Doc<'avance'>) =>
    abrir({
      titulo: `Informe de avance ${v.id}`,
      boton: 'Enviar al fiscal',
      listo: 'Informe enviado al fiscal',
      campos: [
        { k: 'fis', t: 'Avance físico (%)', tipo: 'numero', min: 0, max: 100, req: true, v: v.fis },
        { k: 'costo', t: 'Costo real acumulado (US$)', tipo: 'numero', min: 0, req: true, v: v.costo },
        { k: 'f', t: 'Fecha del informe', tipo: 'fecha', req: true, v: hoy() },
        { k: 'url', t: 'Enlace a fotos o informe', h: 'https://' },
        { k: 'nota', t: 'Trabajos del periodo', tipo: 'area' }
      ],
      alEnviar: d =>
        d.f > hoy()
          ? 'La fecha no puede ser futura.'
          : d.fis < v.fis
            ? 'El avance no puede bajar respecto del informe anterior. Si hay un error, pida al fiscal que lo corrija.'
            : !esEnlace(d.url)
              ? PIDE_ENLACE
              : guardar(
                  'avance',
                  v.id,
                  { ...v, ...d, cert: false, estado: 'Por certificar', notaF: '' },
                  `${v.id}: informe del contratista, ${d.fis}%`,
                  'micontrato'
                )
    });
  const responder = (x: Doc<'inspec'>) =>
    abrir({
      titulo: 'Responder observación',
      nota: x.t,
      boton: 'Enviar respuesta',
      listo: 'Respuesta enviada',
      campos: [
        { k: 'resp', t: 'Qué se corrigió', tipo: 'area', req: true },
        { k: 'url', t: 'Enlace a la prueba', h: 'https://' }
      ],
      alEnviar: d =>
        !esEnlace(d.url) ? PIDE_ENLACE : guardar('inspec', x.id, { ...x, ...d, estado: 'Respondida' }, `Observación ${x.id} respondida`, 'micontrato')
    });
  const planilla = (e?: Doc<'empleos'>) =>
    abrir({
      titulo: 'Reportar empleo del mes',
      nota: 'Solo cantidades: no escriba nombres ni documentos de trabajadores.',
      boton: 'Enviar',
      listo: 'Planilla enviada al fiscal',
      campos: [
        { k: 'paq', t: 'Paquete', op: L.map(v => [v.id, `${v.id} · ${nombrePaquete(v.id, b)}`] as [string, string]), v: e?.paq },
        { k: 'per', t: 'Mes', tipo: 'mes', req: true, v: e?.per ?? mesActual() },
        ...CAMPOS_EMPLEO.map(([k, n]) => ({ k, t: n, tipo: 'numero' as const, min: 0, req: true, v: e ? (e as any)[k] : 0 }))
      ],
      alEnviar: d => {
        if (d.per > mesActual()) return 'Elija un mes que ya haya empezado.';
        const m = errorEmpleo(d),
          k = `${d.paq}-${d.per}`;
        if (m) return m;
        if (E.find(x => x.id === k)?.estado === 'Validado') return 'Esa planilla ya está validada. El fiscal debe observarla antes de corregirla.';
        return guardar(
          'empleos',
          k,
          {
            ...(d as any),
            contratista: rol === 'contratista' ? usuario.nombre : L.find(v => v.id === d.paq)?.contratista,
            estado: 'Por validar',
            nota: '',
            f: hoy()
          },
          `Empleo ${k}: ${d.tot} personas`,
          'micontrato'
        );
      }
    });

  return (
    <Vista
      modulo="micontrato"
      consultas={[av, ob, em]}
      escena="obra"
      titulo="Mi contrato"
      subtitulo={`${usuario.nombre}. Informe el avance cada mes; el fiscal lo certifica antes de que se tramite el pago.`}
      cifras={
        L.length
          ? [
              [usd(C, 0), 'contratado'],
              [pct(suma(L, v => ((v.contrato ?? 0) * v.fis) / 100) / (C || 1), 1), 'avance físico ponderado'],
              [String(O.filter(x => x.estado === 'Abierta').length), 'observaciones por responder'],
              [
                u
                  ? String(
                      suma(
                        E.filter(e => e.per === u),
                        e => e.tot
                      )
                    )
                  : '—',
                u ? 'personas en ' + mesTexto(u) : 'personas reportadas'
              ]
            ]
          : undefined
      }
    >
      {!L.length ? (
        <Vacio
          icono="casco"
          titulo="Sin paquetes asignados"
          texto="La administración asigna un paquete escribiendo su nombre como contratista en Avance de obra."
        />
      ) : (
        <>
          <Boton titulo="Reportar empleo" icono="gente" onPress={() => planilla()} />
          <Pestanas
            valor={t}
            onCambio={setT}
            opciones={[
              ['a', 'Avance'],
              ['o', `Observaciones (${O.length})`],
              ['e', `Planillas (${E.length})`]
            ]}
          />
          {t === 'a' &&
            L.map(v => (
              <Registro
                key={v.id}
                titulo={`${v.id} · ${nombrePaquete(v.id, b)}`}
                detalle={`Último informe ${fechaCorta(v.f)}`}
                nota={v.notaF}
                estado={estadoAvance(v)}
                acciones={[['Informar', () => informar(v), 'primario']]}
              >
                <Barra fraccion={v.fis / 100} />
                <Fila etiqueta="Físico" valor={pct(v.fis / 100)} fuerte />
                <Fila etiqueta="Programado" valor={pct(v.prog / 100)} />
                <Fila etiqueta="Contrato" valor={usd(v.contrato ?? 0, 0)} />
              </Registro>
            ))}
          {t === 'o' &&
            (O.length ? (
              O.map(x => (
                <Registro
                  key={x.id}
                  titulo={x.t}
                  detalle={`${x.paq}, ${x.sev.toLowerCase()}. Plazo ${fechaCorta(x.lim)}`}
                  nota={x.resp && `Respuesta: ${x.resp}`}
                  estado={estadoObservacion(x)}
                  acciones={[x.estado === 'Abierta' && ['Responder', () => responder(x), 'primario']]}
                />
              ))
            ) : (
              <Vacio icono="check" titulo="Sin observaciones" texto="Las que abra el fiscal aparecerán aquí con su plazo." />
            ))}
          {t === 'e' &&
            (E.length ? (
              E.map(e => (
                <Registro
                  key={e.id}
                  titulo={`${mesTexto(e.per)} · ${e.paq}`}
                  detalle={`${e.tot} personas, ${e.loc} de Sarteneja y ${e.cor} del resto de Corozal`}
                  nota={e.nota}
                  estado={e.estado}
                  acciones={[e.estado !== 'Validado' && ['Corregir', () => planilla(e)]]}
                />
              ))
            ) : (
              <Vacio icono="gente" titulo="Sin planillas" texto="Reporte cada mes cuántas personas trabajaron." />
            ))}
        </>
      )}
    </Vista>
  );
}
