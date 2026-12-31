import { useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from '../api/endpoints';
import { useFormulario } from '../componentes/Formulario';
import { hoy, usd } from '../formato';

/** Cuenta del propietario: una sola consulta alimenta Mi lote, Cuenta, Servicios y Avisos. */
export const useResumen = () => useQuery({ queryKey: ['resumen'], queryFn: api.propietario.resumen, refetchInterval: 20_000 });

/** Declarar un pago: el monto lo calcula el servidor y queda en revisión hasta que se valida. */
export function useDeclararPago() {
  const abrir = useFormulario(),
    qc = useQueryClient();
  return (x: { concepto: string; monto: number; cargo?: string; medios: string[] }) =>
    abrir({
      titulo: 'Declarar pago',
      nota: `${x.concepto}: ${usd(x.monto)}. La plataforma no cobra: transfiera primero desde su banco y luego declare el pago aquí.`,
      boton: 'Enviar',
      listo: 'Pago enviado. Le avisaremos cuando se valide.',
      campos: [
        { k: 'medio', t: 'Medio', op: x.medios },
        { k: 'ref', t: 'Referencia del banco', req: true },
        { k: 'f', t: 'Fecha del pago', tipo: 'fecha', req: true, v: hoy() },
        { k: 'a', t: 'Comprobante (foto o PDF)', tipo: 'archivo', req: true }
      ],
      alEnviar: async d => {
        if (d.f > hoy()) return 'La fecha no puede ser futura.';
        await api.propietario.declararPago({ cargo: x.cargo, medio: d.medio, ref: d.ref, f: d.f, comprobante: d.a });
        await qc.invalidateQueries({ queryKey: ['resumen'] });
      }
    });
}
