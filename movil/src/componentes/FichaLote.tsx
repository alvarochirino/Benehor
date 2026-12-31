import type { Benehor } from '../api/tipos';
import { mensajeDe } from '../api/cliente';
import { useGuardar } from '../datos/colecciones';
import { fechaCorta, hoy, numero, usd } from '../formato';
import { ESTADO_LOTE, plan, precioLista, soloVenta, vendido, type Lote } from '../negocio/lotes';
import { usePermisos } from '../sesion';
import { useFormulario } from './Formulario';
import { confirmar } from './listas';
import { Boton, EstadoDe, Fila, Texto, useMensaje } from './ui';

/** Ficha del lote con las mismas acciones que la web: reservar, vender, confirmar, liberar, mora y tramo. */
export function FichaLote({ l, b, cerrar }: { l: Lote; b?: Benehor; cerrar: () => void }) {
  const { puede } = usePermisos(),
    { guardar } = useGuardar(),
    abrir = useFormulario(),
    mostrar = useMensaje();
  const s = b?.sectores.find(x => x.id === l.s),
    w = puede('ventas') || puede('plano'),
    v = soloVenta(l),
    id = String(l.n),
    pl = plan(l),
    lista = precioLista(l, b);
  const escribir = (d: typeof v, t: string) =>
    guardar('lotes', id, d, t, 'plano')
      .then(() => mostrar(t))
      .catch(e => mostrar(mensajeDe(e)));

  // El formulario usa otra hoja: primero se cierra la ficha (iOS no admite dos a la vez)
  const luego = (f: () => void) => {
    cerrar();
    setTimeout(f, 350);
  };
  const vender = (res: boolean) =>
    luego(() =>
      abrir({
        titulo: `${res ? 'Reservar' : 'Vender'} lote ${id}`,
        listo: `Lote ${id} ${res ? 'reservado' : 'vendido'}`,
        nota: 'La planilla de agosto de 2021 marca cuatro lotes como vendidos con una numeración anterior. Confirme la equivalencia antes de vender (verificación V21).',
        campos: [
          { k: 'comprador', t: 'Comprador', req: true },
          {
            k: 'producto',
            t: 'Producto',
            op: l.s === 'S3' ? ['Villa llave en mano', 'Solo lote'] : l.s === 'S4' ? ['Residencia estándar', 'Solo lote'] : ['Solo lote']
          },
          { k: 'precio', t: 'Precio pactado (US$)', tipo: 'numero', min: 1, req: true, v: lista },
          {
            k: 'modo',
            t: 'Modalidad',
            op: [
              ['credito', 'Crédito directo'],
              ['contado', 'Contado']
            ]
          },
          { k: 'inicial', t: 'Inicial (%)', tipo: 'numero', min: 0, max: 100, v: 20 },
          { k: 'tasa', t: 'Tasa anual (%)', tipo: 'numero', min: 0, max: 40, v: 10 },
          { k: 'nc', t: 'Cuotas', tipo: 'numero', min: 1, max: 360, v: 120 }
        ],
        alEnviar: d =>
          d.comprador.length < 3
            ? 'Escriba el nombre completo del comprador.'
            : guardar(
                'lotes',
                id,
                { ...v, ...d, pag: 0, estado: res ? 'reservado' : 'vendido', fecha: hoy() },
                `Lote ${id} ${res ? 'reservado' : 'vendido'}`,
                'plano'
              )
      })
    );
  const tramo = () =>
    luego(() =>
      abrir({
        titulo: `Asignar lote ${id} a un tramo`,
        campos: [
          {
            k: 'fase',
            t: 'Tramo de ejecución',
            op: [
              ['', 'Sin asignar'],
              ['1B', 'Fase 1B'],
              ['2', 'Tramo 2'],
              ['3', 'Tramo 3']
            ],
            v: l.fase ?? ''
          }
        ],
        alEnviar: d => guardar('lotes', id, { ...v, fase: d.fase }, `Lote ${id} asignado a ${d.fase || 'ningún tramo'}`, 'plano')
      })
    );

  return (
    <>
      <EstadoDe e={ESTADO_LOTE[l.estado]} />
      <Texto tenue>
        {s?.id} · {s?.n}. {s?.uso}.
      </Texto>
      <Fila etiqueta="Superficie" valor={`${numero(l.ac, 2)} ac · ${numero(l.ac * 4046.856)} m²`} />
      <Fila etiqueta="Precio de lista 2021" valor={lista ? usd(lista, 0) : 'A negociar'} />
      {!!l.precio && <Fila etiqueta="Precio pactado" valor={usd(l.precio, 0)} fuerte />}
      {l.comprador && <Fila etiqueta="Comprador" valor={l.comprador} />}
      {l.producto && <Fila etiqueta="Producto" valor={l.producto} />}
      {vendido(l) && !pl.contado && (
        <>
          <Fila etiqueta="Cuotas" valor={`${pl.k} de ${pl.n}, ${usd(pl.cuota)}`} />
          <Fila etiqueta="Saldo de capital" valor={usd(pl.saldo)} />
        </>
      )}
      {pl.contado && <Fila etiqueta="Modalidad" valor="Contado" />}
      {l.fecha && <Fila etiqueta="Fecha" valor={fechaCorta(l.fecha)} />}
      <Fila etiqueta="Tramo" valor={l.fase ? (l.fase === '1B' ? 'Fase 1B' : 'Tramo ' + l.fase) : 'Sin asignar'} />
      <Fila etiqueta="Desarrolla" valor={s?.por ?? '—'} />
      <Fila etiqueta="Centro UTM 16N" valor={`${numero(380000 + l.c[0], 1)} E, ${numero(2030400 - l.c[1], 1)} N`} />
      {w && l.estado === 'disponible' && (
        <>
          <Boton titulo="Reservar" onPress={() => vender(true)} />
          <Boton titulo="Vender" variante="secundario" onPress={() => vender(false)} />
        </>
      )}
      {w && l.estado === 'reservado' && (
        <>
          <Boton
            titulo="Confirmar venta"
            onPress={() => void escribir({ ...v, estado: 'vendido', fecha: hoy() }, `Venta confirmada del lote ${id}`)}
          />
          <Boton
            titulo="Liberar"
            variante="secundario"
            onPress={() =>
              confirmar(
                `¿Liberar el lote ${id}?`,
                'Vuelve a estar disponible y se borra el comprador.',
                'Liberar',
                () => void escribir({ estado: 'disponible', fase: l.fase ?? '' }, `Lote ${id} liberado`)
              )
            }
          />
        </>
      )}
      {w && vendido(l) && (
        <Boton
          titulo={l.estado === 'mora' ? 'Regularizar' : 'Marcar en mora'}
          variante="secundario"
          onPress={() =>
            void escribir(
              { ...v, estado: l.estado === 'mora' ? 'vendido' : 'mora' },
              `Lote ${id}: ${l.estado === 'mora' ? 'mora regularizada' : 'en mora'}`
            )
          }
        />
      )}
      {w && <Boton titulo="Asignar tramo" variante="fantasma" onPress={tramo} />}
      <Texto tenue tam={12}>
        Lindero digitalizado del plano 3.1. No reemplaza el replanteo topográfico.
      </Texto>
    </>
  );
}
