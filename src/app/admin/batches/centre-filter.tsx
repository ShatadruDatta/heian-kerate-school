"use client";

import { useRouter } from "next/navigation";
import { NativeSelect } from "@/components/form/field";
import { Label } from "@/components/ui/label";
import type { CentreOption } from "@/lib/data/admin";

export function CentreFilter({ centres, selected }: { centres: CentreOption[]; selected?: string }) {
  const router = useRouter();
  return (
    <div className="flex items-center gap-3">
      <Label htmlFor="centre-filter" className="shrink-0 text-sm font-medium">
        Centre
      </Label>
      <NativeSelect
        id="centre-filter"
        value={selected ?? ""}
        onChange={(e) => router.replace(e.target.value ? `/admin/batches?centre=${e.target.value}` : "/admin/batches")}
        className="w-auto min-w-56"
      >
        <option value="">All centres</option>
        {centres.map((centre) => (
          <option key={centre.id} value={centre.id}>
            {centre.code} {centre.name}
          </option>
        ))}
      </NativeSelect>
    </div>
  );
}
