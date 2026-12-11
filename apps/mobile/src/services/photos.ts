import { Directory, File, Paths } from 'expo-file-system';
import { ImageManipulator, SaveFormat } from 'expo-image-manipulator';
import * as ImagePicker from 'expo-image-picker';

/**
 * Plant cover photos (SPECS 4.9): stored only on the device, in the app's documents folder. The picker is asked for
 * no EXIF and every image is re-encoded, which drops EXIF/GPS (REQ-ID-01, golden rule 6).
 */
const ORIGINAL_MAX = 1600;
const THUMB_MAX = 400;

export type PickedPhoto = { uri: string; width: number; height: number };
export type SavedPhoto = { path: string; thumbPath: string; width: number; height: number };

export async function pickPhoto(source: 'camera' | 'library'): Promise<PickedPhoto | null> {
  const permission = source === 'camera' ? await ImagePicker.requestCameraPermissionsAsync() : await ImagePicker.requestMediaLibraryPermissionsAsync();
  if (!permission.granted) return null;
  const options: ImagePicker.ImagePickerOptions = { mediaTypes: ['images'], exif: false, quality: 1, allowsEditing: true, aspect: [1, 1] };
  const result = source === 'camera' ? await ImagePicker.launchCameraAsync(options) : await ImagePicker.launchImageLibraryAsync(options);
  if (result.canceled) return null;
  const asset = result.assets[0];
  return asset ? { uri: asset.uri, width: asset.width, height: asset.height } : null;
}

async function render(uri: string, longSide: number, width: number, height: number, quality: number) {
  const ctx = ImageManipulator.manipulate(uri);
  if (Math.max(width, height) > longSide) ctx.resize(width >= height ? { width: longSide } : { height: longSide });
  const ref = await ctx.renderAsync();
  return ref.saveAsync({ format: SaveFormat.JPEG, compress: quality });
}

/**
 * Resizes (1600 px, JPEG 0.85) into documents/photos/<plantId>/ (included in OS backups) and writes a 400 px thumbnail
 * into the cache folder (outside backups, SPECS 4.9; regenerable, so lists fall back to the original if it is gone).
 */
export async function savePlantPhoto(picked: PickedPhoto, plantId: string, photoId: string): Promise<SavedPhoto> {
  const dir = new Directory(Paths.document, 'photos', plantId);
  dir.create({ intermediates: true, idempotent: true });
  const original = await render(picked.uri, ORIGINAL_MAX, picked.width, picked.height, 0.85);
  const thumb = await render(original.uri, THUMB_MAX, original.width, original.height, 0.8);
  const target = new File(dir, `${photoId}.jpg`);
  const thumbDir = new Directory(Paths.cache, 'thumbs');
  thumbDir.create({ intermediates: true, idempotent: true });
  const thumbTarget = new File(thumbDir, `${photoId}.jpg`);
  new File(original.uri).moveSync(target);
  new File(thumb.uri).moveSync(thumbTarget);
  return { path: target.uri, thumbPath: thumbTarget.uri, width: original.width, height: original.height };
}

/** Thumbnail for lists when it exists, else the original (never decode full photos in lists when avoidable, SPECS 4.5). */
export function listImage(path: string): string {
  const name = path.split('/').pop() ?? '';
  const thumb = new File(Paths.cache, 'thumbs', name);
  return thumb.exists ? thumb.uri : path;
}
