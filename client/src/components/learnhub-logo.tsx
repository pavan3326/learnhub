import { type SVGProps } from "react";
import { cn } from "@/lib/utils";

/**
 * LearnHub logo — neural hub with radiating learning pathways.
 * Inspired by the IntellectAI connected-knowledge concept.
 *
 * Usage:
 *   <LearnHubLogo className="h-6 w-6" />                     — inherits currentColor
 *   <LearnHubLogo className="h-6 w-6" variant="color" />     — brand cyan gradient
 *   <LearnHubLogo className="h-6 w-6" variant="white" />     — solid white (for dark bg)
 */

type LogoVariant = "currentColor" | "color" | "white";

interface LearnHubLogoProps extends SVGProps<SVGSVGElement> {
  variant?: LogoVariant;
  className?: string;
}

export function LearnHubLogo({
  variant = "currentColor",
  className,
  ...props
}: LearnHubLogoProps) {
  const gradientId = "lh-grad";

  return (
    <svg
      viewBox="0 0 64 64"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={cn("shrink-0", className)}
      aria-label="LearnHub logo"
      {...props}
    >
      {variant === "color" && (
        <defs>
          <linearGradient id={gradientId} x1="0" y1="0" x2="64" y2="64" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#22d3ee" />
            <stop offset="100%" stopColor="#3b82f6" />
          </linearGradient>
        </defs>
      )}

      {(() => {
        const color =
          variant === "color"
            ? `url(#${gradientId})`
            : variant === "white"
              ? "#ffffff"
              : "currentColor";

        return (
          <g fill={color} stroke={color} strokeWidth="0.5">
            {/* ── Central hub ── */}
            <circle cx="32" cy="32" r="7" fill={color} />
            <circle cx="32" cy="32" r="3" fill={variant === "color" ? "#ffffff" : variant === "white" ? "#1e293b" : "var(--background, #fff)"} />

            {/* ── Primary spokes (N, S, E, W) ── */}
            {/* North */}
            <rect x="31" y="12" width="2" height="14" rx="1" />
            <circle cx="32" cy="9" r="3.5" />
            <circle cx="32" cy="9" r="1.5" fill={variant === "color" ? "#ffffff" : variant === "white" ? "#1e293b" : "var(--background, #fff)"} />

            {/* South */}
            <rect x="31" y="38" width="2" height="14" rx="1" />
            <circle cx="32" cy="55" r="3.5" />
            <circle cx="32" cy="55" r="1.5" fill={variant === "color" ? "#ffffff" : variant === "white" ? "#1e293b" : "var(--background, #fff)"} />

            {/* East */}
            <rect x="38" y="31" width="14" height="2" rx="1" />
            <circle cx="55" cy="32" r="3.5" />
            <circle cx="55" cy="32" r="1.5" fill={variant === "color" ? "#ffffff" : variant === "white" ? "#1e293b" : "var(--background, #fff)"} />

            {/* West */}
            <rect x="12" y="31" width="14" height="2" rx="1" />
            <circle cx="9" cy="32" r="3.5" />
            <circle cx="9" cy="32" r="1.5" fill={variant === "color" ? "#ffffff" : variant === "white" ? "#1e293b" : "var(--background, #fff)"} />

            {/* ── Diagonal spokes (NE, SE, SW, NW) ── */}
            {/* NE */}
            <rect x="37" y="16" width="2" height="13" rx="1" transform="rotate(-45 38 22.5)" />
            <circle cx="46" cy="18" r="3" />
            <circle cx="46" cy="18" r="1.3" fill={variant === "color" ? "#ffffff" : variant === "white" ? "#1e293b" : "var(--background, #fff)"} />

            {/* SE */}
            <rect x="37" y="35" width="2" height="13" rx="1" transform="rotate(45 38 41.5)" />
            <circle cx="46" cy="46" r="3" />
            <circle cx="46" cy="46" r="1.3" fill={variant === "color" ? "#ffffff" : variant === "white" ? "#1e293b" : "var(--background, #fff)"} />

            {/* SW */}
            <rect x="25" y="35" width="2" height="13" rx="1" transform="rotate(-45 26 41.5)" />
            <circle cx="18" cy="46" r="3" />
            <circle cx="18" cy="46" r="1.3" fill={variant === "color" ? "#ffffff" : variant === "white" ? "#1e293b" : "var(--background, #fff)"} />

            {/* NW */}
            <rect x="25" y="16" width="2" height="13" rx="1" transform="rotate(45 26 22.5)" />
            <circle cx="18" cy="18" r="3" />
            <circle cx="18" cy="18" r="1.3" fill={variant === "color" ? "#ffffff" : variant === "white" ? "#1e293b" : "var(--background, #fff)"} />

            {/* ── Secondary branches (extending from cardinal endpoints) ── */}
            {/* N → NE branch */}
            <rect x="34" y="4" width="1.5" height="7" rx="0.75" transform="rotate(-35 34.75 7.5)" />
            <circle cx="39" cy="3.5" r="2" />

            {/* N → NW branch */}
            <rect x="28.5" y="4" width="1.5" height="7" rx="0.75" transform="rotate(35 29.25 7.5)" />
            <circle cx="25" cy="3.5" r="2" />

            {/* E → NE branch */}
            <rect x="53" y="25" width="1.5" height="7" rx="0.75" transform="rotate(55 53.75 28.5)" />
            <circle cx="58" cy="25" r="2" />

            {/* E → SE branch */}
            <rect x="53" y="32" width="1.5" height="7" rx="0.75" transform="rotate(-55 53.75 35.5)" />
            <circle cx="58" cy="39" r="2" />

            {/* S → SE branch */}
            <rect x="34" y="53" width="1.5" height="7" rx="0.75" transform="rotate(35 34.75 56.5)" />
            <circle cx="39" cy="60.5" r="2" />

            {/* S → SW branch */}
            <rect x="28.5" y="53" width="1.5" height="7" rx="0.75" transform="rotate(-35 29.25 56.5)" />
            <circle cx="25" cy="60.5" r="2" />

            {/* W → NW branch */}
            <rect x="9.5" y="25" width="1.5" height="7" rx="0.75" transform="rotate(-55 10.25 28.5)" />
            <circle cx="6" cy="25" r="2" />

            {/* W → SW branch */}
            <rect x="9.5" y="32" width="1.5" height="7" rx="0.75" transform="rotate(55 10.25 35.5)" />
            <circle cx="6" cy="39" r="2" />
          </g>
        );
      })()}
    </svg>
  );
}
