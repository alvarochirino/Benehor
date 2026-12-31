import { useColeccion, useDatos, useGuardar } from '@/datos/colecciones';
import type { Doc } from '@/api/tipos';
import { useFormulario } from '@/componentes/Formulario';
import { BASE_1B, estadoAvance, evm } from '@/negocio/obra';
import { fechaCorta, hoy, mus, numero, pct, suma } from '@/formato';
import { usePermisos } from '@/sesion';
import { Barra, Fila } from '@/componentes/ui';
import { Registro } from '@/componentes/listas';
import { Vista } from '@/componentes/Vista';

/** Avance de obra con valor ganado. SPI y CPI menores que 1 indican atraso o sobrecosto. */
export default function Avance() {
  const av = useColeccion('avance'),
    b = useDatos('benehor'),
    { puede, rol } = usePermisos(),
    { guardar } = useGuardar(),
    abrir = useFormulario(),
    w = puede('avance'),
    certifica = rol === 'admin' || rol === 'fiscal';
  const M = av.docs.map(v => evm(v, b)).filter(x => !!x),
    EV = suma(M, x => x!.EV),
    PV = suma(M, x => x!.PV),
    AC = suma(M, x => x!.AC);
  const informar = (id: string, base: number, v: Partial<Doc<'avance'>>) =>
    abrir({
      titulo: `Informe de avance ${id}`,
      campos: [
        { k: 'contratista', t: 'Contratista', v: v.contratista, h: 'Igual que el nombre de su usuario: así ve su contrato' },
        { k: 'contrato', t: 'Monto de contrato (US$)', tipo: 'numero', min: 0, v: v.contrato ?? base * 1e6 },
        { k: 'fis', t: 'Avance físico (%)', tipo: 'numero', min: 0, max: 100, req: true, v: v.fis ?? 0 },
        { k: 'prog', t: 'Avance programado (%)', tipo: 'numero', min: 0, max: 100, req: true, v: v.prog ?? 0 },
        { k: 'costo', t: 'Costo real acumulado (US$)', tipo: 'numero', min: 0, req: true, v: v.costo ?? 0 },
        { k: 'f', t: 'Fecha del informe', tipo: 'fecha', req: true, v: hoy() },
        ...(certifica ? [{ k: 'cert', t: 'Certificado por el fiscal de obra', tipo: 'casilla' as const, v: v.cert }] : [])
      ],
      alEnviar: d =>
        d.f > hoy()
          ? 'La fecha no puede ser futura.'
          : d.fis < (v.fis ?? 0) && !d.cert
            ? 'El avance físico baja respecto del informe anterior: exige certificado del fiscal.'
            : guardar(
                'avance',
                id,
                { ...v, ...(d as any), cert: !!d.cert, estado: d.cert ? 'Certificado' : 'Por certificar' },
                `${id}: avance físico ${d.fis}%, programado ${d.prog}%`,
                'avance'
              )
    });
  return (
    <Vista
      modulo="avance"
      consultas={[av]}
      escena="obra"
      titulo="Avance de obra"
      subtitulo="Fase 1B por paquete. El fiscal certifica antes de cada desembolso."
      cifras={[
        [pct(EV / BASE_1B, 1), 'avance físico ponderado'],
        [mus(EV), 'valor ganado'],
        [PV ? numero(EV / PV, 2) : '—', 'SPI del programa'],
        [AC ? numero(EV / AC, 2) : '—', 'CPI del programa']
      ]}
    >
      {(b?.paq ?? []).map(p => {
        const v = av.docs.find(x => x.id === p.id),
          m = v && evm(v, b);
        return (
          <Registro
            key={p.id}
            titulo={`${p.id} · ${p.n}`}
            detalle={v ? `${v.contratista || 'Sin contratista'}, informe ${fechaCorta(v.f)}` : 'No iniciado'}
            monto={p.b ? mus(p.b * 1e6) : undefined}
            estado={v && estadoAvance(v)}
            acciones={[w && ['Informar', () => informar(p.id, p.b ?? 0, v ?? {})]]}
          >
            {v && (
              <>
                <Barra fraccion={v.fis / 100} />
                <Fila etiqueta="Físico y programado" valor={`${pct(v.fis / 100)} de ${pct(v.prog / 100)}`} fuerte />
              </>
            )}
            {m && (
              <>
                <Fila etiqueta="SPI y CPI" valor={`${numero(m.spi, 2)} · ${m.cpi ? numero(m.cpi, 2) : '—'}`} />
                <Fila etiqueta="Costo al terminar" valor={mus(m.eac)} />
              </>
            )}
          </Registro>
        );
      })}
    </Vista>
  );
}
