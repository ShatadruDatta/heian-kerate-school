import { describe, expect, it } from "vitest";
import {
  GALLERY_PATH_PATTERN,
  PHOTO_MAX_BYTES,
  VIDEO_MAX_BYTES,
  fileSizeLabel,
  galleryByAlbum,
  galleryFileProblem,
  galleryFileUrl,
  galleryItemFromRow,
  galleryPath,
} from "@/lib/gallery";
import { galleryDetailsSchema, galleryItemSchema, galleryUploadSchema } from "@/lib/validation/admin";

const ORG = "0b8b7c5e-3f0a-4c4e-9a59-1d2f3a4b5c6d";
const ID = "5f1e2d3c-4b5a-4968-8776-655443322110";

describe("galleryFileProblem", () => {
  it("accepts photos up to 10 MB and videos up to 50 MB", () => {
    expect(galleryFileProblem({ type: "image/jpeg", size: PHOTO_MAX_BYTES })).toBeNull();
    expect(galleryFileProblem({ type: "image/webp", size: 2048 })).toBeNull();
    expect(galleryFileProblem({ type: "video/mp4", size: VIDEO_MAX_BYTES })).toBeNull();
  });

  it("says how to fix a file that is too big", () => {
    expect(galleryFileProblem({ type: "image/png", size: PHOTO_MAX_BYTES + 1 })).toMatch(/up to 10 MB/);
    expect(galleryFileProblem({ type: "video/webm", size: VIDEO_MAX_BYTES + 1 })).toMatch(/up to 50 MB/);
  });

  it("refuses other file types, with a hint for iPhone MOV videos", () => {
    expect(galleryFileProblem({ type: "application/pdf", size: 10 })).toMatch(/JPEG, PNG or WebP/);
    expect(galleryFileProblem({ type: "image/svg+xml", size: 10 })).toMatch(/JPEG, PNG or WebP/);
    expect(galleryFileProblem({ type: "video/quicktime", size: 10 })).toMatch(/Save it as MP4/);
  });

  it("refuses an empty file", () => {
    expect(galleryFileProblem({ type: "image/jpeg", size: 0 })).toMatch(/empty/);
  });
});

describe("gallery paths and URLs", () => {
  it("builds a path the database accepts", () => {
    const path = galleryPath(ORG, ID, "video/mp4");
    expect(path).toBe(`${ORG}/${ID}.mp4`);
    expect(GALLERY_PATH_PATTERN.test(path)).toBe(true);
  });

  it("rejects paths that try to leave the folder", () => {
    expect(GALLERY_PATH_PATTERN.test(`${ORG}/../${ID}.jpg`)).toBe(false);
    expect(GALLERY_PATH_PATTERN.test(`${ORG}/${ID}.html`)).toBe(false);
  });

  it("points at the public bucket", () => {
    expect(galleryFileUrl("https://x.supabase.co/", `${ORG}/${ID}.jpg`)).toBe(
      `https://x.supabase.co/storage/v1/object/public/gallery/${ORG}/${ID}.jpg`,
    );
  });

  it("labels file sizes", () => {
    expect(fileSizeLabel(820 * 1024)).toBe("820 KB");
    expect(fileSizeLabel(2.4 * 1024 * 1024)).toBe("2.4 MB");
    expect(fileSizeLabel(48 * 1024 * 1024)).toBe("48 MB");
  });
});

describe("galleryByAlbum", () => {
  const row = (id: string, album: "class" | "grading" | "tournament" | "event") =>
    galleryItemFromRow(
      { id, title: id, caption: null, album, media: "photo", storage_path: `${ORG}/${ID}.jpg`, size_bytes: 1, created_at: "2026-12-22T00:00:00Z" },
      "https://x.supabase.co",
    );

  it("keeps the album order and leaves out empty albums", () => {
    const albums = galleryByAlbum([row("a", "tournament"), row("b", "class"), row("c", "tournament")]);
    expect(albums.map((a) => [a.label, a.items.map((i) => i.id)])).toEqual([
      ["Class photographs", ["b"]],
      ["Tournaments", ["a", "c"]],
    ]);
  });
});

describe("gallery validation", () => {
  it("checks the file before handing out an upload link", () => {
    expect(galleryUploadSchema.safeParse({ content_type: "image/jpeg", size: 1000 }).success).toBe(true);
    const tooBig = galleryUploadSchema.safeParse({ content_type: "image/jpeg", size: PHOTO_MAX_BYTES + 1 });
    expect(tooBig.success).toBe(false);
    expect(tooBig.error?.issues[0].message).toMatch(/up to 10 MB/);
    const wrongType = galleryUploadSchema.safeParse({ content_type: "text/html", size: 10 });
    expect(wrongType.error?.issues[0].message).toMatch(/JPEG, PNG or WebP/);
  });

  it("needs a title, an album and photo consent", () => {
    const empty = galleryDetailsSchema.safeParse({ title: " ", caption: "", album: "", consent: false });
    const messages = Object.fromEntries((empty.error?.issues ?? []).map((i) => [i.path[0], i.message]));
    expect(messages).toEqual({
      title: "Enter a title of at least 2 characters.",
      album: "Choose an album.",
      consent: "Confirm photo consent before you upload.",
    });
  });

  it("trims the title and turns an empty caption into none", () => {
    const parsed = galleryItemSchema.parse({ title: "  Winter grading ", caption: " ", album: "grading", consent: true, path: `${ORG}/${ID}.jpg` });
    expect(parsed).toMatchObject({ title: "Winter grading", caption: null, album: "grading" });
  });

  it("refuses a path the server didn't hand out", () => {
    expect(galleryItemSchema.safeParse({ title: "Kata", album: "class", consent: true, path: "../secret.jpg" }).success).toBe(false);
  });
});
