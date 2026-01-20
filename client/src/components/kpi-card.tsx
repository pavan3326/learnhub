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
    <Card className={`p-3 sm:p-4 lg:p-5 ${className}`} data-testid={`kpi-card-${title.toLowerCase().replace(/\s+/g, '-')}`}>
      <div className="flex items-start justify-between gap-2 sm:gap-3">
        <div className="flex-1 min-w-0">
          <p className="text-xs sm:text-sm font-medium text-muted-foreground uppercase tracking-wide mb-0.5 sm:mb-1 truncate">
            {title}
          </p>
          <p className="text-xl sm:text-2xl lg:text-3xl font-bold text-foreground" data-testid="kpi-value">
            {value}
          </p>
          {trend && (
            <div className={`flex flex-wrap items-center gap-1 mt-1 sm:mt-2 text-xs sm:text-sm ${trend.isPositive ? 'text-green-600 dark:text-green-400' : 'text-red-600 dark:text-red-400'}`}>
              {trend.isPositive ? (
                <TrendingUp className="h-3 w-3 sm:h-4 sm:w-4 flex-shrink-0" />
              ) : (
                <TrendingDown className="h-3 w-3 sm:h-4 sm:w-4 flex-shrink-0" />
              )}
              <span className="font-medium">{trend.value}%</span>
              <span className="text-muted-foreground whitespace-nowrap hidden sm:inline">vs last month</span>
            </div>
          )}
          {subtitle && (
            <p className="text-xs sm:text-sm text-muted-foreground mt-1 sm:mt-2 truncate">{subtitle}</p>
          )}
        </div>
        <div className="h-8 w-8 sm:h-10 sm:w-10 lg:h-12 lg:w-12 rounded-lg bg-primary/10 flex items-center justify-center flex-shrink-0">
          <Icon className="h-4 w-4 sm:h-5 sm:w-5 lg:h-6 lg:w-6 text-primary" />
        </div>
      </div>
    </Card>
  );
}
