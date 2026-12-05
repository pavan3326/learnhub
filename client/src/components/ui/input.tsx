import * as React from "react"

import { cn } from "@/lib/utils"

const Input = React.forwardRef<HTMLInputElement, React.ComponentProps<"input">>(
  ({ className, type, ...props }, ref) => {
    // h-9 to match icon buttons and default buttons.
    return (
      <input
        type={type}
        className={cn(
          "flex h-[38px] w-full rounded-md border border-input bg-white dark:bg-background px-3 py-2 text-sm leading-[22px] transition-colors duration-150 hover:border-[var(--color-aurum-500)] focus-visible:outline-none focus-visible:border-[var(--color-aurum-600)] focus-visible:shadow-[inset_0_0_0_1px_var(--color-aurum-600)] file:border-0 file:bg-transparent file:text-sm file:font-medium file:text-foreground placeholder:text-[var(--color-input-placeholder,#6A787F)] disabled:cursor-not-allowed disabled:bg-muted disabled:border-border disabled:text-muted-foreground",
          className
        )}
        ref={ref}
        {...props}
      />
    )
  }
)
Input.displayName = "Input"

export { Input }
