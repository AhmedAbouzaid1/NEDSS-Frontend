export const PROFILE_IMAGE_MAX_FILE_BYTES = 10 * 1024 * 1024;
export const PROFILE_IMAGE_MAX_DIMENSION = 512;
export const PROFILE_IMAGE_MAX_DATA_URL_LENGTH = 300_000;

export type ProfileImageError = 'NotImage' | 'FileTooLarge' | 'Unreadable';

export const PROFILE_IMAGE_ERROR_KEYS: Record<ProfileImageError, string> = {
  NotImage: 'NEDSS.COMMON.PROFILE_IMAGE_NOT_IMAGE',
  FileTooLarge: 'NEDSS.COMMON.PROFILE_IMAGE_FILE_TOO_LARGE',
  Unreadable: 'NEDSS.COMMON.PROFILE_IMAGE_UNREADABLE',
};

export function validateProfileImageFile(file: File | null | undefined): ProfileImageError | null {
  if (!file || !file.type || !file.type.startsWith('image/')) return 'NotImage';
  if (file.size > PROFILE_IMAGE_MAX_FILE_BYTES) return 'FileTooLarge';
  return null;
}

export function renderSquareProfileImage(
  img: HTMLImageElement,
  sx: number,
  sy: number,
  size: number
): string {
  const out = Math.max(1, Math.min(PROFILE_IMAGE_MAX_DIMENSION, Math.round(size)));
  const canvas = document.createElement('canvas');
  canvas.width = out;
  canvas.height = out;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw 'Unreadable' as ProfileImageError;
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, out, out);
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(img, sx, sy, size, size, 0, 0, out, out);
  let quality = 0.85;
  let dataUrl = canvas.toDataURL('image/jpeg', quality);
  while (dataUrl.length > PROFILE_IMAGE_MAX_DATA_URL_LENGTH && quality > 0.3) {
    quality -= 0.15;
    dataUrl = canvas.toDataURL('image/jpeg', quality);
  }
  if (dataUrl.length > PROFILE_IMAGE_MAX_DATA_URL_LENGTH) throw 'FileTooLarge' as ProfileImageError;
  return dataUrl;
}
