import { useState } from 'react';
import { uid, useColeccion, useGuardar } from '@/datos/colecciones';
import type { Doc } from '@/api/tipos';
import { useFormulario } from '@/componentes/Formulario';
import { FUENTES_SALIDA, TRAMOS_SALIDA, UNIDAD_SALIDA, pagadoSalida } from '@/negocio/finanzas';
import { fechaCorta, hoy, pct, suma, usd } from '@/formato';
import { usePermisos } from '@/sesion';
import { Barra, Boton, Fila, Vacio } from '@/componentes/ui';
import { Pestanas, Registro } from '@/componentes/listas';
import { Vista } from '@/componentes/Vista';

/** Salida programada de socios: el fiduciario registra pagos; cada socio ve solo su adhesión. */
export default function Socios() {
  const q = useColeccion('salidas'),
    w = usePermisos().puede('socios'),
    { guardar } = useGuardar(),
    abrir = useFormulario(),
    [t, setT] = useState<'s' | 'c'>('s'),
    S = q.docs,
    total = suma(S, s => s.un) * UNIDAD_SALIDA,
    pagado = suma(S, pagadoSalida);
  const adherir = () =>
    abrir({
      titulo: 'Registrar adhesión (Anexo E)',
      campos: [
        { k: 'nombre', t: 'Socio', req: true, h: 'Igual que el nombre de su usuario: así ve su salida' },
        { k: 'un', t: 'Unidades de salida', tipo: 'numero', min: 1, req: true, v: 1 },
        { k: 'acc', t: 'Acciones depositadas', tipo: 'numero', min: 0 },
        { k: 'f', t: 'Fecha de firma', tipo: 'fecha', req: true, v: hoy() },
        { k: 'kyc', t: 'Beneficiario final y residencia fiscal verificados', tipo: 'casilla' }
      ],
      alEnviar: d => guardar('salidas', uid('S'), { ...(d as any), pagos: [] }, `Adhesión de salida: ${d.un} unidades`, 'socios')
    });
  const pagar = (s: Doc<'salidas'>) =>
    abrir({
      titulo: `Pago a ${s.nombre}`,
      nota: `Saldo de salida: ${usd(s.un * UNIDAD_SALIDA - pagadoSalida(s), 0)}.`,
      campos: [
        { k: 't', t: 'Tramo', op: TRAMOS_SALIDA.map(x => [x[0], `${x[0]} · ${pct(x[1])}`] as [string, string]) },
        { k: 'm', t: 'Monto (US$)', tipo: 'numero', min: 0.01, req: true },
        { k: 'fu', t: 'Fuente', op: FUENTES_SALIDA },
        { k: 'f', t: 'Fecha', tipo: 'fecha', req: true, v: hoy() },
        { k: 'aut', t: 'Autorización escrita del prestamista (solo si la fuente es el puente)', tipo: 'casilla' }
      ],
      alEnviar: d => {
        const tope = s.un * UNIDAD_SALIDA * TRAMOS_SALIDA.find(x => x[0] === d.t)![1],
          ya = suma(
            (s.pagos ?? []).filter(x => x.t === d.t),
            x => x.m
          );
        if (!s.kyc) return 'No se puede pagar sin verificar al beneficiario final (cláusula 5.1).';
        if (d.fu.startsWith('Porción') && (!d.aut || d.t !== 'S1'))
          return 'El puente solo puede pagar el tramo S1 y con autorización escrita del prestamista (cláusula 18.3).';
        if (ya + d.m > tope + 0.01) return `El tramo ${d.t} es de ${usd(tope, 0)} y ya se pagaron ${usd(ya, 0)}.`;
        return guardar('salidas', s.id, { ...s, pagos: [...(s.pagos ?? []), d as any] }, `Pago de salida ${d.t}: ${usd(d.m, 0)}`, 'socios');
      }
    });
  return (
    <Vista
      modulo="socios"
      consultas={[q]}
      escena="bahia"
      titulo="Salida de socios"
      subtitulo="US$ 300.000 por unidad, en tres tramos subordinados a los prestamistas."
      cifras={[
        [usd(total - pagado, 0), 'saldo de salida'],
        [usd(total, 0), 'precio de salida'],
        [usd(pagado, 0), 'pagado']
      ]}
    >
      {w && <Boton titulo="Registrar adhesión" icono="gente" onPress={adherir} />}
      <Pestanas
        valor={t}
        onCambio={setT}
        opciones={[
          ['s', `Adhesiones (${S.length})`],
          ['c', 'Calendario por hitos']
        ]}
      />
      {t === 's' &&
        (S.length ? (
          S.map(s => {
            const p = pagadoSalida(s),
              T = s.un * UNIDAD_SALIDA;
            return (
              <Registro
                key={s.id}
                titulo={s.nombre}
                detalle={`${s.un} unidades. Beneficiario final ${s.kyc ? 'verificado' : 'sin verificar'}`}
                monto={usd(T, 0)}
                acciones={[w && ['Registrar pago', () => pagar(s), 'primario']]}
              >
                <Barra fraccion={p / T} />
                {TRAMOS_SALIDA.map(x => (
                  <Fila
                    key={x[0]}
                    etiqueta={`Tramo ${x[0]}, ${pct(x[1])}`}
                    valor={`${usd(
                      suma(
                        (s.pagos ?? []).filter(y => y.t === x[0]),
                        y => y.m
                      ),
                      0
                    )} de ${usd(T * x[1], 0)}`}
                  />
                ))}
                {(s.pagos ?? []).map((x, i) => (
                  <Fila key={i} etiqueta={`${fechaCorta(x.f)}, ${x.fu}`} valor={usd(x.m, 0)} />
                ))}
              </Registro>
            );
          })
        ) : (
          <Vacio
            icono="gente"
            titulo="Sin adhesiones registradas"
            texto="Cada socio firma el Anexo E y deposita sus acciones antes del primer pago."
          />
        ))}
      {t === 'c' && TRAMOS_SALIDA.map(x => <Registro key={x[0]} titulo={`${x[0]} · ${pct(x[1])}`} detalle={x[2]} />)}
    </Vista>
  );
}
