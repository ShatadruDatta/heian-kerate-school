"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { useJsonSubmit } from "@/components/form/use-json-submit";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

type Choice = { id: string; name: string; code: string | null; detail: string };

export function ChooseStudentForm({ students, activeId }: { students: Choice[]; activeId: string | null }) {
  const router = useRouter();
  const [selected, setSelected] = useState(activeId ?? students[0]?.id);
  const { submit, pending, error } = useJsonSubmit();
  const choice = students.find((s) => s.id === selected);
  const firstName = choice?.name.split(" ")[0] ?? "your child";

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const result = await submit("/api/portal/student", "POST", { studentId: selected });
    if (result.ok) {
      router.push("/portal");
      router.refresh();
    }
  }

  return (
    <form onSubmit={onSubmit} className="grid gap-5">
      <fieldset>
        <legend className="sr-only">Child</legend>
        <div className="grid gap-3.5 sm:grid-cols-2 lg:grid-cols-3">
          {students.map((student) => (
            <label
              key={student.id}
              className={cn(
                "relative cursor-pointer rounded-xl border border-washi bg-ivory p-4 transition-colors hover:border-ink sm:p-5",
                "has-[:checked]:border-ink has-[:checked]:shadow-[inset_0_0_0_1px_var(--color-ink)]",
              )}
            >
              <span aria-hidden className="absolute -top-px left-3 h-[3px] w-11 bg-vermilion" />
              <input
                type="radio"
                name="student"
                value={student.id}
                checked={selected === student.id}
                onChange={() => setSelected(student.id)}
                className="absolute top-4 right-4 size-5 accent-vermilion"
              />
              <span className="block text-[13px] text-warm tabular-nums">{student.code ?? "No student ID yet"}</span>
              <span className="type-display mt-1 block text-[28px]">{student.name}</span>
              <span className="mt-1 block text-sm text-warm">{student.detail}</span>
            </label>
          ))}
        </div>
      </fieldset>
      {error ? (
        <p role="alert" className="text-sm font-semibold text-vermilion">
          {error}
        </p>
      ) : null}
      <div>
        <Button type="submit" disabled={pending || !selected}>
          {pending ? "Opening…" : `Continue with ${firstName}`}
        </Button>
      </div>
    </form>
  );
}
