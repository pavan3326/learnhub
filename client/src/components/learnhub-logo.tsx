import { type SVGProps } from "react";
import { cn } from "@/lib/utils";

type LogoVariant = "currentColor" | "color" | "white";

interface LearnHubLogoProps extends SVGProps<SVGSVGElement> {
  variant?: LogoVariant;
  className?: string;
}

/* Hexagonal satellite positions — center (32,32), radius 19 */
const SAT = [
  [32, 13],     // top
  [48.5, 22.5], // top-right
  [48.5, 41.5], // bottom-right
  [32, 51],     // bottom
  [15.5, 41.5], // bottom-left
  [15.5, 22.5], // top-left
] as const;

export function LearnHubLogo({
  variant = "currentColor",
  className,
  ...props
}: LearnHubLogoProps) {
  const gid = "lh-g";
  const mainFill =
    variant === "color" ? `url(#${gid})` : variant === "white" ? "#fff" : "currentColor";
  const cutout =
    variant === "color" ? "#fff" : variant === "white" ? "#1e293b" : "var(--background,#fff)";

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
          <linearGradient id={gid} x1="0" y1="0" x2="64" y2="64" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#22d3ee" />
            <stop offset="100%" stopColor="#3b82f6" />
          </linearGradient>
        </defs>
      )}

      {/* Hexagonal ring — thick bold connections */}
      {SAT.map(([x, y], i) => {
        const [nx, ny] = SAT[(i + 1) % 6];
        return <line key={`r${i}`} x1={x} y1={y} x2={nx} y2={ny} stroke={mainFill} strokeWidth="3.5" strokeLinecap="round" />;
      })}

      {/* Spokes — center to each satellite */}
      {SAT.map(([x, y], i) => (
        <line key={`s${i}`} x1={32} y1={32} x2={x} y2={y} stroke={mainFill} strokeWidth="3.5" strokeLinecap="round" />
      ))}

      {/* Satellite nodes — bold filled circles */}
      {SAT.map(([x, y], i) => (
        <circle key={`n${i}`} cx={x} cy={y} r="6.5" fill={mainFill} />
      ))}

      {/* Central hub — large prominent donut */}
      <circle cx="32" cy="32" r="11" fill={mainFill} />
      <circle cx="32" cy="32" r="5" fill={cutout} />
    </svg>
  );
}
