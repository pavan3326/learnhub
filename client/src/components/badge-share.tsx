import { useRef, useCallback } from "react";
import { BadgeCard, type BadgeCardProps } from "@/components/badge-card";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Download, Share2, Copy, Check } from "lucide-react";
import { useState } from "react";
import { useToast } from "@/hooks/use-toast";

interface BadgeShareCardProps extends BadgeCardProps {
  description?: string | null;
  earnedDate?: string | null;
  learnerName?: string;
}

export function BadgeShareDialog({
  open,
  onOpenChange,
  badge,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  badge: BadgeShareCardProps;
}) {
  const cardRef = useRef<HTMLDivElement>(null);
  const [copied, setCopied] = useState(false);
  const { toast } = useToast();

  const handleDownload = useCallback(async () => {
    const card = cardRef.current;
    if (!card) return;

    try {
      // Use canvas to render the card as PNG
      const canvas = document.createElement("canvas");
      const scale = 2; // retina quality
      const rect = card.getBoundingClientRect();
      canvas.width = rect.width * scale;
      canvas.height = rect.height * scale;
      const ctx = canvas.getContext("2d");
      if (!ctx) return;

      ctx.scale(scale, scale);

      // Draw background
      ctx.fillStyle = "#ffffff";
      ctx.roundRect(0, 0, rect.width, rect.height, 16);
      ctx.fill();

      // Draw gradient header
      const headerHeight = 80;
      const gradient = ctx.createLinearGradient(0, 0, rect.width, headerHeight);
      const colors = badge.colors && badge.colors.length >= 2
        ? badge.colors : ["#6366F1", "#4F46E5"];
      gradient.addColorStop(0, colors[0]);
      gradient.addColorStop(1, colors[1]);
      ctx.fillStyle = gradient;
      ctx.roundRect(0, 0, rect.width, headerHeight, [16, 16, 0, 0]);
      ctx.fill();

      // Draw title
      ctx.fillStyle = "#ffffff";
      ctx.font = "bold 18px system-ui, sans-serif";
      ctx.fillText(badge.title, 20, 35);

      // Draw tier badge
      if (badge.tier) {
        ctx.font = "12px system-ui, sans-serif";
        ctx.fillText(`${badge.tier.toUpperCase()} · ${badge.points || 0} XP`, 20, 58);
      }

      // Draw description
      if (badge.description) {
        ctx.fillStyle = "#6b7280";
        ctx.font = "13px system-ui, sans-serif";
        const words = badge.description.split(" ");
        let line = "";
        let y = headerHeight + 30;
        for (const word of words) {
          const test = line + word + " ";
          if (ctx.measureText(test).width > rect.width - 40) {
            ctx.fillText(line, 20, y);
            line = word + " ";
            y += 18;
            if (y > headerHeight + 80) break;
          } else {
            line = test;
          }
        }
        ctx.fillText(line, 20, y);
      }

      // Draw footer
      ctx.fillStyle = "#9ca3af";
      ctx.font = "11px system-ui, sans-serif";
      const footerY = rect.height - 20;
      if (badge.earnedDate) {
        ctx.fillText(`Earned: ${new Date(badge.earnedDate).toLocaleDateString()}`, 20, footerY);
      }
      if (badge.learnerName) {
        ctx.fillText(badge.learnerName, rect.width - ctx.measureText(badge.learnerName).width - 20, footerY);
      }

      // Draw border
      ctx.strokeStyle = "#e5e7eb";
      ctx.lineWidth = 1;
      ctx.roundRect(0.5, 0.5, rect.width - 1, rect.height - 1, 16);
      ctx.stroke();

      // Download
      const link = document.createElement("a");
      link.download = `badge-${badge.title.toLowerCase().replace(/\s+/g, "-")}.png`;
      link.href = canvas.toDataURL("image/png");
      link.click();

      toast({ title: "Badge downloaded", description: "PNG saved to your downloads" });
    } catch (err) {
      toast({ title: "Download failed", description: "Could not generate image", variant: "destructive" });
    }
  }, [badge, toast]);

  const handleCopyText = useCallback(() => {
    const text = [
      `🏆 ${badge.title}`,
      badge.tier ? `Tier: ${badge.tier.charAt(0).toUpperCase() + badge.tier.slice(1)} · ${badge.points || 0} XP` : null,
      badge.category ? `Category: ${badge.category.replace(/_/g, " ")}` : null,
      badge.description || null,
      badge.earnedDate ? `Earned: ${new Date(badge.earnedDate).toLocaleDateString()}` : null,
    ].filter(Boolean).join("\n");

    navigator.clipboard.writeText(text).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
      toast({ title: "Copied to clipboard" });
    });
  }, [badge, toast]);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Share2 className="h-5 w-5" />
            Share Badge
          </DialogTitle>
        </DialogHeader>

        {/* Preview Card */}
        <div
          ref={cardRef}
          className="rounded-2xl border overflow-hidden bg-white shadow-sm"
          style={{ width: 360, minHeight: 200 }}
        >
          {/* Header gradient */}
          <div
            className="p-5 flex items-center gap-4"
            style={{
              background: `linear-gradient(135deg, ${
                badge.colors && badge.colors.length >= 2
                  ? `${badge.colors[0]}, ${badge.colors[1]}`
                  : "#6366F1, #4F46E5"
              })`,
            }}
          >
            <BadgeCard
              {...badge}
              size="md"
              showLabel={false}
              className="flex-shrink-0"
            />
            <div className="text-white min-w-0">
              <h3 className="font-bold text-lg leading-tight truncate">{badge.title}</h3>
              {badge.tier && (
                <p className="text-white/80 text-sm mt-0.5 capitalize">
                  {badge.tier} · {badge.points || 0} XP
                </p>
              )}
            </div>
          </div>
          {/* Body */}
          <div className="p-5">
            {badge.description && (
              <p className="text-gray-600 text-sm line-clamp-3">{badge.description}</p>
            )}
            <div className="flex items-center justify-between mt-4 text-xs text-gray-400">
              {badge.earnedDate && (
                <span>Earned {new Date(badge.earnedDate).toLocaleDateString()}</span>
              )}
              {badge.learnerName && <span>{badge.learnerName}</span>}
            </div>
          </div>
        </div>

        {/* Actions */}
        <div className="flex gap-2 mt-2">
          <Button onClick={handleDownload} className="flex-1">
            <Download className="h-4 w-4 mr-2" />
            Download PNG
          </Button>
          <Button variant="outline" onClick={handleCopyText} className="flex-1">
            {copied ? <Check className="h-4 w-4 mr-2" /> : <Copy className="h-4 w-4 mr-2" />}
            {copied ? "Copied!" : "Copy Text"}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
