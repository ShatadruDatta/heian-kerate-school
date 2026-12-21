/**
 * Gallery rules shared by the upload dialog, the API routes and the public page. The storage
 * bucket and the gallery_items table enforce the same file types and the 50 MB ceiling.
 */

export const GALLERY_BUCKET = "gallery";

export const GALLERY_ALBUMS = [
  { value: "class", label: "Class photographs" },
  { value: "grading", label: "Belt examinations" },
  { value: "tournament", label: "Tournaments" },
  { value: "event", label: "Events" },
] as const;

export type GalleryAlbum = (typeof GALLERY_ALBUMS)[number]["value"];
export type GalleryMedia = "photo" | "video";

export function albumLabel(album: GalleryAlbum): string {
  return GALLERY_ALBUMS.find((a) => a.value === album)?.label ?? album;
}

const MB = 1024 * 1024;
export const PHOTO_MAX_BYTES = 10 * MB;
export const VIDEO_MAX_BYTES = 50 * MB;

export const GALLERY_FILE_TYPES = {
  "image/jpeg": { extension: "jpg", media: "photo" },
  "image/png": { extension: "png", media: "photo" },
  "image/webp": { extension: "webp", media: "photo" },
  "video/mp4": { extension: "mp4", media: "video" },
  "video/webm": { extension: "webm", media: "video" },
} as const satisfies Record<string, { extension: string; media: GalleryMedia }>;

export type GalleryContentType = keyof typeof GALLERY_FILE_TYPES;

/** For the file input's `accept`. */
export const GALLERY_ACCEPT = Object.keys(GALLERY_FILE_TYPES).join(",");

export const GALLERY_FILE_RULE = "Photos: JPEG, PNG or WebP up to 10 MB. Videos: MP4 or WebM up to 50 MB.";

/** At most this many files in one upload. */
export const GALLERY_BATCH_LIMIT = 10;

export function isGalleryContentType(type: string): type is GalleryContentType {
  return Object.hasOwn(GALLERY_FILE_TYPES, type);
}

export function mediaFor(type: GalleryContentType): GalleryMedia {
  return GALLERY_FILE_TYPES[type].media;
}

/** Why a file can't go in the gallery, or null if it can. */
export function galleryFileProblem(file: { type: string; size: number }): string | null {
  if (!isGalleryContentType(file.type)) {
    return file.type === "video/quicktime"
      ? "MOV videos don't play in every browser. Save it as MP4 and upload that."
      : "Use a JPEG, PNG or WebP photo, or an MP4 or WebM video.";
  }
  if (file.size <= 0) return "This file is empty.";
  const video = mediaFor(file.type) === "video";
  const limit = video ? VIDEO_MAX_BYTES : PHOTO_MAX_BYTES;
  if (file.size > limit) {
    return video ? "Videos can be up to 50 MB. Trim or compress this one." : "Photos can be up to 10 MB. Resize this one.";
  }
  return null;
}

/** "<organization id>/<random id>.<extension>": the server picks it, the database checks it. */
export const GALLERY_PATH_PATTERN = /^[0-9a-f-]{36}\/[0-9a-f-]{36}\.(jpg|png|webp|mp4|webm)$/;

export function galleryPath(organizationId: string, id: string, type: GalleryContentType): string {
  return `${organizationId}/${id}.${GALLERY_FILE_TYPES[type].extension}`;
}

/** "2.4 MB", "820 KB". */
export function fileSizeLabel(bytes: number): string {
  if (bytes >= MB) return `${(bytes / MB).toFixed(bytes >= 10 * MB ? 0 : 1)} MB`;
  return `${Math.max(1, Math.round(bytes / 1024))} KB`;
}

/** Public URL of a file in the gallery bucket. */
export function galleryFileUrl(supabaseUrl: string, path: string): string {
  return `${supabaseUrl.replace(/\/+$/, "")}/storage/v1/object/public/${GALLERY_BUCKET}/${path}`;
}

export type GalleryItem = {
  id: string;
  title: string;
  caption: string | null;
  album: GalleryAlbum;
  media: GalleryMedia;
  url: string;
  sizeBytes: number;
  createdAt: string;
};

/** Columns to select for a GalleryItem. */
export const GALLERY_COLUMNS = "id, title, caption, album, media, storage_path, size_bytes, created_at";

export function galleryItemFromRow(
  row: {
    id: string;
    title: string;
    caption: string | null;
    album: GalleryAlbum;
    media: GalleryMedia;
    storage_path: string;
    size_bytes: number;
    created_at: string;
  },
  supabaseUrl: string,
): GalleryItem {
  return {
    id: row.id,
    title: row.title,
    caption: row.caption,
    album: row.album,
    media: row.media,
    url: galleryFileUrl(supabaseUrl, row.storage_path),
    sizeBytes: row.size_bytes,
    createdAt: row.created_at,
  };
}

/** Albums in their fixed order, each with its items, leaving out empty albums. */
export function galleryByAlbum(items: GalleryItem[]) {
  return GALLERY_ALBUMS.map((album) => ({ ...album, items: items.filter((item) => item.album === album.value) })).filter(
    (album) => album.items.length > 0,
  );
}
