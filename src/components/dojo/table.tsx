import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

export type Column<T> = {
  header: ReactNode;
  cell: (row: T) => ReactNode;
  className?: string;
  /** Hide on small screens to keep phone tables readable. */
  hide?: "sm" | "md" | "lg";
  align?: "right";
};

const hideClass = { sm: "hidden sm:table-cell", md: "hidden md:table-cell", lg: "hidden lg:table-cell" } as const;

/**
 * The reference table: sand header row, washi rules, bold first column. Scrolls sideways on
 * narrow screens rather than squashing columns.
 */
export function DataTable<T>({
  columns,
  rows,
  rowKey,
  empty,
  caption,
  footer,
  className,
  rowClassName,
}: {
  columns: Column<T>[];
  rows: T[];
  rowKey: (row: T, index: number) => string;
  /** Extra classes for one row, such as a bold total row. */
  rowClassName?: (row: T) => string | undefined;
  empty?: ReactNode;
  caption?: string;
  footer?: ReactNode;
  className?: string;
}) {
  if (rows.length === 0 && empty) return <div className="px-4 sm:px-[22px]">{empty}</div>;
  return (
    <div className={cn("overflow-x-auto px-4 sm:px-[22px]", className)}>
      <table className="w-full border-collapse text-sm">
        {caption ? <caption className="sr-only">{caption}</caption> : null}
        <thead>
          <tr>
            {columns.map((column, i) => (
              <th
                key={i}
                scope="col"
                className={cn(
                  "bg-sand px-3 py-2.5 text-left text-xs font-bold whitespace-nowrap text-ink",
                  column.align === "right" && "text-right",
                  column.hide && hideClass[column.hide],
                  column.className,
                )}
              >
                {column.header}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row, r) => (
            <tr key={rowKey(row, r)} className={cn("border-b border-washi last:border-b-0 hover:bg-paper/40", rowClassName?.(row))}>
              {columns.map((column, i) => (
                <td
                  key={i}
                  className={cn(
                    "px-3 py-3.5 align-middle",
                    i === 0 && "font-semibold",
                    column.align === "right" && "text-right tabular-nums",
                    column.hide && hideClass[column.hide],
                    column.className,
                  )}
                >
                  {column.cell(row)}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
        {footer ? <tfoot>{footer}</tfoot> : null}
      </table>
    </div>
  );
}
