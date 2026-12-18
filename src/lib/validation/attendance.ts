import { z } from "zod";
import { uuid } from "@/lib/validation/common";

/** One register save: every enrolled student marked present or absent. */
export const saveAttendanceSchema = z.object({
  batchId: uuid,
  date: z.iso.date({ error: "Choose a valid date." }),
  start: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, "Choose a valid class time."),
  records: z
    .array(z.object({ studentId: uuid, status: z.enum(["present", "absent"], { error: "Mark each student present or absent." }) }))
    .min(1, "Mark at least one student.")
    .max(200)
    .refine((list) => new Set(list.map((r) => r.studentId)).size === list.length, "A student appears twice on the register."),
});

export type SaveAttendanceInput = z.input<typeof saveAttendanceSchema>;
