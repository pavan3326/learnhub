import { useToast } from "@/hooks/use-toast"
import {
  Toast,
  ToastClose,
  ToastDescription,
  ToastProvider,
  ToastTitle,
  ToastViewport,
} from "@/components/ui/toast"
import { CheckCircle2, AlertCircle, Info } from "lucide-react"

const variantIcons = {
  default: Info,
  destructive: AlertCircle,
  success: CheckCircle2,
} as const;

const variantIconColors = {
  default: "text-primary",
  destructive: "text-destructive-foreground",
  success: "text-green-600 dark:text-green-400",
} as const;

export function Toaster() {
  const { toasts } = useToast()

  return (
    <ToastProvider>
      {toasts.map(function ({ id, title, description, action, variant, ...props }) {
        const v = (variant as keyof typeof variantIcons) || "default";
        const Icon = variantIcons[v];
        const iconColor = variantIconColors[v];
        return (
          <Toast key={id} variant={variant} {...props}>
            <div className="flex items-start gap-3">
              <div className={`flex-shrink-0 mt-0.5 ${iconColor}`}>
                <Icon className="h-5 w-5" />
              </div>
              <div className="grid gap-1">
                {title && <ToastTitle>{title}</ToastTitle>}
                {description && (
                  <ToastDescription>{description}</ToastDescription>
                )}
              </div>
            </div>
            {action}
            <ToastClose />
          </Toast>
        )
      })}
      <ToastViewport />
    </ToastProvider>
  )
}
