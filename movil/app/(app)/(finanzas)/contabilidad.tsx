import { useState } from 'react';
import { mensajeDe } from '@/api/cliente';
import { uid, useColeccion, useGuardar } from '@/datos/colecciones';
import type { Doc } from '@/api/tipos';
import { useFormulario } from '@/componentes/Formulario';
import { fechaCorta, hoy, suma, usd } from '@/formato';
import { usePermisos } from '@/sesion';
import { Boton, Vacio, useMensaje } from '@/componentes/ui';
import { Pestanas, Registro, confirmar } from '@/componentes/listas';
import { Vista } from '@/componentes/Vista';

/** Cargos a propietarios: condominio, consumos y reparaciones. */
export default function Contabilidad() {
  const q = useColeccion('cargos'),
    lo = useColeccion('lotes'),
    w = usePermisos().puede('conta'),
    { guardar, borrar } = useGuardar(),
    abrir = useFormulario(),
    mostrar = useMensaje(),
    [t, setT] = useState<'Pendiente' | 'En revisión' | 'Pagado'>('Pendiente');
  const C = [...q.docs].sort((a, b) => (b.f || '').localeCompare(a.f || '')),
    de = (e: string) => C.filter(c => c.est === e);
  const nuevo = () =>
    abrir({
      titulo: 'Nuevo cargo',
      listo: 'Cargo creado: el propietario recibe un aviso',
      campos: [
        { k: 'lote', t: 'Lote', tipo: 'numero', min: 1, max: 208, req: true },
        { k: 'con', t: 'Concepto', req: true },
        { k: 'm', t: 'Monto (US$)', tipo: 'numero', min: 0.01, max: 100000, req: true },
        { k: 'f', t: 'Fecha', tipo: 'fecha', req: true, v: hoy() }
      ],
      alEnviar: d =>
        d.con.length < 3
          ? 'El concepto debe tener al menos 3 letras.'
          : !lo.docs.some(l => l.id === String(d.lote) && /reservado|vendido|mora/.test(l.estado))
            ? 'El lote está disponible: no tiene a quién cobrarle.'
            : guardar('cargos', uid('C'), { ...(d as any), est: 'Pendiente' }, `Cargo de ${usd(d.m)} al lote ${d.lote}`, 'conta')
    });
  const cobrar = (c: Doc<'cargos'>) =>
    abrir({
      titulo: 'Registrar cobro',
      nota: `${c.con}, lote ${c.lote}, ${usd(c.m)}`,
      campos: [
        { k: 'medio', t: 'Medio', op: ['Transferencia', 'Wire', 'Zelle', 'PayPal'] },
        { k: 'ref', t: 'Referencia', req: true }
      ],
      alEnviar: d => guardar('cargos', c.id, { ...c, ...d, est: 'Pagado', fp: hoy() }, `Cobrado: ${c.con}, lote ${c.lote}`, 'conta')
    });
  return (
    <Vista
      modulo="conta"
      consultas={[q, lo]}
      escena="bahia"
      titulo="Contabilidad"
      cifras={[
        [
          usd(
            suma(de('Pendiente'), c => c.m),
            0
          ),
          'por cobrar'
        ],
        [
          usd(
            suma(de('Pagado'), c => c.m),
            0
          ),
          'cobrado'
        ],
        [String(de('En revisión').length), 'en revisión']
      ]}
    >
      {w && <Boton titulo="Nuevo cargo" icono="recibo" onPress={nuevo} />}
      <Pestanas valor={t} onCambio={setT} opciones={(['Pendiente', 'En revisión', 'Pagado'] as const).map(e => [e, `${e} (${de(e).length})`])} />
      {de(t).length ? (
        de(t).map(c => (
          <Registro
            key={c.id}
            titulo={`Lote ${c.lote} · ${c.con}`}
            detalle={`${fechaCorta(c.f)}${c.medio ? `, ${c.medio}` : ''}`}
            monto={usd(c.m)}
            estado={c.est}
            acciones={[
              w &&
                c.est === 'Pendiente' && [
                  'Borrar',
                  () =>
                    confirmar(
                      '¿Borrar el cargo?',
                      c.con,
                      'Borrar',
                      () => void borrar('cargos', c.id, `Cargo ${c.id} borrado`, 'conta').catch(e => mostrar(mensajeDe(e)))
                    )
                ],
              w && c.est === 'Pendiente' && ['Cobrar', () => cobrar(c), 'primario']
            ]}
          />
        ))
      ) : (
        <Vacio
          icono="libro"
          titulo="Nada aquí"
          texto={t === 'En revisión' ? 'Los pagos declarados se validan en «Pagos, servicios y avisos».' : undefined}
        />
      )}
    </Vista>
  );
}
