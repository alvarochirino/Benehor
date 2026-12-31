import { Platform } from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import * as DocumentPicker from 'expo-document-picker';
import { SaveFormat, manipulateAsync } from 'expo-image-manipulator';
import type { ArchivoLocal } from '../api/tipos';

/** Lado mayor y calidad de las fotos: legibles y livianas (200 a 400 KB). */
const LADO_MAX = 1600,
  CALIDAD = 0.75,
  LIMITE = 10 * 1048576;

/** Saca una foto o la elige de la galería. Devuelve null si se canceló. */
export async function elegirFoto(origen: 'camara' | 'galeria'): Promise<ArchivoLocal | null> {
  const camara = origen === 'camara' && Platform.OS !== 'web';
  if (camara && !(await ImagePicker.requestCameraPermissionsAsync()).granted)
    throw new Error('Falta el permiso de cámara. Actívelo en los ajustes del teléfono.');
  const opciones: ImagePicker.ImagePickerOptions = { mediaTypes: ['images'], quality: 1, exif: false };
  const r = camara ? await ImagePicker.launchCameraAsync(opciones) : await ImagePicker.launchImageLibraryAsync(opciones);
  const a = r.canceled ? null : r.assets[0];
  if (!a) return null;
  const reducir = Math.max(a.width, a.height) > LADO_MAX ? [{ resize: a.width >= a.height ? { width: LADO_MAX } : { height: LADO_MAX } }] : [];
  const out = await manipulateAsync(a.uri, reducir, { compress: CALIDAD, format: SaveFormat.JPEG });
  return { uri: out.uri, nombre: `foto-${Date.now()}.jpg`, tipo: 'image/jpeg' };
}

export async function elegirPdf(): Promise<ArchivoLocal | null> {
  const r = await DocumentPicker.getDocumentAsync({ type: 'application/pdf', copyToCacheDirectory: true, multiple: false });
  const a = r.canceled ? null : r.assets[0];
  if (!a) return null;
  if (a.size && a.size > LIMITE) throw new Error('El PDF supera 10 MB. Elija uno más liviano.');
  return { uri: a.uri, nombre: a.name || 'documento.pdf', tipo: 'application/pdf' };
}
