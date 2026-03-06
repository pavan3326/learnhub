import { useState, useEffect, useRef, useCallback, type ReactNode } from "react";
import { motion, AnimatePresence } from "framer-motion";

// ─── Animated Score Counter ───
// Counts up from 0 to `value` with spring physics
export function AnimatedCounter({
  value,
  duration = 1.5,
  suffix = "",
  className,
}: {
  value: number;
  duration?: number;
  suffix?: string;
  className?: string;
}) {
  const [display, setDisplay] = useState(0);
  const startTime = useRef<number | null>(null);
  const frameRef = useRef<number>(0);

  useEffect(() => {
    startTime.current = null;
    const animate = (timestamp: number) => {
      if (!startTime.current) startTime.current = timestamp;
      const progress = Math.min((timestamp - startTime.current) / (duration * 1000), 1);
      // ease-out cubic
      const eased = 1 - Math.pow(1 - progress, 3);
      setDisplay(Math.round(eased * value));
      if (progress < 1) {
        frameRef.current = requestAnimationFrame(animate);
      }
    };
    frameRef.current = requestAnimationFrame(animate);
    return () => cancelAnimationFrame(frameRef.current);
  }, [value, duration]);

  return (
    <span className={`score-glow ${className || ""}`}>
      {display}{suffix}
    </span>
  );
}

// ─── CSS Success Checkmark ───
// Draws a circle then a checkmark inside (iOS-style)
export function SuccessCheckmark({
  size = 56,
  color = "hsl(142, 71%, 45%)",
  className,
}: {
  size?: number;
  color?: string;
  className?: string;
}) {
  return (
    <div className={`success-checkmark inline-flex ${className || ""}`}>
      <svg
        width={size}
        height={size}
        viewBox="0 0 52 52"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
      >
        <circle
          className="circle"
          cx="26"
          cy="26"
          r="25"
          fill="none"
          stroke={color}
          strokeWidth="2"
        />
        <path
          className="check"
          d="M14.1 27.2l7.1 7.2 16.7-16.8"
          fill="none"
          stroke={color}
          strokeWidth="3"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    </div>
  );
}

// ─── Floating XP Animation ───
// Shows "+X XP" floating upward and fading out
export function FloatingXP({
  points,
  show,
  onDone,
  className,
}: {
  points: number;
  show: boolean;
  onDone?: () => void;
  className?: string;
}) {
  useEffect(() => {
    if (show && onDone) {
      const timer = setTimeout(onDone, 1500);
      return () => clearTimeout(timer);
    }
  }, [show, onDone]);

  if (!show) return null;

  return (
    <div className={`xp-float fixed top-1/3 left-1/2 -translate-x-1/2 z-50 ${className || ""}`}>
      <div className="flex items-center gap-2 bg-primary/90 text-primary-foreground px-6 py-3 rounded-full shadow-2xl text-xl font-bold">
        <svg className="h-6 w-6" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
          <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26" />
        </svg>
        +{points} XP
      </div>
    </div>
  );
}

// ─── Contextual Loading Tips ───
const learningTips = [
  "Did you know? Learners who review notes daily retain 60% more information.",
  "Tip: Try explaining concepts to someone else — it boosts retention by 90%!",
  "Fun fact: Your brain forms new neural pathways with every lesson completed.",
  "Pro tip: Taking short breaks between lessons improves focus and memory.",
  "78% of learners who complete assessments on the first try score higher overall.",
  "Spacing your learning over time is more effective than cramming.",
  "Active recall (testing yourself) is the #1 study technique according to research.",
  "Your brain processes information better in 25-minute focused sessions.",
  "Connecting new knowledge to things you already know strengthens memory.",
  "Learners who set goals are 42% more likely to complete their courses.",
];

export function LoadingWithTips({
  title = "Loading...",
  className,
}: {
  title?: string;
  className?: string;
}) {
  const [tipIndex, setTipIndex] = useState(() => Math.floor(Math.random() * learningTips.length));

  useEffect(() => {
    const interval = setInterval(() => {
      setTipIndex((prev) => (prev + 1) % learningTips.length);
    }, 4000);
    return () => clearInterval(interval);
  }, []);

  return (
    <div className={`flex flex-col items-center justify-center min-h-[50vh] space-y-6 ${className || ""}`}>
      {/* Pulsing book animation */}
      <div className="relative">
        <div className="w-16 h-16 rounded-2xl bg-primary/10 flex items-center justify-center animate-pulse">
          <svg className="h-8 w-8 text-primary" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z"/>
            <path d="M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z"/>
          </svg>
        </div>
        <div className="absolute inset-0 w-16 h-16 rounded-2xl bg-primary/5 animate-ping" />
      </div>

      <h2 className="text-lg font-semibold text-foreground">{title}</h2>

      {/* Shimmer skeleton lines */}
      <div className="w-72 space-y-2">
        <div className="h-3 skeleton-shimmer rounded-full" />
        <div className="h-3 skeleton-shimmer rounded-full w-3/4 mx-auto" />
        <div className="h-3 skeleton-shimmer rounded-full w-1/2 mx-auto" />
      </div>

      {/* Rotating tips */}
      <AnimatePresence mode="wait">
        <motion.p
          key={tipIndex}
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -10 }}
          transition={{ duration: 0.3 }}
          className="text-sm text-muted-foreground text-center max-w-sm px-4 italic"
        >
          💡 {learningTips[tipIndex]}
        </motion.p>
      </AnimatePresence>
    </div>
  );
}

// ─── Shimmer Skeleton ───
// Drop-in replacement for Skeleton with shimmer effect
export function ShimmerSkeleton({
  className,
}: {
  className?: string;
}) {
  return (
    <div className={`skeleton-shimmer rounded-md ${className || ""}`} />
  );
}

// ─── Ripple Delete Wrapper ───
// Wraps an item that will animate out when deleted
export function RippleDelete({
  children,
  isDeleting,
  onAnimationEnd,
  className,
}: {
  children: ReactNode;
  isDeleting: boolean;
  onAnimationEnd?: () => void;
  className?: string;
}) {
  return (
    <div
      className={`${isDeleting ? "ripple-delete" : ""} ${className || ""}`}
      onAnimationEnd={isDeleting ? onAnimationEnd : undefined}
    >
      {children}
    </div>
  );
}

// ─── Progress Steps Loader ───
// Shows actual progress stages during loading
export function SteppedLoader({
  steps,
  currentStep,
  className,
}: {
  steps: string[];
  currentStep: number;
  className?: string;
}) {
  return (
    <div className={`flex flex-col items-center justify-center min-h-[40vh] space-y-6 ${className || ""}`}>
      <div className="relative w-16 h-16">
        <svg className="animate-spin h-16 w-16 text-primary/20" viewBox="0 0 24 24" fill="none">
          <circle cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="3" />
        </svg>
        <svg className="absolute inset-0 h-16 w-16 text-primary" viewBox="0 0 24 24" fill="none">
          <circle
            cx="12" cy="12" r="10"
            stroke="currentColor" strokeWidth="3"
            strokeDasharray={`${(currentStep / steps.length) * 63} 63`}
            strokeLinecap="round"
            className="transition-all duration-500"
          />
        </svg>
      </div>

      <div className="space-y-2 text-center">
        {steps.map((step, idx) => (
          <div
            key={step}
            className={`text-sm transition-all duration-300 ${
              idx < currentStep
                ? "text-primary font-medium"
                : idx === currentStep
                  ? "text-foreground font-semibold"
                  : "text-muted-foreground/50"
            }`}
          >
            {idx < currentStep ? "✓ " : idx === currentStep ? "→ " : "  "}
            {step}
          </div>
        ))}
      </div>
    </div>
  );
}
