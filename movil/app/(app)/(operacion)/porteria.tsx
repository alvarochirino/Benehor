import { useState } from 'react';
import { mensajeDe } from '@/api/cliente';
import { uid, useColeccion, useGuardar } from '@/datos/colecciones';
import type { Doc } from '@/api/tipos';
import { useFormulario } from '@/componentes/Formulario';
import { fechaCorta, fechaDeInstante, fechaHora, hoy } from '@/formato';
import { usePermisos } from '@/sesion';
import { Boton, Campo, Vacio, useMensaje } from '@/componentes/ui';
import { Pestanas, Registro } from '@/componentes/listas';
import { Vista } from '@/componentes/Vista';

const TIPOS = ['Visita', 'Propietario', 'Huésped', 'Contratista', 'Trabajador', 'Proveedor', 'Autoridad'];

/** Portería: ingresos, salidas, visitas esperadas y novedades. En una evacuación, «Dentro ahora» es la lista. */
export default function Porteria() {
  const ac = useColeccion('accesos'),
    vi = useColeccion('visitas'),
    w = usePermisos().puede('accesos'),
    { guardar } = useGuardar(),
    abrir = useFormulario(),
    mostrar = useMensaje(),
    [t, setT] = useState<'d' | 'v' | 'h'>('d'),
    [b, setB] = useState('');
  const L = [...ac.docs].sort((x, y) => y.ent.localeCompare(x.ent)),
    R = L.filter(a => a.tipo !== 'Novedad'),
    D = R.filter(a => !a.sal),
    V = vi.docs
      .filter(v => v.estado === 'Agendada' && v.f >= hoy() && !ac.docs.some(a => a.vis === v.id))
      .sort((x, y) => (x.f + x.h).localeCompare(y.f + y.h));
  const hay = (a: Doc<'accesos'>) => !b || `${a.nombre} ${a.placa} ${a.dest}`.toLowerCase().includes(b.toLowerCase());

  const ingreso = (v?: Doc<'visitas'>) =>
    abrir({
      titulo: 'Registrar ingreso',
      boton: 'Dar ingreso',
      listo: 'Ingreso registrado',
      campos: [
        { k: 'tipo', t: 'Tipo', op: TIPOS },
        { k: 'nombre', t: 'Nombre', req: true, v: v?.nombre },
        { k: 'placa', t: 'Placa del vehículo', h: 'Vacío si entra a pie' },
        { k: 'dest', t: 'A dónde va', req: true, v: v?.lote ? `Lote ${v.lote}` : '', h: 'Si escribe «Lote 79», el propietario recibe un aviso' },
        { k: 'aut', t: 'Quién autoriza', req: true, v: v ? 'Área comercial' : '' }
      ],
      alEnviar: d => {
        const placa = d.placa.toUpperCase().replace(/\s/g, '');
        if (placa && D.some(a => a.placa === placa)) return 'Ese vehículo figura dentro. Registre primero su salida.';
        if (D.some(a => a.nombre.toLowerCase() === d.nombre.toLowerCase())) return 'Esa persona figura dentro. Registre primero su salida.';
        return guardar(
          'accesos',
          uid('AC'),
          { ...(d as any), placa, ent: new Date().toISOString(), sal: null, ...(v ? { vis: v.id } : {}) },
          `Ingreso: ${d.tipo.toLowerCase()} a ${d.dest}`,
          'accesos'
        );
      }
    });
  const salida = (a: Doc<'accesos'>) =>
    void guardar('accesos', a.id, { ...a, sal: new Date().toISOString() }, `Salida: ${a.tipo.toLowerCase()} de ${a.dest}`, 'accesos')
      .then(() => mostrar(`Salida registrada: ${a.nombre}`))
      .catch(e => mostrar(mensajeDe(e)));
  const novedad = () =>
    abrir({
      titulo: 'Anotar novedad',
      listo: 'Novedad enviada a la administración',
      campos: [
        { k: 'nombre', t: 'Qué pasó', tipo: 'area', req: true },
        { k: 'dest', t: 'Dónde' }
      ],
      alEnviar: d => {
        const x = new Date().toISOString();
        return guardar('accesos', uid('AC'), { ...(d as any), tipo: 'Novedad', ent: x, sal: x }, 'Novedad de portería', 'accesos');
      }
    });

  return (
    <Vista
      modulo="accesos"
      consultas={[ac, vi]}
      escena="acceso"
      titulo="Portería"
      cifras={[
        [String(D.length), 'personas dentro'],
        [String(R.filter(a => fechaDeInstante(a.ent) === hoy()).length), 'ingresos hoy'],
        [String(V.filter(v => v.f === hoy()).length), 'visitas esperadas hoy'],
        [String(D.filter(a => Date.now() - Date.parse(a.ent) > 12 * 36e5 && !/Propietario|Huésped/.test(a.tipo)).length), 'llevan más de 12 horas']
      ]}
    >
      {w && (
        <>
          <Boton titulo="Registrar ingreso" icono="barrera" onPress={() => ingreso()} />
          <Boton titulo="Anotar novedad" icono="alerta" variante="secundario" onPress={novedad} />
        </>
      )}
      <Pestanas
        valor={t}
        onCambio={setT}
        opciones={[
          ['d', `Dentro ahora (${D.length})`],
          ['v', `Visitas (${V.length})`],
          ['h', 'Historial']
        ]}
      />
      {t !== 'v' && <Campo etiqueta="Buscar persona, placa o destino" value={b} onChangeText={setB} />}
      {t === 'd' &&
        (D.filter(hay).length ? (
          D.filter(hay).map(a => (
            <Registro
              key={a.id}
              titulo={a.nombre}
              detalle={`${a.tipo}. ${a.dest}${a.placa ? `. Placa ${a.placa}` : ''}`}
              nota={`Entró ${fechaHora(a.ent)}. Autorizó ${a.aut}`}
              acciones={[w && ['Registrar salida', () => salida(a), 'primario']]}
            />
          ))
        ) : (
          <Vacio icono="barrera" titulo="Nadie dentro" texto="Los ingresos sin salida aparecen aquí." />
        ))}
      {t === 'v' &&
        (V.length ? (
          V.map(v => (
            <Registro
              key={v.id}
              titulo={v.nombre}
              detalle={`${fechaCorta(v.f)}, ${v.h}${v.lote ? `. Lote ${v.lote}` : ''}`}
              acciones={[w && v.f === hoy() && ['Dar ingreso', () => ingreso(v), 'primario']]}
            />
          ))
        ) : (
          <Vacio icono="alquiler" titulo="Sin visitas esperadas" texto="Las agenda el área comercial." />
        ))}
      {t === 'h' &&
        (L.filter(hay).length ? (
          L.filter(hay)
            .slice(0, 60)
            .map(a => (
              <Registro
                key={a.id}
                titulo={a.nombre}
                detalle={`${a.tipo}${a.dest ? `. ${a.dest}` : ''}`}
                nota={
                  a.tipo === 'Novedad' ? fechaHora(a.ent) : `Entrada ${fechaHora(a.ent)}. ${a.sal ? `Salida ${fechaHora(a.sal)}` : 'Sigue dentro'}`
                }
              />
            ))
        ) : (
          <Vacio icono="reloj" titulo="Sin registros" />
        ))}
    </Vista>
  );
}
