interface ProgressRingProps {
  progress: number;
  size?: number;
  strokeWidth?: number;
  showLabel?: boolean;
  className?: string;
}

export function ProgressRing({
  progress,
  size = 96,
  strokeWidth = 8,
  showLabel = true,
  className = "",
}: ProgressRingProps) {
  const radius = (size - strokeWidth) / 2;
  const circumference = radius * 2 * Math.PI;
  const offset = circumference - (progress / 100) * circumference;

  const getColor = () => {
    if (progress >= 100) return "stroke-green-500";
    if (progress >= 50) return "stroke-blue-500";
    if (progress > 0) return "stroke-amber-500";
    return "stroke-muted";
  };

  return (
    <div className={`relative inline-flex items-center justify-center ${className}`} data-testid="progress-ring">
      <svg
        width={size}
        height={size}
        className="transform -rotate-90"
      >
        <circle
          className="stroke-muted"
          strokeWidth={strokeWidth}
          fill="transparent"
          r={radius}
          cx={size / 2}
          cy={size / 2}
        />
        <circle
          className={`${getColor()} transition-all duration-500 ease-out`}
          strokeWidth={strokeWidth}
          strokeLinecap="round"
          fill="transparent"
          r={radius}
          cx={size / 2}
          cy={size / 2}
          style={{
            strokeDasharray: circumference,
            strokeDashoffset: offset,
          }}
        />
      </svg>
      {showLabel && (
        <div className="absolute inset-0 flex items-center justify-center">
          <span className="text-xl font-bold text-foreground" data-testid="progress-value">
            {Math.round(progress)}%
          </span>
        </div>
      )}
    </div>
  );
}
