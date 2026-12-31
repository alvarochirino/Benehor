import { useColeccion, useDatos, useGuardar } from '@/datos/colecciones';
import { useFormulario } from '@/componentes/Formulario';
import { usePermisos } from '@/sesion';
import { Fila } from '@/componentes/ui';
import { Registro } from '@/componentes/listas';
import { Vista } from '@/componentes/Vista';

/** Riesgos: probabilidad por impacto, de 1 a 5. Desde 20 es crítico; desde 12, alto. */
export default function Riesgos() {
  const q = useColeccion('riesgos'),
    b = useDatos('benehor'),
    w = usePermisos().puede('riesgos'),
    { guardar } = useGuardar(),
    abrir = useFormulario();
  const R = (b?.riesgos ?? [])
      .map(([id, t, p, i, m]) => {
        const x = q.docs.find(d => d.id === id);
        return { id, t, m, p: x?.p ?? p, i: x?.i ?? i, r: x?.r, e: x?.estado ?? 'Abierto' };
      })
      .sort((x, y) => y.p * y.i - x.p * x.i),
    nivel = (r: (typeof R)[number]) => (r.e === 'Cerrado' ? 'Cerrado' : r.p * r.i >= 20 ? 'Crítico' : r.p * r.i >= 12 ? 'Alto' : 'Medio');
  const calificar = (r: (typeof R)[number]) =>
    abrir({
      titulo: `Calificar ${r.id}`,
      nota: r.t,
      campos: [
        { k: 'p', t: 'Probabilidad (1 a 5)', tipo: 'numero', min: 1, max: 5, req: true, v: r.p },
        { k: 'i', t: 'Impacto (1 a 5)', tipo: 'numero', min: 1, max: 5, req: true, v: r.i },
        { k: 'r', t: 'Responsable', v: r.r },
        { k: 'estado', t: 'Estado', op: ['Abierto', 'En mitigación', 'Cerrado'], v: r.e }
      ],
      alEnviar: d => guardar('riesgos', r.id, d as any, `${r.id} calificado ${d.p} × ${d.i}`, 'riesgos')
    });
  return (
    <Vista
      modulo="riesgos"
      consultas={[q]}
      escena="bosque"
      titulo="Riesgos"
      cifras={[
        [String(R.filter(r => nivel(r) === 'Crítico').length), 'críticos'],
        [String(R.filter(r => nivel(r) === 'Alto').length), 'altos'],
        [String(R.filter(r => r.e === 'Cerrado').length), 'cerrados']
      ]}
    >
      {R.map(r => (
        <Registro
          key={r.id}
          titulo={`${r.id} · ${r.t}`}
          detalle={r.m}
          monto={`${r.p} × ${r.i} = ${r.p * r.i}`}
          estado={nivel(r)}
          acciones={[w && ['Calificar', () => calificar(r)]]}
        >
          {r.r ? <Fila etiqueta="Responsable" valor={r.r} /> : null}
        </Registro>
      ))}
    </Vista>
  );
}
