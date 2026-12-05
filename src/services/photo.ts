import * as ImagePicker from 'expo-image-picker';
import { Platform } from 'react-native';

/**
 * Toma o elige una foto. En el teléfono se guarda la ruta local; en la web, una versión
 * comprimida en base64 (solo si es liviana) para que persista en el almacenamiento del navegador.
 */
export async function pickPhoto(source: 'camera' | 'library'): Promise<{ uri: string } | { error: string } | null> {
  const opts: ImagePicker.ImagePickerOptions = { mediaTypes: ['images'], quality: 0.5, allowsEditing: true, aspect: [1, 1], base64: Platform.OS === 'web' };
  if (source === 'camera') {
    const perm = await ImagePicker.requestCameraPermissionsAsync();
    if (!perm.granted) return { error: 'Sin permiso para usar la cámara.' };
  }
  const res = source === 'camera' ? await ImagePicker.launchCameraAsync(opts) : await ImagePicker.launchImageLibraryAsync(opts);
  if (res.canceled || !res.assets[0]) return null;
  const a = res.assets[0];
  if (Platform.OS === 'web') {
    if (a.base64 && a.base64.length < 400_000) return { uri: `data:${a.mimeType ?? 'image/jpeg'};base64,${a.base64}` };
    return { uri: a.uri }; // válida mientras la página está abierta
  }
  return { uri: a.uri };
}
