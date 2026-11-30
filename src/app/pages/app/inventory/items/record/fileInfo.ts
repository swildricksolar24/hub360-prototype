import { hashOf, isImage, PEOPLE, type FileType, type FileVersion, type Item, type ItemFile } from '../itemData';

/**
 * The File Viewer's details (Figma 1167:59921, ITEMS.md §3): tag, where the file is used, size, version and earlier
 * versions. The sample files don't carry these, so a missing value is made up from the file's id (the same on every
 * load); Upload New Version, Restore and uploads store real ones on the file.
 */

/** How many earlier versions a file keeps. */
export const KEEP_VERSIONS = 3;

// Sample sizes by type, in bytes (a folder and a link have none)
const SIZE_RANGE: Record<FileType, [number, number]> = {
  Folder: [0, 0],
  url: [0, 0],
  pdf: [300_000, 3_200_000],
  png: [800_000, 6_000_000],
  jpg: [800_000, 6_000_000],
  mov: [24_000_000, 180_000_000],
  doc: [40_000, 420_000],
  xls: [60_000, 900_000],
  ppt: [2_000_000, 14_000_000],
};

export function fileSize(f: ItemFile): number {
  if (f.size != null) return f.size;
  const [min, max] = SIZE_RANGE[f.type];
  return max ? min + (hashOf(f.id) % (max - min)) : 0;
}

/** "1.1 MB", "240 KB"; empty when the file has no size (a link). */
export function formatSize(bytes: number) {
  if (!bytes) return '';
  return bytes >= 1_000_000 ? `${(bytes / 1_000_000).toFixed(1)} MB` : `${Math.max(1, Math.round(bytes / 1000))} KB`;
}

export const fileVersion = (f: ItemFile) => f.version ?? 1 + (hashOf(`${f.id}:v`) % 3);

const formatDate = (ms: number) => new Date(ms).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });

/** The earlier versions kept, newest first: the file's own, or sample ones a few weeks apart before its last change. */
export function fileVersions(f: ItemFile): FileVersion[] {
  if (f.versions) return f.versions;
  const current = fileVersion(f);
  const base = Date.parse(f.modified) || Date.now();
  const h = hashOf(`${f.id}:history`);
  return Array.from({ length: Math.min(KEEP_VERSIONS, current - 1) }, (_, k) => ({
    version: current - 1 - k,
    modified: formatDate(base - (k + 1) * (18 + (h % 20)) * 86_400_000),
    modifiedBy: PEOPLE[(h + k + 1) % PEOPLE.length],
    size: Math.round(fileSize(f) * (0.8 + ((h >> (k + 2)) % 20) / 100)),
  }));
}

/** When and by whom the file first came in: its oldest kept version, else its last change. */
export function uploaded(f: ItemFile) {
  const oldest = fileVersions(f).at(-1);
  return oldest ? `${oldest.modified} · ${oldest.modifiedBy}` : `${f.modified} · ${f.modifiedBy}`;
}

/** Figma's Tag: what kind of file it is, from its name and type. */
export function fileTag(f: ItemFile) {
  const name = f.name.toLowerCase();
  if (/data ?sheet|spec/.test(name)) return 'Spec sheet';
  if (/certific/.test(name)) return 'Certificate';
  if (/warrant/.test(name)) return 'Warranty';
  if (isImage(f.type)) return 'Photo';
  const byType: Partial<Record<FileType, string>> = { mov: 'Video', url: 'Link', xls: 'Spreadsheet', ppt: 'Presentation', pdf: 'Document', doc: 'Document' };
  return byType[f.type] ?? 'File';
}

const stem = (name: string) => (name.includes('.') ? name.slice(0, name.lastIndexOf('.')) : name).toLowerCase();

/** Figma's Used as: where the item record shows this file, if anywhere. */
export function usedAs(f: ItemFile, item: Item) {
  const uses: string[] = [];
  if (item.profileImage === f.name) uses.push('Profile image');
  if (item.images.some(n => stem(n) === f.name.toLowerCase())) uses.push('Image on Details tab');
  if (item.specSheet && (stem(item.specSheet) === f.name.toLowerCase() || fileTag(f) === 'Spec sheet')) uses.push('Spec sheet on Details tab');
  return uses.length ? uses.join(', ') : 'Not used elsewhere on this item';
}
