import { useState } from 'react';
import { useColeccion, useDatos, useGuardar } from '@/datos/colecciones';
import type { Doc } from '@/api/tipos';
import { useFormulario } from '@/componentes/Formulario';
import { estadoAvance, estadoObservacion, hayCritica, nombrePaquete, porCertificar } from '@/negocio/obra';
import { fechaCorta, hoy, mesTexto, pct } from '@/formato';
import { usePermisos } from '@/sesion';
import { uid } from '@/datos/colecciones';
import { Barra, Boton, EstadoDe, Fila, Vacio } from '@/componentes/ui';
import { Pestanas, Registro, abrirEnlace } from '@/componentes/listas';
import { Vista } from '@/componentes/Vista';

/** Fiscal de obra: certifica avances, abre y cierra observaciones, valida planillas de empleo. */
export default function Fiscal() {
  const av = useColeccion('avance'),
    ob = useColeccion('inspec'),
    em = useColeccion('empleos'),
    b = useDatos('benehor');
  const { usuario, puede } = usePermisos(),
    w = puede('fiscal'),
    { guardar } = useGuardar(),
    abrir = useFormulario(),
    [t, setT] = useState<'c' | 'o' | 'e'>('c');
  const C = av.docs.filter(porCertificar),
    E = em.docs.filter(e => e.estado === 'Por validar');
  const O = [...ob.docs].sort((x, y) => Number(x.estado === 'Cerrada') - Number(y.estado === 'Cerrada') || x.lim.localeCompare(y.lim)),
    abiertas = O.filter(x => x.estado !== 'Cerrada');

  const certificar = (v: Doc<'avance'>) =>
    abrir({
      titulo: `Certificar ${v.id}`,
      nota: `${v.contratista || 'Sin contratista'} informó ${v.fis}% el ${fechaCorta(v.f)}.`,
      listo: 'Resultado enviado al contratista',
      campos: [
        { k: 'dec', t: 'Resultado', op: ['Certificado', 'Observado'] },
        { k: 'fis', t: 'Avance físico comprobado (%)', tipo: 'numero', min: 0, max: 100, req: true, v: v.fis },
        { k: 'notaF', t: 'Nota para el contratista', tipo: 'area' }
      ],
      alEnviar: d => {
        const c = d.dec === 'Certificado';
        if (c && hayCritica(ob.docs, v.id)) return 'Hay una observación crítica abierta en este paquete. Ciérrela antes de certificar.';
        if (!c && !d.notaF) return 'Explique qué debe corregir el contratista.';
        return guardar(
          'avance',
          v.id,
          { ...v, fis: d.fis, notaF: d.notaF, cert: c, estado: d.dec, fcert: hoy(), fiscal: usuario.nombre },
          `${v.id}: ${d.dec} en ${d.fis}%`,
          'fiscal'
        );
      }
    });
  const observar = () =>
    abrir({
      titulo: 'Nueva observación',
      listo: 'Observación enviada al contratista',
      campos: [
        { k: 'paq', t: 'Paquete', op: (b?.paq ?? []).map(p => [p.id, `${p.id} · ${p.n}`] as [string, string]) },
        { k: 't', t: 'Qué no cumple', tipo: 'area', req: true },
        { k: 'sev', t: 'Gravedad', op: ['Menor', 'Mayor', 'Crítica'] },
        { k: 'lim', t: 'Plazo para corregir', tipo: 'fecha', req: true, v: hoy() }
      ],
      alEnviar: d =>
        d.lim < hoy()
          ? 'El plazo no puede estar en el pasado.'
          : guardar(
              'inspec',
              uid('NC'),
              { ...(d as any), contratista: av.docs.find(v => v.id === d.paq)?.contratista || '', f: hoy(), estado: 'Abierta' },
              `Observación ${d.sev.toLowerCase()} en ${d.paq}`,
              'fiscal'
            )
    });
  const cerrar = (x: Doc<'inspec'>) =>
    abrir({
      titulo: 'Revisar observación',
      nota: x.t + (x.resp ? `\nRespuesta: ${x.resp}` : ''),
      campos: [
        {
          k: 'estado',
          t: 'Resultado',
          op: [
            ['Cerrada', 'Corregida: cerrar'],
            ['Abierta', 'No corregida: devolver']
          ]
        },
        { k: 'nota', t: 'Nota', tipo: 'area' }
      ],
      alEnviar: d => guardar('inspec', x.id, { ...x, ...d, fc: d.estado === 'Cerrada' ? hoy() : '' }, `Observación ${x.id}: ${d.estado}`, 'fiscal')
    });
  const validar = (e: Doc<'empleos'>) =>
    abrir({
      titulo: 'Revisar planilla',
      nota: `${e.contratista}, ${mesTexto(e.per)}: ${e.tot} personas, ${e.loc} de Sarteneja.`,
      campos: [
        { k: 'estado', t: 'Resultado', op: ['Validado', 'Observado'] },
        { k: 'nota', t: 'Nota', tipo: 'area' }
      ],
      alEnviar: d =>
        d.estado === 'Observado' && !d.nota
          ? 'Explique qué debe corregir el contratista.'
          : guardar('empleos', e.id, { ...e, ...d, val: usuario.nombre }, `Planilla ${e.id}: ${d.estado}`, 'fiscal')
    });

  return (
    <Vista
      modulo="fiscal"
      consultas={[av, ob, em]}
      escena="obra"
      titulo="Fiscalización"
      subtitulo="Un paquete con una observación crítica abierta no se puede certificar."
      cifras={[
        [String(C.length), 'avances por certificar'],
        [String(abiertas.length), 'observaciones sin cerrar'],
        [String(abiertas.filter(x => estadoObservacion(x) === 'Vencida').length), 'con plazo vencido'],
        [String(E.length), 'planillas por validar']
      ]}
    >
      {w && <Boton titulo="Nueva observación" icono="alerta" onPress={observar} />}
      <Pestanas
        valor={t}
        onCambio={setT}
        opciones={[
          ['c', `Por certificar (${C.length})`],
          ['o', `Observaciones (${O.length})`],
          ['e', `Planillas (${E.length})`]
        ]}
      />
      {t === 'c' &&
        (C.length ? (
          C.map(v => (
            <Registro
              key={v.id}
              titulo={`${v.id} · ${nombrePaquete(v.id, b)}`}
              detalle={`${v.contratista}, informe ${fechaCorta(v.f)}`}
              nota={v.nota}
              estado={estadoAvance(v)}
              acciones={[!!v.url && ['Ver prueba', () => abrirEnlace(v.url as string)], w && ['Revisar', () => certificar(v), 'primario']]}
            >
              <Barra fraccion={v.fis / 100} />
              <Fila etiqueta="Físico informado" valor={pct(v.fis / 100)} fuerte />
              <Fila etiqueta="Programado" valor={pct(v.prog / 100)} />
            </Registro>
          ))
        ) : (
          <Vacio icono="check" titulo="Nada por certificar" texto="Los informes de los contratistas llegan aquí." />
        ))}
      {t === 'o' &&
        (O.length ? (
          O.map(x => (
            <Registro
              key={x.id}
              titulo={x.t}
              detalle={`${x.paq}, ${x.contratista}. Plazo ${fechaCorta(x.lim)}`}
              nota={x.resp && `Respuesta: ${x.resp}`}
              estado={estadoObservacion(x)}
              acciones={[
                !!x.url && ['Prueba', () => abrirEnlace(x.url as string)],
                w &&
                  x.estado !== 'Cerrada' && [
                    x.estado === 'Respondida' ? 'Revisar' : 'Cerrar',
                    () => cerrar(x),
                    x.estado === 'Respondida' ? 'primario' : 'secundario'
                  ]
              ]}
            >
              <EstadoDe e={x.sev} />
            </Registro>
          ))
        ) : (
          <Vacio icono="check" titulo="Sin observaciones" />
        ))}
      {t === 'e' &&
        (E.length ? (
          E.map(e => (
            <Registro
              key={e.id}
              titulo={`${mesTexto(e.per)} · ${e.paq}`}
              detalle={`${e.contratista}: ${e.tot} personas, ${e.loc} de Sarteneja, ${e.muj} mujeres, ${e.jov} jóvenes`}
              estado={e.estado}
              acciones={[w && ['Revisar', () => validar(e), 'primario']]}
            />
          ))
        ) : (
          <Vacio icono="gente" titulo="Sin planillas por validar" texto="Cuentan en Empleo solo cuando usted las valida." />
        ))}
    </Vista>
  );
}
