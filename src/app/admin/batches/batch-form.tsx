"use client";

import { useRouter } from "next/navigation";
import { useId, useState, type FormEvent } from "react";
import { Plus, X } from "lucide-react";
import { Panel } from "@/components/admin/page-parts";
import { Field, NativeSelect, TextField } from "@/components/form/field";
import { useJsonSubmit } from "@/components/form/use-json-submit";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import type { CentreOption, MentorOption } from "@/lib/data/admin";
import type { BatchInput } from "@/lib/validation/admin";
import { weekdayNames } from "@/lib/validation/admin";

type Slot = { key: string; weekday: number; start_time: string; end_time: string };

export type BatchFormValues = {
  centre_id: string;
  name: string;
  mentor_id: string | null;
  age_group: string | null;
  skill_level: string | null;
  capacity: number | null;
  status: "active" | "inactive";
  batch_schedules: { weekday: number; start_time: string; end_time: string }[];
};

let slotCounter = 0;
const newKey = () => `slot-${++slotCounter}`;

export function BatchForm({
  batchId,
  initial,
  defaultCentreId,
  centres,
  mentors,
  listPath = "/admin/batches",
}: {
  batchId?: string;
  initial?: BatchFormValues;
  defaultCentreId?: string;
  centres: CentreOption[];
  mentors: Record<string, MentorOption[]>;
  /** Where to go after creating a batch. */
  listPath?: string;
}) {
  const router = useRouter();
  const formId = useId();
  const { submit, pending, error, fieldErrors } = useJsonSubmit();
  const [saved, setSaved] = useState(false);

  const selectableCentres = centres.filter((c) => c.status === "active" || c.id === initial?.centre_id);
  const [centreId, setCentreId] = useState(initial?.centre_id ?? defaultCentreId ?? selectableCentres[0]?.id ?? "");
  const [mentorId, setMentorId] = useState(initial?.mentor_id ?? "");
  const [slots, setSlots] = useState<Slot[]>(() =>
    (initial?.batch_schedules ?? []).map((slot) => ({
      key: newKey(),
      weekday: slot.weekday,
      start_time: slot.start_time.slice(0, 5),
      end_time: slot.end_time.slice(0, 5),
    })),
  );

  const mentorOptions = mentors[centreId] ?? [];

  function updateSlot(key: string, patch: Partial<Slot>) {
    setSlots((current) => current.map((slot) => (slot.key === key ? { ...slot, ...patch } : slot)));
  }

  function addSlot() {
    // Start from the previous row's times: batches usually meet at the same time on each day.
    const last = slots.at(-1);
    setSlots((current) => [
      ...current,
      {
        key: newKey(),
        weekday: last ? Math.min(last.weekday + 2, 7) : 1,
        start_time: last?.start_time ?? "",
        end_time: last?.end_time ?? "",
      },
    ]);
  }

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaved(false);
    const form = new FormData(event.currentTarget);
    const value = (key: string) => String(form.get(key) ?? "");
    const body: BatchInput = {
      centre_id: centreId,
      name: value("name"),
      mentor_id: mentorId || null,
      age_group: value("age_group"),
      skill_level: value("skill_level"),
      capacity: value("capacity"),
      status: (value("status") || "active") as BatchInput["status"],
      schedules: slots.map(({ weekday, start_time, end_time }) => ({ weekday, start_time, end_time })),
    };

    const result = batchId
      ? await submit(`/api/admin/batches/${batchId}`, "PATCH", body)
      : await submit<{ id: string }>("/api/admin/batches", "POST", body);
    if (!result.ok) return;

    if (batchId) {
      setSaved(true);
      router.refresh();
    } else {
      router.push(`${listPath}?centre=${centreId}`);
      router.refresh();
    }
  }

  if (selectableCentres.length === 0) {
    return (
      <Panel className="p-6">
        <p>
          There’s no active centre to add a batch to. {centres.length === 0 ? "Add a centre first." : null}
        </p>
      </Panel>
    );
  }

  const scheduleError = fieldErrors.schedules?.[0];

  return (
    <form onSubmit={onSubmit} noValidate>
      <Panel className="grid gap-6 p-5 sm:p-6">
        {error ? (
          <Alert variant="destructive">
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        ) : null}

        <div className="grid gap-6 sm:grid-cols-2">
          <Field id="centre_id" label="Centre" error={fieldErrors.centre_id}>
            <NativeSelect
              id="centre_id"
              value={centreId}
              onChange={(e) => {
                setCentreId(e.target.value);
                setMentorId("");
              }}
              aria-invalid={fieldErrors.centre_id ? true : undefined}
            >
              {selectableCentres.map((centre) => (
                <option key={centre.id} value={centre.id}>
                  {centre.code} {centre.name}
                </option>
              ))}
            </NativeSelect>
          </Field>
          <TextField
            id="name"
            label="Batch name"
            defaultValue={initial?.name}
            required
            placeholder="Evening juniors"
            error={fieldErrors.name}
          />
        </div>

        <Field
          id="mentor_id"
          label="Mentor"
          optional
          hint={
            mentorOptions.length === 0
              ? "No Centre Manager is assigned to this centre yet. You can add a mentor later."
              : "The Centre Manager responsible for this batch."
          }
          error={fieldErrors.mentor_id}
        >
          <NativeSelect
            id="mentor_id"
            value={mentorId}
            onChange={(e) => setMentorId(e.target.value)}
            disabled={mentorOptions.length === 0}
            className="sm:max-w-sm"
          >
            <option value="">No mentor</option>
            {mentorOptions.map((mentor) => (
              <option key={mentor.id} value={mentor.id}>
                {mentor.name}
              </option>
            ))}
          </NativeSelect>
        </Field>

        <div className="grid gap-6 sm:grid-cols-3">
          <TextField
            id="age_group"
            label="Age group"
            defaultValue={initial?.age_group ?? ""}
            optional
            placeholder="6–10 years"
            error={fieldErrors.age_group}
          />
          <TextField
            id="skill_level"
            label="Level"
            defaultValue={initial?.skill_level ?? ""}
            optional
            placeholder="Beginners"
            error={fieldErrors.skill_level}
          />
          <TextField
            id="capacity"
            label="Capacity"
            type="number"
            inputMode="numeric"
            min={1}
            max={500}
            defaultValue={initial?.capacity ?? ""}
            optional
            error={fieldErrors.capacity}
          />
        </div>

        <fieldset className="grid gap-3" aria-describedby={`${formId}-schedule-hint`}>
          <legend className="text-sm font-medium">Class times</legend>
          <p id={`${formId}-schedule-hint`} className="-mt-1 text-sm text-muted-foreground">
            One row for each weekly class. These appear on the public timetable.
          </p>
          {scheduleError ? <p className="text-sm text-destructive">{scheduleError}</p> : null}

          {slots.length > 0 ? (
            <ul className="grid gap-3">
              {slots.map((slot, index) => {
                const rowErrors = [
                  ...(fieldErrors[`schedules.${index}.weekday`] ?? []),
                  ...(fieldErrors[`schedules.${index}.start_time`] ?? []),
                  ...(fieldErrors[`schedules.${index}.end_time`] ?? []),
                ];
                const label = `Class ${index + 1}`;
                return (
                  <li key={slot.key} className="grid gap-1.5">
                    <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-2 sm:grid-cols-[minmax(0,12rem)_minmax(0,9rem)_auto_minmax(0,9rem)_auto]">
                      <NativeSelect
                        aria-label={`${label} day`}
                        value={slot.weekday}
                        onChange={(e) => updateSlot(slot.key, { weekday: Number(e.target.value) })}
                        className="col-span-2 sm:col-span-1"
                      >
                        {weekdayNames.map((day, dayIndex) => (
                          <option key={day} value={dayIndex + 1}>
                            {day}
                          </option>
                        ))}
                      </NativeSelect>
                      <div className="col-span-2 flex items-center gap-2 sm:contents">
                        <Input
                          type="time"
                          aria-label={`${label} starts`}
                          value={slot.start_time}
                          onChange={(e) => updateSlot(slot.key, { start_time: e.target.value })}
                          aria-invalid={rowErrors.length ? true : undefined}
                          className="tabular-nums"
                          required
                        />
                        <span className="text-muted-foreground" aria-hidden>
                          to
                        </span>
                        <Input
                          type="time"
                          aria-label={`${label} ends`}
                          value={slot.end_time}
                          onChange={(e) => updateSlot(slot.key, { end_time: e.target.value })}
                          aria-invalid={rowErrors.length ? true : undefined}
                          className="tabular-nums"
                          required
                        />
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          onClick={() => setSlots((current) => current.filter((s) => s.key !== slot.key))}
                        >
                          <X aria-hidden />
                          <span className="sr-only">Remove {label.toLowerCase()}</span>
                        </Button>
                      </div>
                    </div>
                    {rowErrors.length ? <p className="text-sm text-destructive">{rowErrors[0]}</p> : null}
                  </li>
                );
              })}
            </ul>
          ) : null}

          <Button type="button" variant="outline" onClick={addSlot} className="w-fit">
            <Plus aria-hidden />
            Add a class time
          </Button>
        </fieldset>

        {batchId ? (
          <Field
            id="status"
            label="Status"
            hint="Inactive batches disappear from the website and from new admissions. Their history stays."
            error={fieldErrors.status}
          >
            <NativeSelect id="status" name="status" defaultValue={initial?.status ?? "active"} className="sm:max-w-60">
              <option value="active">Active</option>
              <option value="inactive">Inactive</option>
            </NativeSelect>
          </Field>
        ) : null}
      </Panel>

      <div className="mt-6 flex flex-wrap items-center gap-4">
        <Button type="submit" size="lg" disabled={pending}>
          {pending ? "Saving…" : batchId ? "Save changes" : "Add batch"}
        </Button>
        <p role="status" className="text-sm text-success">
          {saved ? "Changes saved." : null}
        </p>
      </div>
    </form>
  );
}
