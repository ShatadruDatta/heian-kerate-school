import { z } from "zod";

/**
 * Normalises an Indian mobile number to E.164 (+91XXXXXXXXXX).
 * Accepts "98123 45678", "+91 98123-45678", "09812345678", "919812345678". Returns null if invalid.
 */
export function normalizeIndianMobile(input: string): string | null {
  const digits = input.replace(/[^\d]/g, "");
  let national: string;
  if (digits.length === 10) national = digits;
  else if (digits.length === 11 && digits.startsWith("0")) national = digits.slice(1);
  else if (digits.length === 12 && digits.startsWith("91")) national = digits.slice(2);
  else return null;
  return /^[6-9]\d{9}$/.test(national) ? `+91${national}` : null;
}

export const indianMobile = z
  .string()
  .trim()
  .transform((value, ctx) => {
    const normalized = normalizeIndianMobile(value);
    if (!normalized) {
      ctx.addIssue({ code: "custom", message: "Enter a 10-digit Indian mobile number." });
      return z.NEVER;
    }
    return normalized;
  });

/** Optional text field: trims, and turns "" into null. */
export const optionalText = (max: number) =>
  z
    .string()
    .trim()
    .max(max, `Use ${max} characters or fewer.`)
    .transform((value) => (value === "" ? null : value))
    .nullable()
    .optional()
    .transform((value) => value ?? null);

/**
 * An Indian mobile number that may be left empty (null). A number that's filled in but wrong says
 * so in words, rather than the generic "Invalid input" a union of the two cases would give.
 */
export const optionalMobile = z
  .string()
  .nullable()
  .optional()
  .transform((value, ctx) => {
    const text = value?.trim() ?? "";
    if (!text) return null;
    const normalized = normalizeIndianMobile(text);
    if (!normalized) {
      ctx.addIssue({ code: "custom", message: "Enter a 10-digit Indian mobile number." });
      return z.NEVER;
    }
    return normalized;
  });

/** Trims and lower-cases before checking the format, so pasted addresses with spaces still pass. */
export const email = z.string().trim().toLowerCase().pipe(z.email("Enter a valid email address."));

export const optionalEmail = z
  .union([z.literal(""), z.null(), email])
  .optional()
  .transform((value) => (value ? value : null));

export const uuid = z.uuid("Choose a valid option.");

export const recordStatus = z.enum(["active", "inactive"]);
