import { File, Paths } from 'expo-file-system';
import * as ImagePicker from 'expo-image-picker';
import { Platform } from 'react-native';
import { uid } from './nutrition';

const web = Platform.OS === 'web';
/** iOS moves the app's folder on updates, so only the file name is stored and the full path is rebuilt here. */
export const photoUri = (src: string) => (src.startsWith('data:') ? src : new File(Paths.document, src).uri);

/** Browser preview only: shrink so it fits in browser storage. */
async function shrink(uri: string, max = 640, quality = 0.7): Promise<string> {
  const img = new (globalThis as any).Image(); img.src = uri; await img.decode();
  const k = Math.min(1, max / Math.max(img.width, img.height)), c = (globalThis as any).document.createElement('canvas');
  c.width = img.width * k; c.height = img.height * k; c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
  return c.toDataURL('image/jpeg', quality);
}
/** Returns the saved photo's source, null if cancelled, or 'denied' when the camera is blocked. */
export async function pickPhoto(from: 'camera' | 'library'): Promise<string | null | 'denied'> {
  if (from === 'camera' && !web) { const p = await ImagePicker.requestCameraPermissionsAsync(); if (!p.granted) return 'denied'; }
  const opts: ImagePicker.ImagePickerOptions = { mediaTypes: ['images'], quality: 0.6, exif: false };
  const r = from === 'camera' && !web ? await ImagePicker.launchCameraAsync(opts) : await ImagePicker.launchImageLibraryAsync(opts);
  if (r.canceled || !r.assets?.[0]) return null;
  if (web) return shrink(r.assets[0].uri);
  const name = `photo-${uid()}.jpg`;
  await new File(r.assets[0].uri).copy(new File(Paths.document, name));
  return name;
}
export function deletePhoto(src: string) { if (web) return; try { const f = new File(Paths.document, src); if (f.exists) f.delete(); } catch { /* already gone */ } }

/** A photo to read, as JPEG base64. Never saved. In a browser it is redrawn first, which also strips the location. */
export async function mealPhoto(from: 'camera' | 'library'): Promise<string | null | 'denied'> {
  if (from === 'camera' && !web) { const p = await ImagePicker.requestCameraPermissionsAsync(); if (!p.granted) return 'denied'; }
  const opts: ImagePicker.ImagePickerOptions = { mediaTypes: ['images'], quality: 0.4, exif: false, base64: !web };
  const r = from === 'camera' ? await ImagePicker.launchCameraAsync(opts) : await ImagePicker.launchImageLibraryAsync(opts), a = r.canceled ? null : r.assets?.[0];
  if (!a) return null;
  if (web) return (await shrink(a.uri, 1100, 0.82)).split(',')[1];
  if (!a.base64) throw new Error('no picture');
  return a.base64;
}
