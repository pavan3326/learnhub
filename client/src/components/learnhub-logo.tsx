import { type SVGProps } from "react";
import { cn } from "@/lib/utils";

type LogoVariant = "currentColor" | "color" | "white";

interface LearnHubLogoProps extends SVGProps<SVGSVGElement> {
  variant?: LogoVariant;
  className?: string;
}

/* Hexagonal satellite positions — center (32,32), radius 20 */
const SAT = [
  [32, 12],     // top
  [49.3, 22],   // top-right
  [49.3, 42],   // bottom-right
  [32, 52],     // bottom
  [14.7, 42],   // bottom-left
  [14.7, 22],   // top-left
] as const;

export function LearnHubLogo({
  variant = "currentColor",
  className,
  ...props
}: LearnHubLogoProps) {
  const gid = "lh-g";
  const stroke =
    variant === "color" ? `url(#${gid})` : variant === "white" ? "#fff" : "currentColor";
  const fill = stroke;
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

      {/* Hexagonal ring */}
      {SAT.map(([x, y], i) => {
        const [nx, ny] = SAT[(i + 1) % 6];
        return <line key={`r${i}`} x1={x} y1={y} x2={nx} y2={ny} stroke={stroke} strokeWidth="2.5" strokeLinecap="round" />;
      })}

      {/* Spokes — center to satellites */}
      {SAT.map(([x, y], i) => (
        <line key={`s${i}`} x1={32} y1={32} x2={x} y2={y} stroke={stroke} strokeWidth="2.5" strokeLinecap="round" />
      ))}

      {/* Satellite nodes */}
      {SAT.map(([x, y], i) => (
        <circle key={`n${i}`} cx={x} cy={y} r="5" fill={fill} />
      ))}

      {/* Central hub — donut */}
      <circle cx="32" cy="32" r="9" fill={fill} />
      <circle cx="32" cy="32" r="4" fill={cutout} />
    </svg>
  );
}
