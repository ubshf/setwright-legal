import { Capacitor } from '@capacitor/core';
import { Directory, Filesystem } from '@capacitor/filesystem';
import { Share } from '@capacitor/share';

export async function saveExport(contents, filename, mimeType) {
  if (Capacitor.isNativePlatform()) {
    const bytes = new TextEncoder().encode(contents);
    let binary = '';
    for (let offset = 0; offset < bytes.length; offset += 8192) {
      binary += String.fromCharCode(...bytes.subarray(offset, offset + 8192));
    }
    const path = `exports/${filename}`;
    const file = await Filesystem.writeFile({ path, data: btoa(binary), directory: Directory.Cache, recursive: true });
    await Share.share({ title: filename, url: file.uri, dialogTitle: 'Setwright-Datei sichern' });
    return;
  }
  const url = URL.createObjectURL(new Blob([contents], { type: mimeType }));
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 4000);
}
