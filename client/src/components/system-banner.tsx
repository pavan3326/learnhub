import { useQuery } from "@tanstack/react-query";
import { AlertTriangle, Info, Wrench, X } from "lucide-react";
import { useState } from "react";

interface BannerData {
  enabled: boolean;
  message: string;
  type: "info" | "warning" | "maintenance";
  dismissible: boolean;
}

const bannerStyles = {
  info: {
    bg: "bg-blue-600",
    icon: Info,
  },
  warning: {
    bg: "bg-amber-500",
    icon: AlertTriangle,
  },
  maintenance: {
    bg: "bg-gradient-to-r from-orange-500 to-red-500",
    icon: Wrench,
  },
};

export function SystemBanner() {
  const [dismissed, setDismissed] = useState(false);

  const { data: banner } = useQuery<BannerData>({
    queryKey: ["/api/public/banner"],
    refetchInterval: 30_000,
    staleTime: 15_000,
  });

  if (!banner?.enabled || !banner.message || dismissed) return null;

  const bannerType = banner.type as keyof typeof bannerStyles;
  const style = bannerStyles[bannerType] || bannerStyles.info;
  const Icon = style.icon;

  return (
    <div className={`${style.bg} text-white px-4 py-2 text-sm flex items-center justify-center gap-2 relative shrink-0`}>
      <Icon className="h-4 w-4 shrink-0" />
      <span className="text-center font-medium">{banner.message}</span>
      {banner.type === "maintenance" && (
        <span className="ml-1 inline-flex h-2 w-2 rounded-full bg-white animate-pulse" />
      )}
      {banner.dismissible && (
        <button
          onClick={() => setDismissed(true)}
          className="absolute right-3 top-1/2 -translate-y-1/2 p-1 rounded hover:bg-white/20 transition-colors"
          aria-label="Dismiss banner"
        >
          <X className="h-3.5 w-3.5" />
        </button>
      )}
    </div>
  );
}
