import type { ReactNode } from "react";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { PageHead } from "@/components/dojo/page-head";
import { Prose, SiteContainer } from "./parts";

/** Layout for the legal pages. The text is a draft until the school's legal review signs it off. */
export function PolicyPage({ title, updated, children }: { title: string; updated: string; children: ReactNode }) {
  return (
    <SiteContainer className="max-w-[1100px]">
      <PageHead eyebrow="Policies" title={title} sub={`Last updated ${updated}`} />
      <Alert variant="warning" className="mb-6 max-w-[68ch]">
        <AlertDescription>Draft wording for review. The school will replace it with the approved text before launch.</AlertDescription>
      </Alert>
      <div className="rounded-xl border border-washi bg-ivory p-6 sm:p-10">
        <Prose className="[&>h2:first-child]:mt-0">{children}</Prose>
      </div>
    </SiteContainer>
  );
}
