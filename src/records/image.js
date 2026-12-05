// Préparation d'une preuve : image réduite à 1600 px et réencodée en JPEG.
// Le réencodage par canvas supprime toutes les métadonnées (dont la position GPS).
export const COTE_MAX = 1600

/** Dimensions réduites en gardant les proportions. Pur et testé. */
export function dimensionsReduites(largeur, hauteur, max = COTE_MAX) {
  const ratio = Math.min(1, max / Math.max(largeur, hauteur))
  return { largeur: Math.round(largeur * ratio), hauteur: Math.round(hauteur * ratio) }
}

/** Fichier image → Blob JPEG réduit, sans métadonnées. Navigateur uniquement. */
export async function preparerPreuve(fichier) {
  const image = await createImageBitmap(fichier, { imageOrientation: 'from-image' })
  const { largeur, hauteur } = dimensionsReduites(image.width, image.height)
  const canvas = document.createElement('canvas')
  canvas.width = largeur
  canvas.height = hauteur
  canvas.getContext('2d').drawImage(image, 0, 0, largeur, hauteur)
  image.close()
  return new Promise((ok, ko) => canvas.toBlob((b) => (b ? ok(b) : ko(new Error('image'))), 'image/jpeg', 0.85))
}
