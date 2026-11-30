/**
 * Item photos, shared by Details › Images and the File Viewer. The prototype keeps only file names, so a photo's
 * picture is either one added this session (an object URL) or one of the sample photos.
 */

/** Pictures of photos added this session, by file name (a reload drops these). */
export const imagePreviews = new Map<string, string>();

/**
 * The sample items' photos (assets/item-photos, credited in its CREDITS.md), by file: "Front View.jpg" shows
 * front-view.jpg.
 */
const SAMPLE_PHOTOS = Object.fromEntries(
  Object.entries(import.meta.glob<string>('../../../../../assets/item-photos/*.jpg', { eager: true, import: 'default' })).map(([path, url]) => [path.split('/').pop()!, url]),
);

/** The picture for a photo's file name ("Front View.jpg"), if there is one. */
export const photoFor = (name: string): string | undefined => imagePreviews.get(name) ?? SAMPLE_PHOTOS[name.toLowerCase().replace(/\s+/g, '-')];
