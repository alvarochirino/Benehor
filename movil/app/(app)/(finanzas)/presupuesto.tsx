import { useState } from 'react';
import { mensajeDe } from '@/api/cliente';
import { uid, useColeccion, useDatos, useGuardar } from '@/datos/colecciones';
import { useFormulario } from '@/componentes/Formulario';
import { TIPO_MOV, ejecutado } from '@/negocio/finanzas';
import { fechaCorta, hoy, pct, suma, usd } from '@/formato';
import { usePermisos } from '@/sesion';
import { Barra, Fila, Vacio, useMensaje } from '@/componentes/ui';
import { Pestanas, Registro, confirmar } from '@/componentes/listas';
import { Vista } from '@/componentes/Vista';

/** Fase 1A: no comprometer más que el presupuesto, ni gastar más que lo comprometido, ni pagar más que lo gastado. */
export default function Presupuesto() {
  const q = useColeccion('movs'),
    b = useDatos('benehor'),
    w = usePermisos().puede('poa'),
    { guardar, borrar } = useGuardar(),
    abrir = useFormulario(),
    mostrar = useMensaje(),
    [t, setT] = useState<'p' | 'm'>('p');
  const F = b?.f1a ?? [],
    T = suma(F, x => x[2]),
    de = (k: string) =>
      suma(
        q.docs.filter(m => m.t === k),
        m => m.m
      ),
    nombre = Object.fromEntries(TIPO_MOV);
  const registrar = (x: (typeof F)[number]) => {
    const [c, g, p] = ['comp', 'gasto', 'pago'].map(k => ejecutado(q.docs, x[0], k));
    abrir({
      titulo: `${x[0]}: registrar movimiento`,
      nota: `Presupuesto ${usd(x[2], 0)}. Comprometido ${usd(c, 0)}, gastado ${usd(g, 0)}, pagado ${usd(p, 0)}.`,
      campos: [
        { k: 't', t: 'Tipo', op: TIPO_MOV },
        { k: 'm', t: 'Monto (US$)', tipo: 'numero', min: 0.01, req: true },
        { k: 'f', t: 'Fecha', tipo: 'fecha', req: true, v: hoy() },
        { k: 'prov', t: 'Proveedor', req: true },
        { k: 'ref', t: 'Contrato, factura o comprobante', req: true }
      ],
      alEnviar: d =>
        d.t === 'comp' && c + d.m > x[2] + 0.01
          ? `Supera el presupuesto: quedan ${usd(x[2] - c)}. Se necesita una reformulación aprobada por el Comité.`
          : d.t === 'gasto' && g + d.m > c + 0.01
            ? `Supera lo comprometido: quedan ${usd(c - g)}.`
            : d.t === 'pago' && p + d.m > g + 0.01
              ? `Supera lo gastado: quedan ${usd(g - p)} por pagar.`
              : guardar('movs', uid('M'), { ...(d as any), p: x[0] }, `${nombre[d.t]} de ${usd(d.m, 0)} en ${x[0]}`, 'poa')
    });
  };
  return (
    <Vista
      modulo="poa"
      consultas={[q]}
      escena="bahia"
      titulo="Presupuesto Fase 1A"
      cifras={[
        [usd(T, 0), 'presupuesto'],
        [usd(de('comp'), 0), `comprometido, ${pct(de('comp') / (T || 1), 1)}`],
        [usd(de('gasto'), 0), 'gastado'],
        [usd(de('pago'), 0), 'pagado']
      ]}
    >
      <Pestanas
        valor={t}
        onCambio={setT}
        opciones={[
          ['p', `Partidas (${F.length})`],
          ['m', `Movimientos (${q.docs.length})`]
        ]}
      />
      {t === 'p' &&
        F.map(x => {
          const c = ejecutado(q.docs, x[0], 'comp');
          return (
            <Registro
              key={x[0]}
              titulo={`${x[0]} · ${x[1]}`}
              detalle={`Meses ${x[3]} a ${x[4]}`}
              monto={usd(x[2], 0)}
              acciones={[w && ['Registrar', () => registrar(x)]]}
            >
              <Barra fraccion={c / x[2]} />
              <Fila etiqueta="Comprometido" valor={usd(c, 0)} />
              <Fila etiqueta="Gastado" valor={usd(ejecutado(q.docs, x[0], 'gasto'), 0)} />
              <Fila etiqueta="Pagado" valor={usd(ejecutado(q.docs, x[0], 'pago'), 0)} />
            </Registro>
          );
        })}
      {t === 'm' &&
        (q.docs.length ? (
          [...q.docs]
            .sort((x, y) => y.f.localeCompare(x.f))
            .map(m => (
              <Registro
                key={m.id}
                titulo={`${nombre[m.t]} · ${m.p}`}
                detalle={`${fechaCorta(m.f)}. ${m.prov ?? ''}, ${m.ref ?? ''}`}
                monto={usd(m.m, 0)}
                acciones={[
                  w && [
                    'Anular',
                    () =>
                      confirmar(
                        '¿Anular el movimiento?',
                        'Quedará registrado en la bitácora.',
                        'Anular',
                        () => void borrar('movs', m.id, `Movimiento ${m.id} anulado`, 'poa').catch(e => mostrar(mensajeDe(e)))
                      )
                  ]
                ]}
              />
            ))
        ) : (
          <Vacio icono="tabla" titulo="Sin movimientos" />
        ))}
    </Vista>
  );
}
