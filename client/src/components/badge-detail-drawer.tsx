import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { BadgeCard, type BadgeTier, type BadgeCategory } from "@/components/badge-card";
import { BadgeShareDialog } from "@/components/badge-share";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { useState } from "react";
import {
  Award, Calendar, Lock, Share2, Star, CheckCircle2,
  Target, BookOpen, FileCheck, Route,
} from "lucide-react";

// ─── Types ────────────────────────────────────────────────────────────────────
export interface CatalogBadge {
  badgeId: string;
  title: string;
  description: string | null;
  badgeKey: string;
  iconUrl: string | null;
  tier: string | null;
  category: string | null;
  shape: string | null;
  colors: any;
  points: number | null;
  track: string | null;
  isLegendary: boolean | null;
  rules: { ruleType: string; ruleParams: any }[];
  earned: boolean;
  earnedAt: string | null;
  issuedId: string | null;
}

const categoryLabels: Record<string, string> = {
  domain_mastery: "Domain Mastery",
  regulatory: "Regulatory & Compliance",
  advisory: "Advisory Skills",
  wealthtech: "WealthTech",
  architecture: "Architecture",
  operations: "Operations",
  analytics: "Analytics & Data",
  security: "Security",
  learning_path: "Learning Path",
  legendary: "Legendary",
};

const tierLabels: Record<string, string> = {
  bronze: "Bronze",
  silver: "Silver",
  gold: "Gold",
  platinum: "Platinum",
};

const tierColors: Record<string, string> = {
  bronze: "bg-amber-700/10 text-amber-700 border-amber-700/30",
  silver: "bg-slate-400/10 text-slate-500 border-slate-400/30",
  gold: "bg-yellow-500/10 text-yellow-600 border-yellow-500/30",
  platinum: "bg-violet-500/10 text-violet-600 border-violet-500/30",
};

const ruleTypeLabels: Record<string, { label: string; icon: typeof Award }> = {
  assessment_pass: { label: "Pass Assessment", icon: FileCheck },
  course_complete: { label: "Complete Course", icon: BookOpen },
  path_complete: { label: "Complete Learning Path", icon: Route },
  xp_threshold: { label: "Earn XP", icon: Star },
  streak: { label: "Maintain Streak", icon: Target },
};

// ─── Component ────────────────────────────────────────────────────────────────
export function BadgeDetailDrawer({
  badge,
  open,
  onOpenChange,
}: {
  badge: CatalogBadge | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const [showShare, setShowShare] = useState(false);

  if (!badge) return null;

  const tier = badge.tier as BadgeTier | undefined;
  const category = badge.category as BadgeCategory | undefined;
  const colorsArr = Array.isArray(badge.colors)
    ? badge.colors
    : badge.colors
    ? Object.values(badge.colors)
    : null;

  return (
    <>
      <Sheet open={open} onOpenChange={onOpenChange}>
        <SheetContent className="w-[400px] sm:w-[440px] overflow-y-auto p-0">
          {/* Gradient Header */}
          <div
            className="relative px-6 pt-8 pb-10 flex flex-col items-center"
            style={{
              background: (() => {
                const c =
                  colorsArr && colorsArr.length >= 2
                    ? colorsArr
                    : tier === "gold"
                    ? ["#FFD700", "#DAA520"]
                    : tier === "platinum"
                    ? ["#8B5CF6", "#6D28D9"]
                    : tier === "silver"
                    ? ["#C0C0C0", "#808080"]
                    : tier === "bronze"
                    ? ["#CD7F32", "#A0522D"]
                    : ["#6366F1", "#4F46E5"];
                return `linear-gradient(135deg, ${c[0]}, ${c[1]})`;
              })(),
            }}
          >
            <SheetHeader className="sr-only">
              <SheetTitle>{badge.title}</SheetTitle>
            </SheetHeader>

            {/* Status indicator */}
            {badge.earned ? (
              <div className="absolute top-3 right-3">
                <Badge className="bg-white/20 text-white border-white/30 backdrop-blur-sm gap-1">
                  <CheckCircle2 className="h-3 w-3" />
                  Earned
                </Badge>
              </div>
            ) : (
              <div className="absolute top-3 right-3">
                <Badge variant="outline" className="bg-black/20 text-white/80 border-white/20 backdrop-blur-sm gap-1">
                  <Lock className="h-3 w-3" />
                  Locked
                </Badge>
              </div>
            )}

            {/* Large badge visual */}
            <div className={!badge.earned ? "opacity-60 grayscale-[40%]" : ""}>
              <BadgeCard
                title={badge.title}
                tier={tier}
                category={category}
                shape={badge.shape}
                colors={colorsArr}
                iconUrl={badge.iconUrl}
                points={badge.points}
                size="lg"
                showLabel={false}
              />
            </div>
          </div>

          {/* Body */}
          <div className="px-6 py-5 space-y-5">
            {/* Title + tier + points */}
            <div>
              <h2 className="text-lg font-bold">{badge.title}</h2>
              <div className="flex items-center gap-2 mt-1.5 flex-wrap">
                {tier && (
                  <Badge
                    variant="outline"
                    className={tierColors[tier] || ""}
                  >
                    {tierLabels[tier] || tier}
                  </Badge>
                )}
                {category && (
                  <Badge variant="secondary">
                    {categoryLabels[category] || category}
                  </Badge>
                )}
                {badge.points && (
                  <span className="text-sm text-muted-foreground flex items-center gap-1">
                    <Star className="h-3.5 w-3.5 text-yellow-500" />
                    {badge.points} XP
                  </span>
                )}
              </div>
            </div>

            {/* Description */}
            {badge.description && (
              <p className="text-sm text-muted-foreground leading-relaxed">
                {badge.description}
              </p>
            )}

            <Separator />

            {/* Earn criteria */}
            {badge.rules.length > 0 && (
              <div>
                <h3 className="text-sm font-semibold mb-3 flex items-center gap-2">
                  <Target className="h-4 w-4 text-primary" />
                  How to Earn
                </h3>
                <div className="space-y-2">
                  {badge.rules.map((rule, idx) => {
                    const meta = ruleTypeLabels[rule.ruleType] || {
                      label: rule.ruleType,
                      icon: Award,
                    };
                    const Icon = meta.icon;
                    return (
                      <div
                        key={idx}
                        className="flex items-start gap-3 p-3 rounded-lg bg-muted/50 border"
                      >
                        <Icon className="h-4 w-4 mt-0.5 text-muted-foreground flex-shrink-0" />
                        <div className="text-sm">
                          <p className="font-medium">{meta.label}</p>
                          {rule.ruleParams && typeof rule.ruleParams === "object" && (
                            <p className="text-xs text-muted-foreground mt-0.5">
                              {formatRuleParams(rule.ruleType, rule.ruleParams)}
                            </p>
                          )}
                        </div>
                        {badge.earned && (
                          <CheckCircle2 className="h-4 w-4 text-green-500 ml-auto flex-shrink-0 mt-0.5" />
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Earned date */}
            {badge.earned && badge.earnedAt && (
              <>
                <Separator />
                <div className="flex items-center gap-2 text-sm">
                  <Calendar className="h-4 w-4 text-muted-foreground" />
                  <span className="text-muted-foreground">Earned on</span>
                  <span className="font-medium">
                    {new Date(badge.earnedAt).toLocaleDateString("en-US", {
                      year: "numeric",
                      month: "long",
                      day: "numeric",
                    })}
                  </span>
                </div>
              </>
            )}

            {/* Legendary callout */}
            {badge.isLegendary && (
              <div className="rounded-lg bg-gradient-to-r from-amber-500/10 to-orange-500/10 border border-amber-500/20 p-3 flex items-start gap-2">
                <Award className="h-5 w-5 text-amber-500 flex-shrink-0" />
                <div>
                  <p className="text-sm font-semibold text-amber-700 dark:text-amber-400">
                    Legendary Badge
                  </p>
                  <p className="text-xs text-muted-foreground mt-0.5">
                    Only a select few have earned this distinction
                  </p>
                </div>
              </div>
            )}

            {/* Actions */}
            {badge.earned && (
              <>
                <Separator />
                <Button
                  variant="outline"
                  className="w-full gap-2"
                  onClick={() => setShowShare(true)}
                >
                  <Share2 className="h-4 w-4" />
                  Share Badge
                </Button>
              </>
            )}
          </div>
        </SheetContent>
      </Sheet>

      {/* Share sub-dialog */}
      <BadgeShareDialog
        open={showShare}
        onOpenChange={setShowShare}
        badge={{
          title: badge.title,
          tier,
          category,
          shape: badge.shape,
          colors: colorsArr,
          iconUrl: badge.iconUrl,
          points: badge.points,
          description: badge.description,
          earnedDate: badge.earnedAt,
        }}
      />
    </>
  );
}

// ─── Helpers ──────────────────────────────────────────────────────────────────
function formatRuleParams(ruleType: string, params: any): string {
  if (!params) return "";
  switch (ruleType) {
    case "assessment_pass":
      return params.minScore
        ? `Score at least ${params.minScore}%`
        : "Pass the related assessment";
    case "course_complete":
      return params.courseTitle
        ? `Complete "${params.courseTitle}"`
        : "Complete the required course";
    case "path_complete":
      return params.pathTitle
        ? `Finish "${params.pathTitle}" learning path`
        : "Complete the learning path";
    case "xp_threshold":
      return params.threshold
        ? `Accumulate ${params.threshold} XP`
        : "Reach the XP threshold";
    case "streak":
      return params.days
        ? `Maintain a ${params.days}-day streak`
        : "Keep a learning streak going";
    default:
      return JSON.stringify(params);
  }
}
