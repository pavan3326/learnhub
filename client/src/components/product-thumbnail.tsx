import { BookOpen, Code, BarChart3, Shield, Lightbulb, Rocket, Target, Zap, Globe, Layers } from "lucide-react";

// Deterministic gradient palette based on product title hash
const GRADIENTS = [
  "from-blue-500/20 to-cyan-500/10",
  "from-violet-500/20 to-purple-500/10",
  "from-emerald-500/20 to-teal-500/10",
  "from-orange-500/20 to-amber-500/10",
  "from-rose-500/20 to-pink-500/10",
  "from-sky-500/20 to-indigo-500/10",
  "from-lime-500/20 to-green-500/10",
  "from-fuchsia-500/20 to-violet-500/10",
  "from-amber-500/20 to-yellow-500/10",
  "from-teal-500/20 to-cyan-500/10",
];

const ICON_COLORS = [
  "text-blue-500/50",
  "text-violet-500/50",
  "text-emerald-500/50",
  "text-orange-500/50",
  "text-rose-500/50",
  "text-sky-500/50",
  "text-lime-500/50",
  "text-fuchsia-500/50",
  "text-amber-500/50",
  "text-teal-500/50",
];

const ICONS = [BookOpen, Code, BarChart3, Shield, Lightbulb, Rocket, Target, Zap, Globe, Layers];

function hashString(str: string): number {
  let hash = 0;
  for (let i = 0; i < str.length; i++) {
    const char = str.charCodeAt(i);
    hash = ((hash << 5) - hash) + char;
    hash |= 0;
  }
  return Math.abs(hash);
}

interface ProductThumbnailProps {
  title: string;
  thumbnailUrl?: string | null;
  className?: string;
  iconSize?: "sm" | "md" | "lg";
}

export function ProductThumbnail({ title, thumbnailUrl, className = "", iconSize = "md" }: ProductThumbnailProps) {
  const hash = hashString(title || "default");
  const gradientIndex = hash % GRADIENTS.length;
  const iconIndex = (hash >> 4) % ICONS.length;
  const Icon = ICONS[iconIndex];
  const gradient = GRADIENTS[gradientIndex];
  const iconColor = ICON_COLORS[gradientIndex];

  const sizeClasses = {
    sm: "h-8 w-8",
    md: "h-12 w-12",
    lg: "h-16 w-16",
  };

  if (thumbnailUrl) {
    return (
      <div className={`relative aspect-video overflow-hidden ${className}`}>
        <img
          src={thumbnailUrl}
          alt={title}
          className="w-full h-full object-cover"
          loading="lazy"
        />
      </div>
    );
  }

  // Generate initials for the decorative pattern
  const initials = title
    .split(/\s+/)
    .slice(0, 2)
    .map((w) => w[0])
    .join("")
    .toUpperCase();

  return (
    <div className={`relative aspect-video bg-gradient-to-br ${gradient} overflow-hidden ${className}`}>
      {/* Decorative background pattern */}
      <div className="absolute inset-0 opacity-[0.04]">
        <svg width="100%" height="100%" xmlns="http://www.w3.org/2000/svg">
          <defs>
            <pattern id={`grid-${hash}`} width="24" height="24" patternUnits="userSpaceOnUse">
              <circle cx="12" cy="12" r="1.5" fill="currentColor" />
            </pattern>
          </defs>
          <rect width="100%" height="100%" fill={`url(#grid-${hash})`} className="text-foreground" />
        </svg>
      </div>

      {/* Center icon + initials */}
      <div className="absolute inset-0 flex flex-col items-center justify-center gap-1">
        <Icon className={`${sizeClasses[iconSize]} ${iconColor}`} />
        <span className={`text-xs font-bold tracking-wider ${iconColor} opacity-70`}>
          {initials}
        </span>
      </div>
    </div>
  );
}
