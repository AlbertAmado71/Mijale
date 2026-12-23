import { ImageManipulator, SaveFormat } from 'expo-image-manipulator';
import * as ImagePicker from 'expo-image-picker';

/** Logos are stored and printed small; this keeps them sharp on a letter-size PDF. */
const MAX_WIDTH = 600;
/** Stay well under the database limit (1,000,000 characters). */
const MAX_DATA_URL = 700_000;

export type LogoSource = 'library' | 'camera';

/**
 * Let the user pick (or photograph) a logo and return it as a resized data URL.
 * Returns null if they cancel. Throws 'PERMISSION_DENIED' if access was refused.
 */
export async function pickLogo(source: LogoSource): Promise<string | null> {
  const perm =
    source === 'camera'
      ? await ImagePicker.requestCameraPermissionsAsync()
      : await ImagePicker.requestMediaLibraryPermissionsAsync();
  if (!perm.granted) throw new Error('PERMISSION_DENIED');

  const options: ImagePicker.ImagePickerOptions = { mediaTypes: ['images'], quality: 1 };
  const res =
    source === 'camera'
      ? await ImagePicker.launchCameraAsync(options)
      : await ImagePicker.launchImageLibraryAsync(options);
  if (res.canceled || !res.assets?.length) return null;

  const asset = res.assets[0];
  return shrinkToDataUrl(asset.uri, asset.width);
}

async function shrinkToDataUrl(uri: string, width?: number): Promise<string> {
  const ctx = ImageManipulator.manipulate(uri);
  if (!width || width > MAX_WIDTH) ctx.resize({ width: MAX_WIDTH });
  const image = await ctx.renderAsync();

  // PNG keeps transparent backgrounds (common for logos); fall back to JPEG if it is too big.
  const png = await image.saveAsync({ format: SaveFormat.PNG, base64: true });
  let dataUrl = `data:image/png;base64,${png.base64 ?? ''}`;
  if (dataUrl.length > MAX_DATA_URL) {
    const jpg = await image.saveAsync({ format: SaveFormat.JPEG, compress: 0.8, base64: true });
    dataUrl = `data:image/jpeg;base64,${jpg.base64 ?? ''}`;
  }
  if (dataUrl.length > MAX_DATA_URL) throw new Error('LOGO_TOO_LARGE');
  return dataUrl;
}

/** Job photos sent for a photo estimate: big enough to see detail, small enough to upload fast. */
const JOB_PHOTO_WIDTH = 1280;

/**
 * Take or pick a photo of the job and return it as base64 JPEG (no data: prefix).
 * Returns null if they cancel. Throws 'PERMISSION_DENIED' if access was refused.
 */
export async function pickJobPhoto(source: LogoSource): Promise<string | null> {
  const perm =
    source === 'camera'
      ? await ImagePicker.requestCameraPermissionsAsync()
      : await ImagePicker.requestMediaLibraryPermissionsAsync();
  if (!perm.granted) throw new Error('PERMISSION_DENIED');
  const options: ImagePicker.ImagePickerOptions = { mediaTypes: ['images'], quality: 1 };
  const res =
    source === 'camera'
      ? await ImagePicker.launchCameraAsync(options)
      : await ImagePicker.launchImageLibraryAsync(options);
  if (res.canceled || !res.assets?.length) return null;
  const asset = res.assets[0];
  const ctx = ImageManipulator.manipulate(asset.uri);
  const landscape = (asset.width ?? 0) >= (asset.height ?? 0);
  ctx.resize(landscape ? { width: JOB_PHOTO_WIDTH } : { height: JOB_PHOTO_WIDTH });
  const image = await ctx.renderAsync();
  const jpg = await image.saveAsync({ format: SaveFormat.JPEG, compress: 0.75, base64: true });
  return jpg.base64 ?? null;
}
