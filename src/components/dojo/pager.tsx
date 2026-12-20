import Link from "next/link";
import { cn } from "@/lib/utils";

type Query = Record<string, string | string[] | undefined>;

/** Reads `?page=` as a 1-based page number, clamped to the pages that exist. */
export function pageOf(query: Query, total: number, size: number) {
  const pages = Math.max(1, Math.ceil(total / size));
  const raw = Number(typeof query.page === "string" ? query.page : 1);
  const page = Number.isInteger(raw) ? Math.min(Math.max(raw, 1), pages) : 1;
  return { page, pages, start: (page - 1) * size, end: Math.min(page * size, total) };
}

/** `path` with the current filters kept, back on page 1, and `changes` applied (`undefined` removes a filter). */
export function filterHref(path: string, query: Query, changes: Record<string, string | undefined> = {}) {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(query)) {
    if (key !== "page" && typeof value === "string" && value !== "") params.set(key, value);
  }
  for (const [key, value] of Object.entries(changes)) {
    if (value === undefined) params.delete(key);
    else params.set(key, value);
  }
  const search = params.toString();
  return search ? `${path}?${search}` : path;
}

const hrefFor = (path: string, query: Query, page: number) => filterHref(path, query, { page: page > 1 ? String(page) : undefined });

/** Previous / next links for a long list; keeps the current filters in the URL. */
export function Pager({
  path,
  query,
  page,
  pages,
  start,
  end,
  total,
  noun,
}: {
  path: string;
  query: Query;
  page: number;
  pages: number;
  start: number;
  end: number;
  total: number;
  noun: string;
}) {
  if (pages <= 1) return null;
  const link = "inline-flex h-10 items-center rounded-md border border-ink px-3 text-sm font-bold hover:bg-ink hover:text-ivory";
  const off = "pointer-events-none border-washi text-warm";
  return (
    <nav aria-label={`${noun} pages`} className="flex flex-wrap items-center justify-between gap-3 border-t border-washi px-4 pt-4 sm:px-[22px]">
      <p className="text-sm text-warm tabular-nums">
        Showing {start + 1}–{end} of {total}
      </p>
      <div className="flex gap-2">
        <Link
          href={hrefFor(path, query, page - 1)}
          aria-disabled={page === 1}
          tabIndex={page === 1 ? -1 : undefined}
          className={cn(link, page === 1 && off)}
        >
          Previous
        </Link>
        <Link
          href={hrefFor(path, query, page + 1)}
          aria-disabled={page === pages}
          tabIndex={page === pages ? -1 : undefined}
          className={cn(link, page === pages && off)}
        >
          Next
        </Link>
      </div>
    </nav>
  );
}
