import { type SVGProps } from "react";
import { cn } from "@/lib/utils";

type LogoVariant = "currentColor" | "color" | "white";

interface LearnHubLogoProps extends SVGProps<SVGSVGElement> {
  variant?: LogoVariant;
  className?: string;
}

/*
 * Organic hub-and-nodes logo — inspired by molecular / network-graph style.
 * Center (32,32). Nodes at organic (slightly asymmetric) positions with varying radii.
 */
const NODES: { x: number; y: number; r: number }[] = [
  { x: 31, y: 9,  r: 5   },   // 12 o'clock – large
  { x: 49, y: 14, r: 3.5 },   // 1:30 – medium
  { x: 53, y: 33, r: 4.5 },   // 3 o'clock – medium-large
  { x: 47, y: 50, r: 3   },   // 5 o'clock – small
  { x: 30, y: 55, r: 5   },   // 6:30 – large
  { x: 13, y: 48, r: 3.5 },   // 8 o'clock – medium
  { x: 10, y: 29, r: 4.5 },   // 9:30 – medium-large
  { x: 16, y: 12, r: 3   },   // 11 o'clock – small
];

/* Cross-connections between select adjacent pairs (not all — keeps it organic) */
const EDGES: [number, number][] = [
  [0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 6], [6, 7], [7, 0],
];

export function LearnHubLogo({
  variant = "currentColor",
  className,
  ...props
}: LearnHubLogoProps) {
  const gid = "lh-g";
  const mainFill =
    variant === "color" ? `url(#${gid})` : variant === "white" ? "#fff" : "currentColor";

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

      {/* Cross-connections between adjacent nodes */}
      {EDGES.map(([a, b]) => (
        <line key={`e${a}${b}`} x1={NODES[a].x} y1={NODES[a].y} x2={NODES[b].x} y2={NODES[b].y}
          stroke={mainFill} strokeWidth="2" strokeLinecap="round" />
      ))}

      {/* Spokes — center to each satellite */}
      {NODES.map((n, i) => (
        <line key={`s${i}`} x1={32} y1={32} x2={n.x} y2={n.y}
          stroke={mainFill} strokeWidth="2" strokeLinecap="round" />
      ))}

      {/* Satellite nodes — varying sizes */}
      {NODES.map((n, i) => (
        <circle key={`n${i}`} cx={n.x} cy={n.y} r={n.r} fill={mainFill} />
      ))}

      {/* Central hub — solid circle */}
      <circle cx="32" cy="32" r="9" fill={mainFill} />
    </svg>
  );
}
