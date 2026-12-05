import * as React from "react"

import { cn } from "@/lib/utils"

const Textarea = React.forwardRef<
  HTMLTextAreaElement,
  React.ComponentProps<"textarea">
>(({ className, ...props }, ref) => {
  return (
    <textarea
      className={cn(
        "flex min-h-[72px] w-full rounded-md border border-input bg-white dark:bg-background px-3 py-2 text-sm leading-[22px] transition-colors duration-150 placeholder:text-[var(--color-input-placeholder,#6A787F)] hover:border-[var(--color-aurum-500)] focus-visible:outline-none focus-visible:border-[var(--color-aurum-600)] focus-visible:shadow-[inset_0_0_0_1px_var(--color-aurum-600)] disabled:cursor-not-allowed disabled:opacity-50 md:text-sm",
        className
      )}
      ref={ref}
      {...props}
    />
  )
})
Textarea.displayName = "Textarea"

export { Textarea }
