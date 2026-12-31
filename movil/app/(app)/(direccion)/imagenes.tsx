import { Image, View } from 'react-native';
import { urlSitio } from '@/api/cliente';
import { Tarjeta, Texto } from '@/componentes/ui';
import { Vista } from '@/componentes/Vista';

/** Las mismas imágenes y textos que frontend/js/modulos/direccion/galeria.js. */
const IMAGENES: [string, string][] = [
  ['atardecer.jpg', 'Atardecer sobre la bahía, con villas entre el bosque.'],
  ['aerea.jpg', 'Vista aérea del destino terminado. Los hoteles de unas 10 plantas no son compatibles con la baja densidad de Sarteneja (V24).'],
  ['sitio.jpg', 'El predio hoy: vías abiertas, pista existente al fondo y laguna al este.'],
  ['villas.jpg', 'Villas frente a canal.'],
  ['aeronautica.jpg', 'Hangares, centro comercial y bulevar.'],
  ['terminal.jpg', 'Terminal aérea, concepto.'],
  ['hoteles.jpg', 'Lámina 3.3: polígonos hoteleros de 2,24, 27,38 y 3,03 acres.'],
  ['plano.jpg', 'Lámina 3.1: plano maestro general, 208 lotes.']
];
export default function Imagenes() {
  return (
    <Vista
      modulo="galeria"
      consultas={[]}
      escena="villas"
      titulo="Imágenes del proyecto"
      subtitulo="Selección del archivo de Benehor. Los renders son conceptuales."
    >
      <View style={{ gap: 16 }}>
        {IMAGENES.map(([f, t]) => (
          <Tarjeta key={f} estilo={{ padding: 0, overflow: 'hidden' }}>
            <Image
              source={{ uri: urlSitio('/img/' + f) }}
              style={{ width: '100%', aspectRatio: 16 / 10, backgroundColor: '#DCECEA' }}
              resizeMode="cover"
              accessibilityLabel={t}
            />
            <View style={{ padding: 16 }}>
              <Texto tam={14}>{t}</Texto>
            </View>
          </Tarjeta>
        ))}
      </View>
    </Vista>
  );
}
