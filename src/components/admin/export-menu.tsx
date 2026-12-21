"use client";

import { ChevronDown, Download, FileSpreadsheet, FileText, Sheet } from "lucide-react";
import { DropdownMenu } from "radix-ui";
import { Button } from "@/components/ui/button";

const CHOICES = [
  { format: "xlsx", label: "Excel", hint: (what: string) => `${what} on one sheet`, Icon: FileSpreadsheet },
  { format: "csv", label: "CSV", hint: (what: string) => `${what}, for any spreadsheet app`, Icon: Sheet },
  { format: "pdf", label: "PDF", hint: (what: string) => `${what}, to print or attach`, Icon: FileText },
] as const;

/**
 * Downloads a page as Excel, CSV or PDF. Each choice is a plain link to the page's export route,
 * so the browser saves the file under the name the server gives it. `what` names the contents in
 * each hint ("All three reports", "These 31 accounts"); `params` carry the page's filters.
 */
export function ExportMenu({
  href,
  what,
  params = {},
  disabled = false,
}: {
  href: string;
  what: string;
  params?: Record<string, string>;
  disabled?: boolean;
}) {
  return (
    <DropdownMenu.Root modal={false}>
      <DropdownMenu.Trigger asChild disabled={disabled}>
        <Button variant="outline">
          <Download data-icon="inline-start" aria-hidden />
          Export
          <ChevronDown data-icon="inline-end" aria-hidden className="size-4" />
        </Button>
      </DropdownMenu.Trigger>
      <DropdownMenu.Portal>
        <DropdownMenu.Content
          align="end"
          sideOffset={6}
          className="z-50 min-w-60 rounded-lg border border-washi bg-ivory p-1.5 text-ink shadow-lg data-[state=open]:animate-in data-[state=open]:fade-in-0 motion-reduce:animate-none"
        >
          <DropdownMenu.Label className="px-2.5 pt-1 pb-2 text-xs text-warm">Download this page as</DropdownMenu.Label>
          {CHOICES.map(({ format, label, hint, Icon }) => (
            <DropdownMenu.Item key={format} asChild>
              <a
                href={`${href}?${new URLSearchParams({ format, ...params })}`}
                download
                className="flex cursor-pointer items-start gap-3 rounded-md px-2.5 py-2 outline-none data-[highlighted]:bg-sand"
              >
                <Icon aria-hidden className="mt-0.5 size-4 shrink-0 text-warm" />
                <span>
                  <span className="block text-sm font-semibold">{label}</span>
                  <span className="block text-xs text-warm">{hint(what)}</span>
                </span>
              </a>
            </DropdownMenu.Item>
          ))}
        </DropdownMenu.Content>
      </DropdownMenu.Portal>
    </DropdownMenu.Root>
  );
}
