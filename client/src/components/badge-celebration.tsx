import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Award, Trophy, Star, Target, Zap, Medal, Shield, Crown, X } from "lucide-react";
import { celebrateCompletion } from "@/lib/confetti";

interface EarnedBadge {
  issuedId: string;
  badgeId: string;
  triggerType: string;
  badge?: {
    badgeId: string;
    title: string;
    description: string | null;
    badgeKey: string;
    iconUrl?: string | null;
  } | null;
}

interface EarnedCertification {
  issuedId: string;
  certId: string;
  triggerType: string;
  certification?: {
    certId: string;
    title: string;
    description: string | null;
  } | null;
}

interface Credentials {
  badges: EarnedBadge[];
  certifications: EarnedCertification[];
}

const badgeIcons: Record<string, typeof Award> = {
  first_course: Trophy,
  streak_7: Zap,
  streak_30: Star,
  completionist: Target,
  fast_learner: Medal,
  top_performer: Crown,
  helper: Shield,
  default: Award,
};

const badgeColors: Record<string, string> = {
  first_course: "from-amber-400 to-amber-600",
  streak_7: "from-blue-400 to-blue-600",
  streak_30: "from-purple-400 to-purple-600",
  completionist: "from-green-400 to-green-600",
  fast_learner: "from-orange-400 to-orange-600",
  top_performer: "from-rose-400 to-rose-600",
  default: "from-primary/80 to-primary",
};

export function BadgeCelebrationModal({
  credentials,
  onClose,
}: {
  credentials: Credentials | null;
  onClose: () => void;
}) {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (
      credentials &&
      (credentials.badges.length > 0 || credentials.certifications.length > 0)
    ) {
      setOpen(true);
      // Fire confetti after a slight delay for visual impact
      setTimeout(() => celebrateCompletion(), 300);
    }
  }, [credentials]);

  const handleClose = () => {
    setOpen(false);
    onClose();
  };

  if (
    !credentials ||
    (credentials.badges.length === 0 && credentials.certifications.length === 0)
  ) {
    return null;
  }

  const hasBadges = credentials.badges.length > 0;
  const hasCerts = credentials.certifications.length > 0;

  return (
    <Dialog open={open} onOpenChange={(v) => { if (!v) handleClose(); }}>
      <DialogContent className="sm:max-w-md text-center" data-testid="badge-celebration-modal">
        <DialogTitle className="sr-only">Credentials Earned</DialogTitle>
        <button
          onClick={handleClose}
          className="absolute right-4 top-4 rounded-sm opacity-70 ring-offset-background transition-opacity hover:opacity-100 focus:outline-none"
          data-testid="button-close-celebration"
        >
          <X className="h-4 w-4" />
          <span className="sr-only">Close</span>
        </button>

        {/* Header */}
        <motion.div
          className="pt-2 pb-4"
          initial={{ opacity: 0, scale: 0.8 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ type: "spring", stiffness: 300, damping: 20, delay: 0.1 }}
        >
          <div className="relative mx-auto w-20 h-20 mb-4">
            <div className="absolute inset-0 rounded-full bg-gradient-to-br from-amber-300 to-amber-500 animate-pulse opacity-30" />
            <motion.div
              className="relative w-full h-full rounded-full bg-gradient-to-br from-amber-400 to-amber-600 flex items-center justify-center shadow-lg"
              animate={{ rotate: [0, -10, 10, -5, 5, 0] }}
              transition={{ duration: 0.6, delay: 0.3 }}
            >
              <Trophy className="h-10 w-10 text-white" />
            </motion.div>
          </div>
          <h2 className="text-2xl font-bold bg-gradient-to-r from-amber-500 to-orange-500 bg-clip-text text-transparent">
            Congratulations!
          </h2>
          <p className="text-muted-foreground text-sm mt-1">
            {hasBadges && hasCerts
              ? "You've earned new badges and certifications!"
              : hasBadges
                ? `You've earned ${credentials.badges.length === 1 ? "a new badge" : `${credentials.badges.length} new badges`}!`
                : `You've earned ${credentials.certifications.length === 1 ? "a new certification" : `${credentials.certifications.length} new certifications`}!`}
          </p>
        </motion.div>

        {/* Badges */}
        {hasBadges && (
          <div className="space-y-3">
            {credentials.badges.map((ib, idx) => {
              const badgeKey = ib.badge?.badgeKey || "default";
              const IconComponent = badgeIcons[badgeKey] || badgeIcons.default;
              const gradient = badgeColors[badgeKey] || badgeColors.default;
              const iconUrl = ib.badge?.iconUrl;
              return (
                <motion.div
                  key={ib.issuedId || ib.badgeId}
                  initial={{ opacity: 0, x: -30, scale: 0.9 }}
                  animate={{ opacity: 1, x: 0, scale: 1 }}
                  transition={{ type: "spring", stiffness: 300, damping: 22, delay: 0.4 + idx * 0.12 }}
                  className="flex items-center gap-4 p-4 rounded-xl border bg-card shadow-sm"
                  data-testid={`earned-badge-${ib.badgeId}`}
                >
                  {iconUrl ? (
                    <div className="w-14 h-14 rounded-full flex-shrink-0 shadow-md overflow-hidden ring-2 ring-amber-400/50">
                      <img
                        src={iconUrl}
                        alt={ib.badge?.title || "Badge"}
                        className="w-full h-full object-cover"
                      />
                    </div>
                  ) : (
                    <div
                      className={`w-14 h-14 rounded-full bg-gradient-to-br ${gradient} flex items-center justify-center flex-shrink-0 shadow-md`}
                    >
                      <IconComponent className="h-7 w-7 text-white" />
                    </div>
                  )}
                  <div className="text-left flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <Award className="h-4 w-4 text-amber-500" />
                      <span className="text-xs font-medium uppercase tracking-wide text-amber-600 dark:text-amber-400">Badge</span>
                    </div>
                    <h3 className="font-semibold text-foreground truncate">
                      {ib.badge?.title || "Badge Earned"}
                    </h3>
                    {ib.badge?.description && (
                      <p className="text-sm text-muted-foreground line-clamp-2">
                        {ib.badge.description}
                      </p>
                    )}
                  </div>
                </motion.div>
              );
            })}
          </div>
        )}

        {/* Certifications */}
        {hasCerts && (
          <div className="space-y-3 mt-2">
            {credentials.certifications.map((ic, idx) => (
              <motion.div
                key={ic.issuedId || ic.certId}
                initial={{ opacity: 0, x: -30, scale: 0.9 }}
                animate={{ opacity: 1, x: 0, scale: 1 }}
                transition={{ type: "spring", stiffness: 300, damping: 22, delay: 0.5 + idx * 0.12 }}
                className="flex items-center gap-4 p-4 rounded-xl border bg-card shadow-sm"
                data-testid={`earned-cert-${ic.certId}`}
              >
                <div className="w-14 h-14 rounded-full bg-gradient-to-br from-emerald-400 to-emerald-600 flex items-center justify-center flex-shrink-0 shadow-md">
                  <Medal className="h-7 w-7 text-white" />
                </div>
                <div className="text-left flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <Medal className="h-4 w-4 text-emerald-500" />
                    <span className="text-xs font-medium uppercase tracking-wide text-emerald-600 dark:text-emerald-400">Certification</span>
                  </div>
                  <h3 className="font-semibold text-foreground truncate">
                    {ic.certification?.title || "Certification Earned"}
                  </h3>
                  {ic.certification?.description && (
                    <p className="text-sm text-muted-foreground line-clamp-2">
                      {ic.certification.description}
                    </p>
                  )}
                </div>
              </motion.div>
            ))}
          </div>
        )}

        <Button onClick={handleClose} className="w-full mt-4" data-testid="button-dismiss-celebration">
          Awesome!
        </Button>
      </DialogContent>
    </Dialog>
  );
}
