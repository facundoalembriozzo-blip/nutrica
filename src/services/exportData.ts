import { File, Paths } from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import { Platform } from 'react-native';
import type { Db } from '../data/db/types';
import { exportAll } from '../data/repo';

/** Exporta todos los datos del usuario a un archivo JSON (descarga en web, compartir en el teléfono). */
export async function exportToFile(db: Db): Promise<string> {
  const data = await exportAll(db);
  const json = JSON.stringify(data, null, 2);
  const name = `nutrica-export-${new Date().toISOString().slice(0, 10)}.json`;
  if (Platform.OS === 'web') {
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = name;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 5000);
    return name;
  }
  const file = new File(Paths.cache, name);
  if (file.exists) file.delete();
  file.create();
  file.write(json);
  if (await Sharing.isAvailableAsync()) await Sharing.shareAsync(file.uri, { mimeType: 'application/json', dialogTitle: 'Exportar datos de NUTRICA' });
  return file.uri;
}
