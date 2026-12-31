import { useMemo, useState } from 'react';
import { useRouter } from 'expo-router';
import { uid, useColeccion, useDatos, useGuardar } from '@/datos/colecciones';
import type { Doc } from '@/api/tipos';
import { useFormulario } from '@/componentes/Formulario';
import { ESTADO_LOTE, cuota, plan, unirLotes, vendido } from '@/negocio/lotes';
import { fechaCorta, hoy, numero, suma, usd } from '@/formato';
import { usePermisos } from '@/sesion';
import { Boton, Campo, Fila, Tarjeta, Texto, Vacio } from '@/componentes/ui';
import { Pestanas, Registro } from '@/componentes/listas';
import { Vista } from '@/componentes/Vista';

const n = (s: string) => Number(s.replace(/\./g, '').replace(',', '.')) || 0;

/** Comercial: ventas y reservas, agenda de visitas y cotizador. */
export default function Ventas() {
  const lo = useColeccion('lotes'),
    vi = useColeccion('visitas'),
    base = useDatos('lotes'),
    router = useRouter(),
    { puede, ve } = usePermisos(),
    w = puede('ventas'),
    { guardar } = useGuardar(),
    abrir = useFormulario(),
    [t, setT] = useState<'v' | 'g' | 'c'>('v');
  const L = useMemo(() => unirLotes(base, lo.docs), [base, lo.docs]),
    V = L.filter(vendido),
    R = L.filter(l => l.estado === 'reservado'),
    G = [...vi.docs].sort((a, b) => (b.f + b.h).localeCompare(a.f + a.h));
  const [q, setQ] = useState({ precio: '150000', ini: '20', tasa: '10', nc: '120' }),
    P = n(q.precio) * (1 - n(q.ini) / 100),
    c = cuota(P, n(q.tasa) / 1200, Math.max(1, n(q.nc)));

  const visita = (v?: Doc<'visitas'>) =>
    abrir({
      titulo: v ? 'Editar visita' : 'Agendar visita',
      listo: 'Visita guardada',
      campos: [
        { k: 'nombre', t: 'Interesado', req: true, v: v?.nombre },
        { k: 'contacto', t: 'Correo o teléfono', v: v?.contacto },
        { k: 'f', t: 'Fecha', tipo: 'fecha', req: true, v: v?.f ?? hoy() },
        { k: 'h', t: 'Hora', tipo: 'hora', req: true, v: v?.h ?? '10:00' },
        { k: 'lote', t: 'Lote de interés', tipo: 'numero', min: 1, max: 208, v: v?.lote },
        { k: 'canal', t: 'Canal', op: ['Sitio web', 'Agente inmobiliario', 'Referido', 'Feria', 'Otro'], v: v?.canal },
        { k: 'estado', t: 'Estado', op: ['Agendada', 'Realizada', 'Reservó', 'No asistió'], v: v?.estado }
      ],
      alEnviar: d =>
        G.some(x => x.id !== v?.id && x.f === d.f && x.h === d.h && x.estado === 'Agendada') && d.estado === 'Agendada'
          ? 'Ya hay una visita agendada a esa hora.'
          : guardar('visitas', v?.id ?? uid('V'), { ...v, ...(d as any) }, `Visita de ${d.nombre}: ${d.estado}`, 'ventas')
    });

  return (
    <Vista
      modulo="ventas"
      consultas={[lo, vi]}
      escena="villas"
      titulo="Ventas y visitas"
      cifras={[
        [
          usd(
            suma([...V, ...R], l => l.precio),
            0
          ),
          'valor pactado'
        ],
        [
          usd(
            suma(V, l => plan(l).cobrado),
            0
          ),
          'cobrado según planes'
        ],
        [String(V.length), 'vendidos'],
        [String(R.length), 'reservados']
      ]}
    >
      {w && <Boton titulo="Agendar visita" icono="alquiler" onPress={() => visita()} />}
      <Pestanas
        valor={t}
        onCambio={setT}
        opciones={[
          ['v', `Lotes (${V.length + R.length})`],
          ['g', `Visitas (${G.length})`],
          ['c', 'Cotizador']
        ]}
      />
      {t === 'v' &&
        ([...R, ...V].length ? (
          [...R, ...V].map(l => {
            const p = plan(l);
            return (
              <Registro
                key={l.n}
                titulo={`Lote ${l.n} · ${l.comprador}`}
                detalle={l.producto}
                monto={usd(l.precio ?? 0, 0)}
                estado={ESTADO_LOTE[l.estado]}
                acciones={[ve('plano') && ['Ver ficha', () => router.push({ pathname: '/plano', params: { lote: String(l.n) } } as never)]]}
              >
                <Fila etiqueta={p.contado ? 'Contado' : `Cuotas ${p.k} de ${p.n}`} valor={`saldo ${usd(p.saldo, 0)}`} />
              </Registro>
            );
          })
        ) : (
          <Vacio icono="casa" titulo="Ninguna venta registrada" texto="Regístrelas desde el plano." />
        ))}
      {t === 'g' &&
        (G.length ? (
          G.map(v => (
            <Registro
              key={v.id}
              titulo={v.nombre}
              detalle={`${fechaCorta(v.f)}, ${v.h}${v.lote ? `. Lote ${v.lote}` : ''}. ${v.canal ?? ''}`}
              nota={v.contacto}
              estado={v.estado}
              acciones={[w && ['Editar', () => visita(v)]]}
            />
          ))
        ) : (
          <Vacio icono="alquiler" titulo="Sin visitas agendadas" />
        ))}
      {t === 'c' && (
        <>
          <Campo etiqueta="Precio (US$)" value={q.precio} onChangeText={precio => setQ({ ...q, precio })} keyboardType="decimal-pad" />
          <Campo etiqueta="Inicial (%)" value={q.ini} onChangeText={ini => setQ({ ...q, ini })} keyboardType="decimal-pad" />
          <Campo etiqueta="Tasa anual (%)" value={q.tasa} onChangeText={tasa => setQ({ ...q, tasa })} keyboardType="decimal-pad" />
          <Campo etiqueta="Cuotas mensuales" value={q.nc} onChangeText={nc => setQ({ ...q, nc })} keyboardType="number-pad" />
          <Tarjeta tono="marca">
            <Texto negrita tam={24}>
              {usd(c)} al mes
            </Texto>
            <Fila etiqueta="Inicial" valor={usd(n(q.precio) - P)} />
            <Fila etiqueta="Financiado" valor={usd(P)} />
            <Fila etiqueta={`Intereses en ${numero(n(q.nc))} cuotas`} valor={usd(c * n(q.nc) - P)} />
            <Texto tenue tam={12}>
              Sistema francés. Tasa, plazo e inicial son condiciones a definir por la gerencia comercial.
            </Texto>
          </Tarjeta>
        </>
      )}
    </Vista>
  );
}
