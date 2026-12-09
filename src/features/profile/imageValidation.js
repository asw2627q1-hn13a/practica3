// Client-side checks of the profile images (FE-21). Same rules as the API
// (PUT /users/{id}/images): PNG, JPEG, GIF or WebP, 5 MB at most.

export const ALLOWED_IMAGE_TYPES = ['image/png', 'image/jpeg', 'image/gif', 'image/webp']

export const MAX_IMAGE_BYTES = 5 * 1024 * 1024

/** Value for the `accept` attribute of the file inputs. */
export const IMAGE_ACCEPT = ALLOWED_IMAGE_TYPES.join(',')

/** Returns the error message for `file`, or null when it is valid (or there is no file). */
export function validateImage(file) {
  if (!file) return null
  if (!ALLOWED_IMAGE_TYPES.includes(file.type)) return 'El fitxer ha de ser una imatge PNG, JPEG, GIF o WebP.'
  if (file.size > MAX_IMAGE_BYTES) return 'La imatge no pot pesar més de 5 MB.'
  return null
}
