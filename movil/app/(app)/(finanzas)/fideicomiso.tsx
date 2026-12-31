import { useState } from 'react';
import { uid, useColeccion, useDatos, useGuardar } from '@/datos/colecciones';
import type { Doc } from '@/api/tipos';
import { useFormulario } from '@/componentes/Formulario';
import { cuentasQuePagan } from '@/negocio/finanzas';
import { puerta } from '@/negocio/direccion';
import { fechaCorta, hoy, suma, usd } from '@/formato';
import { usePermisos } from '@/sesion';
import { Boton, Fila, Vacio } from '@/componentes/ui';
import { Pestanas, Registro } from '@/componentes/listas';
import { Vista } from '@/componentes/Vista';

/** Desembolsos del fideicomiso: ningún pago sale sin su paquete documental completo. */
export default function Fideicomiso() {
  const q = useColeccion('desemb'),
    ve = useColeccion('verif'),
    b = useDatos('benehor'),
    w = usePermisos().puede('fideicomiso'),
    { guardar } = useGuardar(),
    abrir = useFormulario(),
    [t, setT] = useState<'d' | 'c'>('d');
  const L = [...q.docs].sort((x, y) => y.f.localeCompare(x.f)),
    docs = (d: Doc<'desemb'>) => b?.pdoc[d.tipo] ?? [];
  const solicitar = () =>
    abrir({
      titulo: 'Solicitar desembolso',
      listo: 'Solicitud enviada al fiduciario',
      campos: [
        { k: 'tipo', t: 'Tipo', op: Object.keys(b?.pdoc ?? {}) },
        { k: 'cta', t: 'Cuenta que paga', op: cuentasQuePagan(b).map(c => [c[0], `${c[0]} ${c[1]}`] as [string, string]) },
        { k: 'ben', t: 'Beneficiario', req: true },
        { k: 'm', t: 'Monto (US$)', tipo: 'numero', min: 0.01, req: true },
        { k: 'con', t: 'Concepto', tipo: 'area', req: true }
      ],
      alEnviar: d => {
        const [g, G] = b ? puerta('G1', b, ve.docs) : [0, 1];
        if (d.cta === 'C3' && g < G) return 'La cuenta C3 está bloqueada hasta cerrar la puerta G1 (cláusula 16.4).';
        if (d.tipo === 'Distribución a socios' && d.cta !== 'C9') return 'Las distribuciones solo salen de la cuenta C9.';
        return guardar(
          'desemb',
          uid('D'),
          { ...(d as any), f: hoy(), estado: 'Solicitado', docs: [] },
          `Desembolso solicitado: ${usd(d.m, 0)} a ${d.ben}`,
          'fideicomiso'
        );
      }
    });
  const revisar = (d: Doc<'desemb'>) =>
    abrir({
      titulo: `Revisar ${d.id}`,
      nota: `${d.ben}, ${usd(d.m)}, cuenta ${d.cta}. ${d.con}`,
      campos: [
        ...docs(d).map((n, i) => ({ k: 'q' + i, t: n, tipo: 'casilla' as const, v: d.docs?.includes(i) })),
        { k: 'com', t: 'Acta del Comité (obligatoria sobre US$ 100.000)', v: d.com },
        { k: 'estado', t: 'Decisión', op: ['Solicitado', 'Observado', 'Aprobado', 'Pagado', 'Rechazado'], v: d.estado }
      ],
      alEnviar: v => {
        const Q = docs(d),
          tiene = Q.map((_, i) => i).filter(i => v['q' + i]),
          sale = /Aprobado|Pagado/.test(v.estado);
        if (sale && tiene.length < Q.length) return `Faltan ${Q.length - tiene.length} documentos: no se puede aprobar ni pagar.`;
        if (sale && d.m > 1e5 && !v.com) return 'Los pagos sobre US$ 100.000 exigen acta del Comité.';
        if (v.estado === 'Pagado' && d.estado !== 'Aprobado') return 'Primero debe quedar aprobado.';
        return guardar('desemb', d.id, { ...d, docs: tiene, com: v.com, estado: v.estado }, `Desembolso ${d.id}: ${v.estado}`, 'fideicomiso');
      }
    });
  return (
    <Vista
      modulo="fideicomiso"
      consultas={[q, ve]}
      escena="bahia"
      titulo="Fideicomiso"
      subtitulo="Ningún fondo entra o sale fuera de estas nueve cuentas."
      cifras={[
        [String(L.filter(d => d.estado === 'Solicitado').length), 'desembolsos por revisar'],
        [
          usd(
            suma(
              L.filter(d => d.estado === 'Solicitado'),
              d => d.m
            ),
            0
          ),
          'solicitado'
        ],
        [
          usd(
            suma(
              L.filter(d => d.estado === 'Pagado'),
              d => d.m
            ),
            0
          ),
          'pagado'
        ]
      ]}
    >
      {w && <Boton titulo="Solicitar desembolso" icono="pago" onPress={solicitar} />}
      <Pestanas
        valor={t}
        onCambio={setT}
        opciones={[
          ['d', `Desembolsos (${L.length})`],
          ['c', 'Cuentas']
        ]}
      />
      {t === 'd' &&
        (L.length ? (
          L.map(d => (
            <Registro
              key={d.id}
              titulo={`${d.id} · ${d.ben}`}
              detalle={`${d.tipo}, cuenta ${d.cta}, ${fechaCorta(d.f)}`}
              nota={d.con}
              monto={usd(d.m, 0)}
              estado={d.estado}
              acciones={[w && !/Pagado|Rechazado/.test(d.estado) && ['Revisar', () => revisar(d), 'primario']]}
            >
              <Fila etiqueta="Documentos" valor={`${d.docs?.length ?? 0} de ${docs(d).length}`} />
            </Registro>
          ))
        ) : (
          <Vacio icono="escudo" titulo="Sin solicitudes" texto="Las cuentas se abren cuando el contrato esté firmado (condición V14)." />
        ))}
      {t === 'c' &&
        b?.ctas.map(c => (
          <Registro key={c[0]} titulo={`${c[0]} · ${c[1]}`}>
            <Fila etiqueta="Recibe" valor={c[2]} />
            <Fila etiqueta="Paga" valor={c[3]} />
            <Fila etiqueta="Saldo mínimo" valor={c[4]} />
          </Registro>
        ))}
    </Vista>
  );
}
