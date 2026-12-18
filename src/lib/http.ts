import type { PostgrestError } from "@supabase/supabase-js";
import type { z } from "zod";

export type ApiError = {
  error: string;
  fieldErrors?: Record<string, string[]>;
};

export function jsonError(status: number, error: string, fieldErrors?: Record<string, string[]>) {
  return Response.json({ error, fieldErrors } satisfies ApiError, { status });
}

/**
 * Rejects cross-site requests to cookie-authenticated endpoints (CSRF defence in depth, on top of
 * SameSite cookies and the JSON content type, which forces a CORS preflight).
 */
export function rejectCrossSite(request: Request): Response | null {
  const fetchSite = request.headers.get("sec-fetch-site");
  if (fetchSite && fetchSite !== "same-origin" && fetchSite !== "none") {
    return jsonError(403, "Requests must come from this website.");
  }
  const origin = request.headers.get("origin");
  if (origin && new URL(origin).host !== new URL(request.url).host) {
    return jsonError(403, "Requests must come from this website.");
  }
  if (!request.headers.get("content-type")?.includes("application/json")) {
    return jsonError(415, "Send the request as JSON.");
  }
  return null;
}

/** Parses and validates a JSON body. Returns either the data or a ready-made 400/422 response. */
export async function readJson<T extends z.ZodType>(
  request: Request,
  schema: T,
): Promise<{ ok: true; data: z.infer<T> } | { ok: false; response: Response }> {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return { ok: false, response: jsonError(400, "The request body isn't valid JSON.") };
  }
  const result = schema.safeParse(body);
  if (!result.success) {
    const fieldErrors: Record<string, string[]> = {};
    for (const issue of result.error.issues) {
      const key = issue.path.join(".") || "_";
      (fieldErrors[key] ??= []).push(issue.message);
    }
    return { ok: false, response: jsonError(422, "Check the highlighted fields.", fieldErrors) };
  }
  return { ok: true, data: result.data };
}

/** Turns a database error into a response a person can act on. Never leaks SQL details. */
export function databaseErrorResponse(error: PostgrestError, context: { duplicate?: string } = {}) {
  switch (error.code) {
    case "23505":
      return jsonError(409, context.duplicate ?? "That already exists.");
    case "23503":
      return jsonError(409, "This record is still in use elsewhere, so it can't be changed that way.");
    case "23514":
    case "22023":
      // Our own CHECK triggers raise plain-language messages; constraint names are not shown.
      return jsonError(422, error.message.startsWith("new row") ? "Some values aren't allowed." : error.message);
    case "42501":
      return jsonError(403, "You don't have permission to do that.");
    case "P0002":
      return jsonError(404, error.message || "Not found.");
    default:
      console.error("Unexpected database error", { code: error.code, message: error.message });
      return jsonError(500, "Something went wrong on our side. Try again in a minute.");
  }
}
