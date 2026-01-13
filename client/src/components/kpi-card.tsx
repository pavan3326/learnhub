import { Card } from "@/components/ui/card";
import { LucideIcon, TrendingUp, TrendingDown } from "lucide-react";

interface KPICardProps {
  title: string;
  value: string | number;
  icon: LucideIcon;
  trend?: {
    value: number;
    isPositive: boolean;
  };
  subtitle?: string;
  className?: string;
}

export function KPICard({ title, value, icon: Icon, trend, subtitle, className = "" }: KPICardProps) {
  return (
    <Card className={`p-6 ${className}`} data-testid={`kpi-card-${title.toLowerCase().replace(/\s+/g, '-')}`}>
      <div className="flex items-start justify-between gap-4">
        <div className="flex-1">
          <p className="text-sm font-medium text-muted-foreground uppercase tracking-wide mb-1">
            {title}
          </p>
          <p className="text-3xl font-bold text-foreground" data-testid="kpi-value">
            {value}
          </p>
          {trend && (
            <div className={`flex flex-wrap items-center gap-1 mt-2 text-sm ${trend.isPositive ? 'text-green-600 dark:text-green-400' : 'text-red-600 dark:text-red-400'}`}>
              {trend.isPositive ? (
                <TrendingUp className="h-4 w-4 flex-shrink-0" />
              ) : (
                <TrendingDown className="h-4 w-4 flex-shrink-0" />
              )}
              <span className="font-medium">{trend.value}%</span>
              <span className="text-muted-foreground whitespace-nowrap">vs last month</span>
            </div>
          )}
          {subtitle && (
            <p className="text-sm text-muted-foreground mt-2">{subtitle}</p>
          )}
        </div>
        <div className="h-12 w-12 rounded-lg bg-primary/10 flex items-center justify-center flex-shrink-0">
          <Icon className="h-6 w-6 text-primary" />
        </div>
      </div>
    </Card>
  );
}
