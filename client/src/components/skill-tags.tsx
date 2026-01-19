import { Badge } from "@/components/ui/badge";
import { Code, Database, BarChart, Brain, Palette, Globe, Shield, Briefcase } from "lucide-react";

interface SkillTagsProps {
  skills?: string[];
  tags?: string[];
  maxTags?: number;
  size?: "sm" | "default";
}

const skillIcons: Record<string, typeof Code> = {
  python: Code,
  javascript: Code,
  typescript: Code,
  react: Code,
  sql: Database,
  data: BarChart,
  analytics: BarChart,
  "data analysis": BarChart,
  excel: BarChart,
  "machine learning": Brain,
  ai: Brain,
  design: Palette,
  ui: Palette,
  ux: Palette,
  web: Globe,
  security: Shield,
  business: Briefcase,
  management: Briefcase,
};

const getSkillIcon = (skill: string) => {
  const lowerSkill = skill.toLowerCase();
  for (const [key, Icon] of Object.entries(skillIcons)) {
    if (lowerSkill.includes(key)) return Icon;
  }
  return null;
};

export function SkillTags({ skills, tags, maxTags = 3, size = "default" }: SkillTagsProps) {
  const allTags = [...(skills || []), ...(tags || [])].filter(Boolean);
  if (allTags.length === 0) return null;

  const displayTags = allTags.slice(0, maxTags);
  const remainingCount = allTags.length - maxTags;

  return (
    <div className="flex flex-wrap gap-1" data-testid="skill-tags">
      {displayTags.map((tag, index) => {
        const Icon = getSkillIcon(tag);
        return (
          <Badge
            key={index}
            variant="outline"
            className={`gap-1 font-normal ${size === "sm" ? "text-xs" : ""}`}
            data-testid={`skill-tag-${index}`}
          >
            {Icon && <Icon className="h-3 w-3" />}
            {tag}
          </Badge>
        );
      })}
      {remainingCount > 0 && (
        <Badge
          variant="secondary"
          className={`font-normal ${size === "sm" ? "text-xs" : ""}`}
          data-testid="skill-tags-more"
        >
          +{remainingCount}
        </Badge>
      )}
    </div>
  );
}
