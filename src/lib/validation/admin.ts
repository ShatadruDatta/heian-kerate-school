import { z } from "zod";
import { passwordProblem } from "@/lib/password";
import { email, optionalEmail, optionalMobile, optionalText, recordStatus, uuid } from "@/lib/validation/common";

export const centreSchema = z.object({
  code: z
    .string()
    .trim()
    .toUpperCase()
    .regex(/^[A-Z0-9-]{2,12}$/, "Use 2–12 letters, digits or hyphens, e.g. C01."),
  name: z.string().trim().min(2, "Enter the centre's name.").max(120),
  address_line: z.string().trim().max(200).default(""),
  city: z.string().trim().max(80).default(""),
  pincode: z
    .union([z.literal(""), z.string().trim().regex(/^[1-9]\d{5}$/, "Enter a 6-digit PIN code.")])
    .optional()
    .transform((value) => (value ? value : null)),
  phone: optionalMobile,
  email: optionalEmail,
  map_url: z
    .union([z.literal(""), z.url("Enter a full link starting with https://.")])
    .optional()
    .transform((value) => (value ? value : null)),
  status: recordStatus.default("active"),
});
export type CentreInput = z.input<typeof centreSchema>;
export type CentreValues = z.output<typeof centreSchema>;

const time = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, "Use 24-hour time, e.g. 17:30.");

export const scheduleSchema = z
  .object({
    weekday: z.coerce.number().int().min(1).max(7),
    start_time: time,
    end_time: time,
  })
  .refine((slot) => slot.end_time > slot.start_time, {
    message: "The class must end after it starts.",
    path: ["end_time"],
  });

export const batchSchema = z
  .object({
    centre_id: uuid,
    name: z.string().trim().min(2, "Enter the batch name.").max(80),
    mentor_id: z
      .union([z.literal(""), z.null(), uuid])
      .optional()
      .transform((value) => (value ? value : null)),
    age_group: optionalText(40),
    skill_level: optionalText(40),
    capacity: z
      .union([z.literal(""), z.null(), z.coerce.number().int("Use a whole number.").min(1).max(500)])
      .optional()
      .transform((value) => (value === "" || value === undefined ? null : value)),
    status: recordStatus.default("active"),
    schedules: z.array(scheduleSchema).max(14).default([]),
  })
  .superRefine((batch, ctx) => {
    const seen = new Set<string>();
    batch.schedules.forEach((slot, index) => {
      const key = `${slot.weekday}-${slot.start_time}`;
      if (seen.has(key)) {
        ctx.addIssue({ code: "custom", message: "This class is listed twice.", path: ["schedules", index, "start_time"] });
      }
      seen.add(key);
    });
  });
export type BatchInput = z.input<typeof batchSchema>;
export type BatchValues = z.output<typeof batchSchema>;

export const staffTitles = ["Instructor", "Mentor", "Centre Manager"] as const;

export const inviteManagerSchema = z.object({
  email,
  full_name: z.string().trim().min(2, "Enter their full name.").max(120),
  title: z.enum(staffTitles),
  centre_ids: z.array(uuid).min(1, "Choose at least one centre."),
});
export type InviteManagerInput = z.input<typeof inviteManagerSchema>;

export const updateManagerSchema = z
  .object({
    title: z.enum(staffTitles).optional(),
    centre_ids: z.array(uuid).optional(),
    is_active: z.boolean().optional(),
  })
  .refine((value) => Object.values(value).some((field) => field !== undefined), {
    message: "Nothing to update.",
  });
export type UpdateManagerInput = z.input<typeof updateManagerSchema>;

/** A new sign-in password the Super Admin sets for a Centre Manager. */
export const setManagerPasswordSchema = z.object({
  password: z.string().superRefine((value, ctx) => {
    const problem = passwordProblem(value);
    if (problem) ctx.addIssue({ code: "custom", message: problem });
  }),
});
export type SetManagerPasswordInput = z.input<typeof setManagerPasswordSchema>;

export const weekdayNames = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"] as const;
export const weekdayShort = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"] as const;
