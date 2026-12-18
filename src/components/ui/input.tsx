import * as React from "react"
import { cn } from "cn"

function Input({ className, type, ...props }: React.ComponentProps<"input">) {
  return (
    <input
      type={type}
      data-slot="input"
      className={cn(
        "h-11 w-full min-w-0 rounded-md border border-input bg-field px-3 py-1 text-base transition-colors outline-none file:inline-flex file:h-6 file:border-0 file:bg-transparent file:text-sm file:font-medium file:text-foreground placeholder:text-warm/70 focus-visible:border-ink focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-vermilion disabled:pointer-events-none disabled:cursor-not-allowed disabled:bg-sand disabled:opacity-60 aria-invalid:border-destructive aria-invalid:outline-destructive md:text-[15px]",
        className
      )}
      {...props}
    />
  )
}

export { Input }
