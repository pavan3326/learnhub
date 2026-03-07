import { type LucideIcon, Shield, Hexagon, Award, Landmark, Ribbon, Circle, 
  TrendingUp, Scale, Briefcase, Cpu, Building2, Settings, BarChart3, Lock, Route, Crown } from "lucide-react";
import { cn } from "@/lib/utils";

// ─── Types ────────────────────────────────────────────────────────────────────
export type BadgeShape = "seal" | "shield" | "hexagon" | "column" | "ribbon" | "circle";
export type BadgeTier = "bronze" | "silver" | "gold" | "platinum";
export type BadgeCategory = 
  | "domain_mastery" | "regulatory" | "advisory" | "wealthtech"
  | "architecture" | "operations" | "analytics" | "security"
  | "learning_path" | "legendary";

export interface BadgeCardProps {
  title: string;
  tier?: BadgeTier | string | null;
  category?: BadgeCategory | string | null;
  shape?: BadgeShape | string | null;
  colors?: string[] | null;
  iconUrl?: string | null;
  points?: number | null;
  size?: "sm" | "md" | "lg";
  className?: string;
  showLabel?: boolean;
}

// ─── Category → BFSI Icon mapping ────────────────────────────────────────────
const categoryIcons: Record<string, LucideIcon> = {
  domain_mastery: TrendingUp,
  regulatory: Scale,
  advisory: Briefcase,
  wealthtech: Cpu,
  architecture: Building2,
  operations: Settings,
  analytics: BarChart3,
  security: Lock,
  learning_path: Route,
  legendary: Crown,
};

// ─── Tier → gradient colors ──────────────────────────────────────────────────
const tierGradients: Record<string, [string, string]> = {
  bronze:   ["#CD7F32", "#A0522D"],
  silver:   ["#C0C0C0", "#808080"],
  gold:     ["#FFD700", "#DAA520"],
  platinum: ["#8B5CF6", "#6D28D9"],
};

// ─── Category → default fallback colors ──────────────────────────────────────
const categoryColors: Record<string, [string, string]> = {
  domain_mastery: ["#2563EB", "#1E40AF"],
  regulatory:     ["#DC2626", "#991B1B"],
  advisory:       ["#059669", "#047857"],
  wealthtech:     ["#7C3AED", "#5B21B6"],
  architecture:   ["#0891B2", "#0E7490"],
  operations:     ["#EA580C", "#C2410C"],
  analytics:      ["#2563EB", "#1D4ED8"],
  security:       ["#DC2626", "#B91C1C"],
  learning_path:  ["#0D9488", "#0F766E"],
  legendary:      ["#F59E0B", "#D97706"],
};

// ─── Size presets ────────────────────────────────────────────────────────────
const sizeMap = {
  sm: { outer: 48, icon: 18, label: "text-[10px]", ring: 2 },
  md: { outer: 72, icon: 28, label: "text-xs",     ring: 3 },
  lg: { outer: 112, icon: 44, label: "text-sm",    ring: 4 },
};

// ─── SVG Shape Frames ────────────────────────────────────────────────────────
function SealShape({ size, fill, stroke }: { size: number; fill: string; stroke: string }) {
  const r = size / 2;
  const points = 12;
  const inner = r * 0.72;
  const outer = r * 0.95;
  const d = Array.from({ length: points * 2 }, (_, i) => {
    const angle = (Math.PI * i) / points - Math.PI / 2;
    const rad = i % 2 === 0 ? outer : inner;
    return `${r + rad * Math.cos(angle)},${r + rad * Math.sin(angle)}`;
  }).join(" ");
  return (
    <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
      <polygon points={d} fill={fill} stroke={stroke} strokeWidth="1.5" />
    </svg>
  );
}

function ShieldShape({ size, fill, stroke }: { size: number; fill: string; stroke: string }) {
  const w = size, h = size;
  return (
    <svg width={w} height={h} viewBox={`0 0 ${w} ${h}`}>
      <path
        d={`M${w/2} ${h*0.04} L${w*0.92} ${h*0.2} L${w*0.92} ${h*0.55} Q${w*0.92} ${h*0.82} ${w/2} ${h*0.96} Q${w*0.08} ${h*0.82} ${w*0.08} ${h*0.55} L${w*0.08} ${h*0.2} Z`}
        fill={fill} stroke={stroke} strokeWidth="1.5"
      />
    </svg>
  );
}

function HexagonShape({ size, fill, stroke }: { size: number; fill: string; stroke: string }) {
  const w = size, h = size;
  const r = w * 0.46;
  const cx = w / 2, cy = h / 2;
  const pts = Array.from({ length: 6 }, (_, i) => {
    const angle = (Math.PI / 3) * i - Math.PI / 2;
    return `${cx + r * Math.cos(angle)},${cy + r * Math.sin(angle)}`;
  }).join(" ");
  return (
    <svg width={w} height={h} viewBox={`0 0 ${w} ${h}`}>
      <polygon points={pts} fill={fill} stroke={stroke} strokeWidth="1.5" />
    </svg>
  );
}

function ColumnShape({ size, fill, stroke }: { size: number; fill: string; stroke: string }) {
  const w = size, h = size;
  return (
    <svg width={w} height={h} viewBox={`0 0 ${w} ${h}`}>
      <rect x={w*0.12} y={h*0.06} width={w*0.76} height={h*0.88} rx={w*0.06} ry={h*0.06} 
        fill={fill} stroke={stroke} strokeWidth="1.5" />
      <rect x={w*0.18} y={h*0.06} width={w*0.64} height={h*0.08} rx={w*0.03}
        fill={stroke} opacity="0.3" />
      <rect x={w*0.18} y={h*0.86} width={w*0.64} height={h*0.08} rx={w*0.03}
        fill={stroke} opacity="0.3" />
    </svg>
  );
}

function RibbonShape({ size, fill, stroke }: { size: number; fill: string; stroke: string }) {
  const w = size, h = size;
  return (
    <svg width={w} height={h} viewBox={`0 0 ${w} ${h}`}>
      <circle cx={w/2} cy={h*0.38} r={w*0.34} fill={fill} stroke={stroke} strokeWidth="1.5" />
      <path
        d={`M${w*0.3} ${h*0.62} L${w*0.2} ${h*0.95} L${w*0.38} ${h*0.82} L${w/2} ${h*0.95} L${w*0.62} ${h*0.82} L${w*0.8} ${h*0.95} L${w*0.7} ${h*0.62}`}
        fill={fill} stroke={stroke} strokeWidth="1" opacity="0.85"
      />
    </svg>
  );
}

function CircleShape({ size, fill, stroke }: { size: number; fill: string; stroke: string }) {
  return (
    <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
      <circle cx={size/2} cy={size/2} r={size*0.44} fill={fill} stroke={stroke} strokeWidth="2" />
      <circle cx={size/2} cy={size/2} r={size*0.38} fill="none" stroke={stroke} strokeWidth="0.5" opacity="0.4" />
    </svg>
  );
}

const shapeComponents: Record<string, typeof SealShape> = {
  seal: SealShape,
  shield: ShieldShape,
  hexagon: HexagonShape,
  column: ColumnShape,
  ribbon: RibbonShape,
  circle: CircleShape,
};

// ─── Main BadgeCard Component ────────────────────────────────────────────────
export function BadgeCard({
  title,
  tier,
  category,
  shape,
  colors,
  iconUrl,
  points,
  size = "md",
  className,
  showLabel = true,
}: BadgeCardProps) {
  const dims = sizeMap[size];
  
  // Resolve colors: custom colors > tier gradient > category colors > default
  const resolvedColors: [string, string] = 
    colors && colors.length >= 2 ? [colors[0], colors[1]] :
    colors && colors.length === 1 ? [colors[0], colors[0]] :
    tier && tierGradients[tier] ? tierGradients[tier] :
    category && categoryColors[category as string] ? categoryColors[category as string] :
    ["#6366F1", "#4F46E5"];

  // Resolve icon
  const IconComponent = category ? (categoryIcons[category as string] || Award) : Award;
  
  // Resolve shape
  const resolvedShape = shape || (category === "regulatory" ? "shield" : 
    category === "wealthtech" ? "hexagon" : 
    category === "architecture" ? "column" :
    category === "learning_path" ? "ribbon" :
    category === "legendary" ? "seal" : "circle");
  
  const ShapeComponent = shapeComponents[resolvedShape] || CircleShape;

  return (
    <div className={cn("flex flex-col items-center gap-1", className)}>
      {/* Badge shape with icon overlay */}
      <div className="relative" style={{ width: dims.outer, height: dims.outer }}>
        <ShapeComponent 
          size={dims.outer} 
          fill={`url(#grad-${title.replace(/\s/g, "")})`}
          stroke={resolvedColors[1]}
        />
        {/* SVG gradient definition */}
        <svg width="0" height="0" className="absolute">
          <defs>
            <linearGradient id={`grad-${title.replace(/\s/g, "")}`} x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor={resolvedColors[0]} />
              <stop offset="100%" stopColor={resolvedColors[1]} />
            </linearGradient>
          </defs>
        </svg>
        {/* Icon/Image overlay */}
        <div className="absolute inset-0 flex items-center justify-center">
          {iconUrl ? (
            <img 
              src={iconUrl} 
              alt={title} 
              loading="lazy"
              className="rounded-full object-cover"
              style={{ width: dims.icon, height: dims.icon }}
            />
          ) : (
            <IconComponent 
              className="text-white drop-shadow-sm" 
              style={{ width: dims.icon, height: dims.icon }} 
            />
          )}
        </div>
        {/* Tier ring for platinum/gold */}
        {(tier === "platinum" || tier === "gold") && (
          <div 
            className="absolute inset-0 rounded-full animate-pulse pointer-events-none"
            style={{ 
              boxShadow: `0 0 ${dims.ring * 3}px ${tierGradients[tier]?.[0] || "#FFD700"}40`,
            }}
          />
        )}
      </div>
      {/* Label */}
      {showLabel && (
        <div className="text-center max-w-[120px]">
          <p className={cn("font-medium leading-tight truncate", dims.label)}>{title}</p>
          {points && size !== "sm" && (
            <p className="text-[10px] text-muted-foreground">{points} XP</p>
          )}
        </div>
      )}
    </div>
  );
}

// ─── BadgeCard Inline (horizontal layout for lists) ──────────────────────────
export function BadgeCardInline({
  title,
  tier,
  category,
  colors,
  iconUrl,
  points,
  description,
  className,
}: BadgeCardProps & { description?: string | null }) {
  const resolvedColors: [string, string] = 
    colors && colors.length >= 2 ? [colors[0], colors[1]] :
    tier && tierGradients[tier] ? tierGradients[tier] :
    category && categoryColors[category as string] ? categoryColors[category as string] :
    ["#6366F1", "#4F46E5"];

  const IconComponent = category ? (categoryIcons[category as string] || Award) : Award;

  const tierLabel = tier ? tier.charAt(0).toUpperCase() + tier.slice(1) : null;

  return (
    <div className={cn("flex items-center gap-3 p-3 rounded-xl border bg-card", className)}>
      <div 
        className="w-12 h-12 rounded-full flex items-center justify-center flex-shrink-0 shadow-sm"
        style={{ background: `linear-gradient(135deg, ${resolvedColors[0]}, ${resolvedColors[1]})` }}
      >
        {iconUrl ? (
          <img src={iconUrl} alt={title} loading="lazy" className="w-7 h-7 rounded-full object-cover" />
        ) : (
          <IconComponent className="w-6 h-6 text-white" />
        )}
      </div>
      <div className="flex-1 min-w-0">
        <p className="font-semibold text-sm truncate">{title}</p>
        {description && <p className="text-xs text-muted-foreground line-clamp-1">{description}</p>}
        <div className="flex items-center gap-2 mt-0.5">
          {tierLabel && (
            <span className="text-[10px] font-medium px-1.5 py-0.5 rounded-full" style={{
              backgroundColor: resolvedColors[0] + "20",
              color: resolvedColors[1],
            }}>{tierLabel}</span>
          )}
          {points && <span className="text-[10px] text-muted-foreground">{points} XP</span>}
        </div>
      </div>
    </div>
  );
}
