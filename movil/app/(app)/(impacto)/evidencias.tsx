import { useState } from 'react';
import { mensajeDe, urlSitio } from '@/api/cliente';
import { api } from '@/api/endpoints';
import type { Doc } from '@/api/tipos';
import { uid, useColeccion, useGuardar } from '@/datos/colecciones';
import { Casilla, useFormulario } from '@/componentes/Formulario';
import { CONDICIONES_CARBONO, TIPOS_EVIDENCIA } from '@/negocio/ambiente';
import { estadoVerif } from '@/negocio/direccion';
import { fechaCorta, hoy } from '@/formato';
import { usePermisos, useSesion } from '@/sesion';
import { Boton, Tarjeta, Texto, Vacio, useMensaje } from '@/componentes/ui';
import { Pestanas, Registro, abrirEnlace } from '@/componentes/listas';
import { Vista } from '@/componentes/Vista';

/** Evidencias con huella SHA-256 (la calcula el servidor) y las siete condiciones para acreditar carbono. */
export default function Evidencias() {
  const q = useColeccion('evidencias'),
    ve = useColeccion('verif'),
    { puede, usuario, esAdmin } = usePermisos(),
    { permisos } = useSesion(),
    w = puede('carbono'),
    { guardar } = useGuardar(),
    abrir = useFormulario(),
    mostrar = useMensaje(),
    [t, setT] = useState<'e' | 'c'>('e');
  const cumple = (k: string) => estadoVerif(k, ve.docs) === 'Verificado',
    L = [...q.docs].sort((a, b) => b.f.localeCompare(a.f));
  const cargar = () =>
    abrir({
      titulo: 'Cargar evidencia',
      listo: 'Evidencia cargada: la revisa otra persona',
      campos: [
        { k: 't', t: 'Título', req: true },
        { k: 'ind', t: 'Indicador', op: TIPOS_EVIDENCIA },
        { k: 'f', t: 'Fecha', tipo: 'fecha', req: true, v: hoy() },
        { k: 'a', t: 'Foto o PDF', tipo: 'archivo', req: true }
      ],
      alEnviar: async d => {
        const a = await api.subirArchivo(d.a);
        if (q.docs.some(e => e.sha === a.sha256)) return 'Ese mismo archivo ya está cargado.';
        await guardar(
          'evidencias',
          uid('E'),
          { t: d.t, ind: d.ind, f: d.f, arch: d.a.nombre, sha: a.sha256, url: a.url, estado: 'Cargada', por: usuario.nombre },
          `Evidencia: ${d.t}`,
          'carbono'
        );
      }
    });
  const revisar = (e: Doc<'evidencias'>) =>
    e.por === usuario.nombre && !esAdmin
      ? mostrar('Quien carga una evidencia no puede verificarla: debe revisarla otra persona.')
      : abrir({
          titulo: 'Revisar evidencia',
          nota: e.t,
          campos: [
            { k: 'estado', t: 'Estado', op: ['Cargada', 'Verificada', 'Observada'], v: e.estado },
            { k: 'nota', t: 'Nota', tipo: 'area', v: e.nota }
          ],
          alEnviar: d =>
            d.estado === 'Observada' && !d.nota
              ? 'Escriba qué hay que corregir.'
              : guardar('evidencias', e.id, { ...e, ...d }, `Evidencia ${e.id}: ${d.estado}`, 'carbono')
        });
  const marcar = (k: string, on: boolean) =>
    void guardar(
      'verif',
      k,
      { estado: on ? 'Verificado' : 'Pendiente' },
      `Condición de carbono ${k}: ${on ? 'cumplida' : 'pendiente'}`,
      'carbono'
    ).catch(e => mostrar(mensajeDe(e)));
  return (
    <Vista
      modulo="carbono"
      consultas={[q, ve]}
      escena="bosque"
      titulo="Evidencias y carbono"
      cifras={[
        [String(L.filter(e => e.estado === 'Cargada').length), 'evidencias por revisar'],
        [String(L.filter(e => e.estado === 'Verificada').length), 'verificadas'],
        [`${CONDICIONES_CARBONO.filter(([k]) => cumple(k)).length} de 7`, 'condiciones de carbono']
      ]}
    >
      {w && permisos?.archivos && <Boton titulo="Cargar evidencia" icono="camara" onPress={cargar} />}
      <Pestanas
        valor={t}
        onCambio={setT}
        opciones={[
          ['e', `Evidencias (${L.length})`],
          ['c', 'Condiciones de carbono']
        ]}
      />
      {t === 'e' &&
        (L.length ? (
          L.map(e => (
            <Registro
              key={e.id}
              titulo={e.t}
              detalle={`${e.ind}, ${fechaCorta(e.f)}. ${e.arch}`}
              nota={e.nota}
              estado={e.estado}
              acciones={[
                !!e.url && ['Abrir', () => abrirEnlace(e.url!.startsWith('/') ? urlSitio(e.url!) : e.url!)],
                w && ['Revisar', () => revisar(e)]
              ]}
            >
              <Texto tenue tam={12}>
                Huella {e.sha.slice(0, 16)}…
              </Texto>
            </Registro>
          ))
        ) : (
          <Vacio icono="hoja" titulo="Sin evidencias" texto="Cada archivo se identifica con su huella: si alguien lo cambia, se nota." />
        ))}
      {t === 'c' && (
        <Tarjeta>
          <Texto tenue>Una reducción calculada no genera créditos: hay que cumplir las siete condiciones.</Texto>
          {CONDICIONES_CARBONO.map(([k, n]) => (
            <Casilla key={k} texto={n} marcada={cumple(k)} onCambio={w ? v => marcar(k, v) : undefined} />
          ))}
        </Tarjeta>
      )}
    </Vista>
  );
}
