"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useId, useRef, useState, type DragEvent, type FormEvent } from "react";
import { Film, ImageUp, Upload, X } from "lucide-react";
import { Field, NativeSelect, TextField } from "@/components/form/field";
import { useJsonSubmit } from "@/components/form/use-json-submit";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import {
  GALLERY_ACCEPT,
  GALLERY_ALBUMS,
  GALLERY_BATCH_LIMIT,
  GALLERY_BUCKET,
  GALLERY_FILE_RULE,
  fileSizeLabel,
  galleryFileProblem,
} from "@/lib/gallery";
import type { ApiError } from "@/lib/http";
import { createClient } from "@/lib/supabase/client";
import { galleryDetailsSchema } from "@/lib/validation/admin";

type Picked = { key: string; file: File; preview: string | null; problem: string | null };
type Outcome = { uploaded: { photos: number; videos: number }; failed: { name: string; reason: string }[] };

/**
 * "Upload" on the Gallery section. Each file goes straight from the browser to Storage through a
 * one-off link from the server, then the server checks the stored file and lists it on /gallery.
 * Files go one at a time, so one failure doesn't stop the rest.
 */
export function GalleryUploadDialog() {
  const router = useRouter();
  const changed = useRef(false);
  const [session, setSession] = useState(0);

  return (
    <Dialog
      onOpenChange={(open) => {
        if (open) setSession((n) => n + 1);
        if (!open && changed.current) {
          changed.current = false;
          router.refresh();
        }
      }}
    >
      <DialogTrigger asChild>
        <Button size="sm">
          <Upload aria-hidden />
          Upload
        </Button>
      </DialogTrigger>
      <DialogContent className="max-w-xl">
        <UploadBody key={session} onUploaded={() => (changed.current = true)} />
      </DialogContent>
    </Dialog>
  );
}

function UploadBody({ onUploaded }: { onUploaded: () => void }) {
  const id = useId();
  const input = useRef<HTMLInputElement>(null);
  const [picked, setPicked] = useState<Picked[]>([]);
  const [title, setTitle] = useState("");
  const [caption, setCaption] = useState("");
  const [album, setAlbum] = useState("");
  const [consent, setConsent] = useState(false);
  const [errors, setErrors] = useState<Record<string, string[]>>({});
  const [dragging, setDragging] = useState(false);
  const [progress, setProgress] = useState<{ done: number; total: number; name: string } | null>(null);
  const [outcome, setOutcome] = useState<Outcome | null>(null);

  /** Once a field changes, its old error no longer applies. */
  function clearError(field: string) {
    setErrors((current) => (current[field]?.length ? { ...current, [field]: [] } : current));
  }

  // Previews are object URLs: release each one when its file is removed, and the rest on close.
  const previews = useRef(new Set<string>());
  useEffect(() => {
    const urls = previews.current;
    return () => urls.forEach((url) => URL.revokeObjectURL(url));
  }, []);

  function addFiles(list: FileList | null) {
    if (!list?.length) return;
    const room = GALLERY_BATCH_LIMIT - picked.length;
    const incoming = Array.from(list);
    const added = incoming.slice(0, Math.max(0, room)).map((file) => {
      const problem = galleryFileProblem(file);
      const preview = file.type.startsWith("image/") && !problem ? URL.createObjectURL(file) : null;
      if (preview) previews.current.add(preview);
      return { key: `${file.name}-${file.size}-${crypto.randomUUID()}`, file, preview, problem };
    });
    setPicked((current) => [...current, ...added]);
    setErrors((current) => ({
      ...current,
      files: incoming.length > room ? [`Upload up to ${GALLERY_BATCH_LIMIT} files at a time. The rest were left out.`] : [],
    }));
    if (input.current) input.current.value = "";
  }

  function removeFile(key: string) {
    setPicked((current) => {
      const gone = current.find((p) => p.key === key);
      if (gone?.preview) {
        URL.revokeObjectURL(gone.preview);
        previews.current.delete(gone.preview);
      }
      return current.filter((p) => p.key !== key);
    });
    setErrors((current) => ({ ...current, files: [] }));
  }

  function onDrop(event: DragEvent) {
    event.preventDefault();
    setDragging(false);
    addFiles(event.dataTransfer.files);
  }

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const found: Record<string, string[]> = {};
    if (picked.length === 0) found.files = ["Choose at least one photo or video."];
    else if (picked.some((p) => p.problem)) found.files = ["Remove the files marked below, then upload."];
    const details = galleryDetailsSchema.safeParse({ title, caption, album, consent });
    if (!details.success) {
      for (const issue of details.error.issues) {
        const key = String(issue.path[0] ?? "_");
        found[key] ??= [issue.message];
      }
    }
    setErrors(found);
    if (Object.keys(found).length) return;

    const supabase = createClient();
    const result: Outcome = { uploaded: { photos: 0, videos: 0 }, failed: [] };
    for (const [i, { file }] of picked.entries()) {
      setProgress({ done: i, total: picked.length, name: file.name });
      const reason = await uploadOne(supabase, file, { title, caption, album, consent: true });
      if (reason) result.failed.push({ name: file.name, reason });
      else if (file.type.startsWith("video/")) result.uploaded.videos += 1;
      else result.uploaded.photos += 1;
    }
    setProgress(null);
    if (result.uploaded.photos + result.uploaded.videos > 0) onUploaded();
    setOutcome(result);
  }

  if (outcome) return <UploadOutcome outcome={outcome} />;

  const busy = progress !== null;
  return (
    <form onSubmit={onSubmit} noValidate className="grid gap-5" aria-busy={busy}>
      <div className="grid gap-1.5">
        <DialogTitle>Upload to the gallery</DialogTitle>
        <DialogDescription>Photos and videos appear on the website’s Gallery page as soon as they’re uploaded.</DialogDescription>
      </div>

      <fieldset disabled={busy} className="grid gap-5">
        <div className="grid gap-2">
          <p id={`${id}-files-label`} className="text-[13px] font-bold">
            Photos or videos
          </p>
          <div
            onDragOver={(event) => {
              event.preventDefault();
              setDragging(true);
            }}
            onDragLeave={() => setDragging(false)}
            onDrop={onDrop}
            data-dragging={dragging || undefined}
            className="grid justify-items-center gap-2 rounded-md border border-dashed border-warm/60 bg-field px-4 py-5 text-center data-dragging:border-vermilion data-dragging:bg-paper"
          >
            <ImageUp className="size-6 text-warm" aria-hidden />
            <label htmlFor={`${id}-files`} className="cursor-pointer font-semibold text-ink underline underline-offset-2 hover:text-vermilion">
              Choose files
              <span className="font-normal text-warm no-underline"> or drop them here</span>
            </label>
            <input
              ref={input}
              id={`${id}-files`}
              type="file"
              multiple
              accept={GALLERY_ACCEPT}
              onChange={(event) => addFiles(event.target.files)}
              aria-describedby={`${id}-files-hint${errors.files?.length ? ` ${id}-files-error` : ""}`}
              aria-invalid={errors.files?.length ? true : undefined}
              className="sr-only"
            />
            <p id={`${id}-files-hint`} className="text-sm text-muted-foreground">
              {GALLERY_FILE_RULE} Up to {GALLERY_BATCH_LIMIT} at a time.
            </p>
          </div>
          {errors.files?.length ? (
            <p id={`${id}-files-error`} className="text-sm text-destructive">
              {errors.files[0]}
            </p>
          ) : null}
          {picked.length ? (
            <ul aria-labelledby={`${id}-files-label`} className="grid gap-1.5">
              {picked.map((p) => (
                <li key={p.key} className="flex items-center gap-3 rounded-md border border-washi bg-ivory p-2">
                  <span className="grid size-12 shrink-0 place-items-center overflow-hidden rounded bg-sand">
                    {p.preview ? (
                      // eslint-disable-next-line @next/next/no-img-element -- a local preview (blob: URL), not an optimisable image
                      <img src={p.preview} alt="" className="size-full object-cover" />
                    ) : (
                      <Film className="size-5 text-warm" aria-hidden />
                    )}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-semibold">{p.file.name}</span>
                    <span className={p.problem ? "block text-sm text-destructive" : "block text-sm text-warm"}>
                      {p.problem ?? `${p.file.type.startsWith("video/") ? "Video" : "Photo"}, ${fileSizeLabel(p.file.size)}`}
                    </span>
                  </span>
                  <Button type="button" variant="ghost" size="icon-sm" onClick={() => removeFile(p.key)}>
                    <X aria-hidden />
                    <span className="sr-only">Remove {p.file.name}</span>
                  </Button>
                </li>
              ))}
            </ul>
          ) : null}
        </div>

        <TextField
          id={`${id}-title`}
          name="title"
          label="Title"
          value={title}
          onChange={(event) => {
            setTitle(event.target.value);
            clearError("title");
          }}
          maxLength={80}
          hint={picked.length > 1 ? "Shown under each of these files, e.g. Winter grading 2026." : "Shown under the photo or video, e.g. Winter grading 2026."}
          error={errors.title}
        />
        <Field id={`${id}-album`} label="Album" error={errors.album}>
          <NativeSelect
            id={`${id}-album`}
            name="album"
            value={album}
            onChange={(event) => {
              setAlbum(event.target.value);
              clearError("album");
            }}
            aria-invalid={errors.album?.length ? true : undefined}
            aria-describedby={errors.album?.length ? `${id}-album-error` : undefined}
          >
            <option value="" disabled>
              Choose an album
            </option>
            {GALLERY_ALBUMS.map((a) => (
              <option key={a.value} value={a.value}>
                {a.label}
              </option>
            ))}
          </NativeSelect>
        </Field>
        <TextField
          id={`${id}-caption`}
          name="caption"
          label="Caption"
          optional
          value={caption}
          onChange={(event) => {
            setCaption(event.target.value);
            clearError("caption");
          }}
          maxLength={160}
          hint="For example: Junior batch, Dum Dum."
          error={errors.caption}
        />

        <div className="grid gap-1.5">
          <label
            htmlFor={`${id}-consent`}
            className="flex items-start gap-3 rounded-md border border-washi bg-field p-3.5 has-[[aria-invalid=true]]:border-destructive"
          >
            <input
              id={`${id}-consent`}
              name="consent"
              type="checkbox"
              checked={consent}
              onChange={(event) => {
                setConsent(event.target.checked);
                clearError("consent");
              }}
              aria-invalid={errors.consent?.length ? true : undefined}
              aria-describedby={errors.consent?.length ? `${id}-consent-error` : undefined}
              className="mt-0.5 size-5 shrink-0 accent-vermilion"
            />
            <span>
              <span className="font-semibold">Every student who can be seen has photo consent</span>
              <span className="mt-0.5 block text-sm text-warm">
                Their family opted in at admission. If you’re not sure about someone, leave that file out.
              </span>
            </span>
          </label>
          {errors.consent?.length ? (
            <p id={`${id}-consent-error`} className="text-sm text-destructive">
              {errors.consent[0]}
            </p>
          ) : null}
        </div>
      </fieldset>

      <div className="flex flex-wrap items-center justify-end gap-2.5">
        {progress ? (
          <p role="status" className="mr-auto text-sm text-warm tabular-nums">
            Uploading {progress.done + 1} of {progress.total}…
          </p>
        ) : null}
        <DialogClose asChild>
          <Button type="button" variant="outline" disabled={busy}>
            Cancel
          </Button>
        </DialogClose>
        <Button type="submit" disabled={busy}>
          {busy ? "Uploading…" : picked.length > 1 ? `Upload ${picked.length} files` : "Upload"}
        </Button>
      </div>
    </form>
  );
}

/** Uploads one file and lists it. Returns why it failed, or null. */
async function uploadOne(
  supabase: ReturnType<typeof createClient>,
  file: File,
  details: { title: string; caption: string; album: string; consent: true },
): Promise<string | null> {
  try {
    const link = await postJson<{ path: string; token: string }>("/api/admin/gallery/uploads", {
      content_type: file.type,
      size: file.size,
    });
    if (!link.ok) return link.error;

    const { error } = await supabase.storage.from(GALLERY_BUCKET).uploadToSignedUrl(link.data.path, link.data.token, file, {
      contentType: file.type,
    });
    if (error) return "The upload didn’t finish. Check your connection and try again.";

    const saved = await postJson("/api/admin/gallery", { ...details, path: link.data.path });
    return saved.ok ? null : saved.error;
  } catch {
    return "You appear to be offline. Check your connection and try again.";
  }
}

async function postJson<T = unknown>(url: string, body: unknown): Promise<{ ok: true; data: T } | { ok: false; error: string }> {
  const response = await fetch(url, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) });
  const payload = (await response.json().catch(() => ({}))) as T & Partial<ApiError>;
  if (!response.ok) {
    const fieldError = payload.fieldErrors ? Object.values(payload.fieldErrors)[0]?.[0] : undefined;
    return { ok: false, error: fieldError ?? payload.error ?? "Something went wrong. Try again." };
  }
  return { ok: true, data: payload };
}

function UploadOutcome({ outcome }: { outcome: Outcome }) {
  const { photos, videos } = outcome.uploaded;
  const count = (n: number, one: string) => `${n} ${one}${n === 1 ? "" : "s"}`;
  const parts = [photos ? count(photos, "photo") : null, videos ? count(videos, "video") : null].filter(Boolean);
  const any = parts.length > 0;
  return (
    <>
      <DialogTitle>{any ? "Uploaded" : "Nothing was uploaded"}</DialogTitle>
      <DialogDescription>
        {any ? (
          <>
            {parts.join(" and ")} {photos + videos === 1 ? "is" : "are"} on the{" "}
            <Link href="/gallery" target="_blank" className="font-semibold text-ink underline underline-offset-2 hover:text-vermilion">
              Gallery page
            </Link>{" "}
            now.
          </>
        ) : (
          "None of the files could be added."
        )}
      </DialogDescription>
      {outcome.failed.length ? (
        <Alert variant="destructive">
          <AlertDescription>
            <p className="font-semibold">{outcome.failed.length === 1 ? "This file wasn’t added:" : "These files weren’t added:"}</p>
            <ul className="mt-1 grid gap-1">
              {outcome.failed.map((f, i) => (
                <li key={`${f.name}-${i}`}>
                  <span className="font-semibold">{f.name}</span>: {f.reason}
                </li>
              ))}
            </ul>
          </AlertDescription>
        </Alert>
      ) : null}
      <DialogClose asChild>
        <Button type="button" className="justify-self-end">
          Done
        </Button>
      </DialogClose>
    </>
  );
}

/** "Remove" on a gallery row, with a confirmation. */
export function RemoveGalleryItem({ id, title }: { id: string; title: string }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const { submit, pending, error } = useJsonSubmit();

  async function remove() {
    const result = await submit(`/api/admin/gallery/${id}`, "DELETE");
    if (!result.ok) return;
    setOpen(false);
    router.refresh();
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="outline" size="sm" aria-label={`Remove ${title}`}>
          Remove
        </Button>
      </DialogTrigger>
      <DialogContent>
        <div className="grid gap-1.5">
          <DialogTitle>Remove from the gallery?</DialogTitle>
          <DialogDescription>
            “{title}” comes off the Gallery page and the file is deleted. This can’t be undone.
          </DialogDescription>
        </div>
        {error ? (
          <Alert variant="destructive">
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        ) : null}
        <div className="flex flex-wrap justify-end gap-2.5">
          <DialogClose asChild>
            <Button type="button" variant="outline">
              Cancel
            </Button>
          </DialogClose>
          <Button type="button" variant="destructive" onClick={remove} disabled={pending}>
            {pending ? "Removing…" : "Remove"}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
