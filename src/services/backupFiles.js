import * as DocumentPicker from 'expo-document-picker';
import { File } from 'expo-file-system';
import { StorageAccessFramework } from 'expo-file-system/legacy';
import { MAX_BACKUP_BYTES, validateBackup } from './backup.js';
import { localDate } from '../utils/date.js';

export async function saveExport(mimeType, contents) {
  const folder = await StorageAccessFramework.requestDirectoryPermissionsAsync();
  if (!folder.granted) return false;
  const suffix = new Date().toISOString().slice(11, 23).replace(/\D/g, '');
  const file = await StorageAccessFramework.createFileAsync(folder.directoryUri,
    'Monthmark-' + localDate() + '-' + suffix, mimeType);
  try {
    await StorageAccessFramework.writeAsStringAsync(file, contents);
  } catch (error) {
    try {
      await StorageAccessFramework.deleteAsync(file);
    } catch {
      // Some document providers do not support deleting files.
    }
    throw error;
  }
  return true;
}

export async function pickBackup() {
  const result = await DocumentPicker.getDocumentAsync({ type: '*/*', copyToCacheDirectory: true });
  if (result.canceled) return null;
  const asset = result.assets[0];
  const file = new File(asset.uri);
  try {
    if (Math.max(asset.size ?? 0, file.size ?? 0) > MAX_BACKUP_BYTES) throw new Error('This backup exceeds 32 MB.');
    return validateBackup(await file.text());
  } finally {
    try {
      file.delete();
    } catch {
      // Android can clear the temporary picker copy through its cache.
    }
  }
}
