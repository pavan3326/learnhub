import { useEffect, useRef, useState, useCallback, useMemo } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import Plyr from "plyr";
import "plyr/dist/plyr.css";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Slider } from "@/components/ui/slider";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
  TooltipProvider,
} from "@/components/ui/tooltip";
import {
  SkipBack,
  SkipForward,
  Bookmark,
  BookmarkPlus,
  MessageSquare,
  Captions,
  CaptionsOff,
  Maximize2,
  PictureInPicture2,
  Volume2,
  VolumeX,
  Play,
  Pause,
  RotateCcw,
  Settings,
  Lock,
  Unlock,
} from "lucide-react";
import { apiRequest } from "@/lib/queryClient";
import { cn } from "@/lib/utils";
import { VideoTranscript } from "./video-transcript";
import { VideoBookmarks, type VideoBookmark } from "./video-bookmarks";

// ─── Types ────────────────────────────────────────────────────────────────
interface VideoPlayerProps {
  /** The direct URL, YouTube link, or Vimeo link */
  videoUrl: string;
  /** Optional title for accessibility / bookmarks */
  title?: string;
  /** VTT/SRT caption tracks */
  captions?: CaptionTrack[];
  /** Unit ID used for progress & bookmark persistence */
  unitId?: string;
  /** Block index inside the unit */
  blockIndex?: number;
  /** Whether learners can skip ahead (false = anti-skip) */
  allowSkip?: boolean;
  /** Called when ≥ threshold % of the video has been watched */
  onProgress?: (percent: number) => void;
  /** Completion threshold percentage (default 90) */
  completionThreshold?: number;
}

interface CaptionTrack {
  src: string;
  label: string;
  srclang: string;
  default?: boolean;
}

interface VideoWatchProgress {
  progressId: string;
  currentTime: number;
  duration: number;
  percentWatched: number;
  maxReachedTime: number;
  playbackSpeed: number;
  volume: number;
}

// ─── Helpers ──────────────────────────────────────────────────────────────
function parseVideoSource(url: string) {
  if (!url) return { provider: "html5" as const, id: "" };

  // YouTube
  if (url.includes("youtube.com") || url.includes("youtu.be")) {
    const id = url.includes("youtu.be")
      ? url.split("/").pop()?.split("?")[0] ?? ""
      : new URLSearchParams(new URL(url).search).get("v") ?? "";
    return { provider: "youtube" as const, id };
  }

  // Vimeo
  if (url.includes("vimeo.com")) {
    const id = url.split("/").pop()?.split("?")[0] ?? "";
    return { provider: "vimeo" as const, id };
  }

  return { provider: "html5" as const, id: url };
}

function formatTime(seconds: number): string {
  if (!seconds || isNaN(seconds)) return "0:00";
  const h = Math.floor(seconds / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  const s = Math.floor(seconds % 60);
  if (h > 0) return `${h}:${m.toString().padStart(2, "0")}:${s.toString().padStart(2, "0")}`;
  return `${m}:${s.toString().padStart(2, "0")}`;
}

const SPEED_OPTIONS = [0.5, 0.75, 1, 1.25, 1.5, 1.75, 2];
const SAVE_INTERVAL_MS = 5000; // save progress every 5 seconds

// ─── Component ────────────────────────────────────────────────────────────
export function EnhancedVideoPlayer({
  videoUrl,
  title,
  captions = [],
  unitId,
  blockIndex = 0,
  allowSkip = true,
  onProgress,
  completionThreshold = 90,
}: VideoPlayerProps) {
  const queryClient = useQueryClient();
  const containerRef = useRef<HTMLDivElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const plyrRef = useRef<Plyr | null>(null);
  const saveTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const maxReachedRef = useRef(0);
  const hasCompletedRef = useRef(false);

  // State
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [volume, setVolume] = useState(() => {
    const saved = localStorage.getItem("lh-video-volume");
    return saved ? parseFloat(saved) : 1;
  });
  const [isMuted, setIsMuted] = useState(false);
  const [speed, setSpeed] = useState(() => {
    const saved = localStorage.getItem("lh-video-speed");
    return saved ? parseFloat(saved) : 1;
  });
  const [showSpeedMenu, setShowSpeedMenu] = useState(false);
  const [showCaptions, setShowCaptions] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [showTranscript, setShowTranscript] = useState(false);
  const [showBookmarks, setShowBookmarks] = useState(false);
  const [antiSkipLocked, setAntiSkipLocked] = useState(!allowSkip);
  const [controlsVisible, setControlsVisible] = useState(true);
  const controlsTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [isReady, setIsReady] = useState(false);

  const { provider, id: sourceId } = useMemo(() => parseVideoSource(videoUrl), [videoUrl]);

  // ─── Fetch saved progress ─────────────────────────────────────────────
  const { data: savedProgress } = useQuery<VideoWatchProgress>({
    queryKey: [`/api/learner/video-progress/${unitId}/${blockIndex}`],
    enabled: !!unitId,
  });

  // ─── Fetch bookmarks ──────────────────────────────────────────────────
  const { data: bookmarks = [] } = useQuery<VideoBookmark[]>({
    queryKey: [`/api/learner/video-bookmarks/${unitId}/${blockIndex}`],
    enabled: !!unitId,
  });

  // ─── Save progress mutation ───────────────────────────────────────────
  const saveProgressMutation = useMutation({
    mutationFn: async (data: {
      currentTime: number;
      duration: number;
      percentWatched: number;
      maxReachedTime: number;
      playbackSpeed: number;
      volume: number;
    }) => {
      return apiRequest("PUT", `/api/learner/video-progress/${unitId}/${blockIndex}`, data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/learner/unit-progress"] });
    },
  });

  // ─── Add bookmark mutation ────────────────────────────────────────────
  const addBookmarkMutation = useMutation({
    mutationFn: async (data: { timestamp: number; note: string }) => {
      return apiRequest("POST", `/api/learner/video-bookmarks/${unitId}/${blockIndex}`, data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: [`/api/learner/video-bookmarks/${unitId}/${blockIndex}`],
      });
    },
  });

  // ─── Initialize Plyr (HTML5 only — YouTube/Vimeo use iframes) ─────────
  useEffect(() => {
    if (provider !== "html5" || !videoRef.current) return;

    const player = new Plyr(videoRef.current, {
      controls: [], // We provide our own custom controls
      autoplay: false,
      seekTime: 10,
      keyboard: { focused: false, global: false }, // we handle keyboard ourselves
      storage: { enabled: false },
      captions: { active: captions.length > 0, language: "auto" },
      speed: { selected: speed, options: SPEED_OPTIONS },
      tooltips: { controls: false, seek: true },
      fullscreen: { enabled: true, fallback: true },
    });

    plyrRef.current = player;

    player.on("ready", () => {
      setIsReady(true);
      player.volume = volume;
      player.speed = speed;

      // Restore saved position
      if (savedProgress?.currentTime && savedProgress.currentTime > 0) {
        player.currentTime = savedProgress.currentTime;
        maxReachedRef.current = savedProgress.maxReachedTime || savedProgress.currentTime;
      }
      if (savedProgress?.playbackSpeed) {
        player.speed = savedProgress.playbackSpeed;
        setSpeed(savedProgress.playbackSpeed);
      }
      if (savedProgress?.volume !== undefined) {
        player.volume = savedProgress.volume;
        setVolume(savedProgress.volume);
      }
    });

    player.on("timeupdate", () => {
      const t = player.currentTime;
      setCurrentTime(t);
      setDuration(player.duration);

      // Track max reached time (for anti-skip)
      if (t > maxReachedRef.current) {
        maxReachedRef.current = t;
      }

      // Completion check
      if (player.duration > 0) {
        const percent = (maxReachedRef.current / player.duration) * 100;
        if (percent >= completionThreshold && !hasCompletedRef.current) {
          hasCompletedRef.current = true;
          onProgress?.(100);
        }
      }
    });

    player.on("play", () => setIsPlaying(true));
    player.on("pause", () => setIsPlaying(false));
    player.on("ended", () => {
      setIsPlaying(false);
      if (!hasCompletedRef.current) {
        hasCompletedRef.current = true;
        onProgress?.(100);
      }
    });

    player.on("enterfullscreen", () => setIsFullscreen(true));
    player.on("exitfullscreen", () => setIsFullscreen(false));

    return () => {
      player.destroy();
      plyrRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [videoUrl, provider]);

  // ─── Periodic save ────────────────────────────────────────────────────
  useEffect(() => {
    if (!unitId || provider !== "html5") return;

    saveTimerRef.current = setInterval(() => {
      const player = plyrRef.current;
      if (!player || !player.duration) return;

      saveProgressMutation.mutate({
        currentTime: player.currentTime,
        duration: player.duration,
        percentWatched: Math.round((maxReachedRef.current / player.duration) * 100),
        maxReachedTime: maxReachedRef.current,
        playbackSpeed: player.speed,
        volume: player.volume,
      });
    }, SAVE_INTERVAL_MS);

    return () => {
      if (saveTimerRef.current) clearInterval(saveTimerRef.current);
    };
  }, [unitId, provider]);

  // ─── Save on unmount ──────────────────────────────────────────────────
  useEffect(() => {
    return () => {
      const player = plyrRef.current;
      if (!unitId || !player || !player.duration) return;

      // Fire-and-forget save
      fetch(`/api/learner/video-progress/${unitId}/${blockIndex}`, {
        method: "PUT",
        credentials: "include",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          currentTime: player.currentTime,
          duration: player.duration,
          percentWatched: Math.round((maxReachedRef.current / player.duration) * 100),
          maxReachedTime: maxReachedRef.current,
          playbackSpeed: player.speed,
          volume: player.volume,
        }),
        keepalive: true,
      }).catch(() => {});
    };
  }, [unitId, blockIndex]);

  // ─── Keyboard shortcuts ───────────────────────────────────────────────
  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      // Only handle when focus is on the player or body
      const tag = (e.target as HTMLElement)?.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return;

      const player = plyrRef.current;
      if (!player) return;

      switch (e.key.toLowerCase()) {
        case " ":
        case "k":
          e.preventDefault();
          player.togglePlay();
          break;
        case "j":
          e.preventDefault();
          seekRelative(-10);
          break;
        case "l":
          e.preventDefault();
          seekRelative(10);
          break;
        case "arrowleft":
          e.preventDefault();
          seekRelative(-5);
          break;
        case "arrowright":
          e.preventDefault();
          seekRelative(5);
          break;
        case "arrowup":
          e.preventDefault();
          adjustVolume(0.1);
          break;
        case "arrowdown":
          e.preventDefault();
          adjustVolume(-0.1);
          break;
        case "m":
          e.preventDefault();
          toggleMute();
          break;
        case "f":
          e.preventDefault();
          toggleFullscreen();
          break;
        case "c":
          e.preventDefault();
          setShowCaptions((prev) => !prev);
          break;
        case ",":
          if (e.shiftKey) {
            e.preventDefault();
            cycleSpeed(-1);
          }
          break;
        case ".":
          if (e.shiftKey) {
            e.preventDefault();
            cycleSpeed(1);
          }
          break;
        case "0":
        case "1":
        case "2":
        case "3":
        case "4":
        case "5":
        case "6":
        case "7":
        case "8":
        case "9": {
          e.preventDefault();
          const fraction = parseInt(e.key) / 10;
          seekTo(player.duration * fraction);
          break;
        }
      }
    };

    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, [antiSkipLocked]);

  // ─── Auto-hide controls ──────────────────────────────────────────────
  const showControls = useCallback(() => {
    setControlsVisible(true);
    if (controlsTimerRef.current) clearTimeout(controlsTimerRef.current);
    controlsTimerRef.current = setTimeout(() => {
      if (isPlaying) setControlsVisible(false);
    }, 3000);
  }, [isPlaying]);

  // ─── Player actions ───────────────────────────────────────────────────
  const togglePlay = useCallback(() => {
    plyrRef.current?.togglePlay();
  }, []);

  const seekRelative = useCallback(
    (seconds: number) => {
      const player = plyrRef.current;
      if (!player) return;
      let target = player.currentTime + seconds;

      // Anti-skip: can't seek past maxReached
      if (antiSkipLocked && target > maxReachedRef.current) {
        target = maxReachedRef.current;
      }

      player.currentTime = Math.max(0, Math.min(target, player.duration));
    },
    [antiSkipLocked]
  );

  const seekTo = useCallback(
    (time: number) => {
      const player = plyrRef.current;
      if (!player) return;

      if (antiSkipLocked && time > maxReachedRef.current) {
        time = maxReachedRef.current;
      }

      player.currentTime = Math.max(0, Math.min(time, player.duration));
    },
    [antiSkipLocked]
  );

  const adjustVolume = useCallback((delta: number) => {
    const player = plyrRef.current;
    if (!player) return;
    const newVol = Math.max(0, Math.min(1, player.volume + delta));
    player.volume = newVol;
    setVolume(newVol);
    setIsMuted(newVol === 0);
    localStorage.setItem("lh-video-volume", String(newVol));
  }, []);

  const toggleMute = useCallback(() => {
    const player = plyrRef.current;
    if (!player) return;
    player.muted = !player.muted;
    setIsMuted(player.muted);
  }, []);

  const setPlaybackSpeed = useCallback((newSpeed: number) => {
    const player = plyrRef.current;
    if (!player) return;
    player.speed = newSpeed;
    setSpeed(newSpeed);
    setShowSpeedMenu(false);
    localStorage.setItem("lh-video-speed", String(newSpeed));
  }, []);

  const cycleSpeed = useCallback(
    (direction: 1 | -1) => {
      const idx = SPEED_OPTIONS.indexOf(speed);
      const next = idx + direction;
      if (next >= 0 && next < SPEED_OPTIONS.length) {
        setPlaybackSpeed(SPEED_OPTIONS[next]);
      }
    },
    [speed, setPlaybackSpeed]
  );

  const toggleFullscreen = useCallback(() => {
    plyrRef.current?.fullscreen?.toggle();
  }, []);

  const togglePiP = useCallback(async () => {
    const video = videoRef.current;
    if (!video) return;
    try {
      if (document.pictureInPictureElement) {
        await document.exitPictureInPicture();
      } else {
        await video.requestPictureInPicture();
      }
    } catch {
      // PiP not supported
    }
  }, []);

  const handleSeekBarChange = useCallback(
    (value: number[]) => {
      seekTo(value[0]);
    },
    [seekTo]
  );

  const handleAddBookmark = useCallback(() => {
    if (!unitId) return;
    const note = prompt("Add a note for this bookmark (optional):");
    if (note === null) return; // cancelled
    addBookmarkMutation.mutate({
      timestamp: Math.floor(currentTime),
      note: note || "",
    });
  }, [unitId, currentTime, addBookmarkMutation]);

  const handleTranscriptSeek = useCallback(
    (time: number) => {
      seekTo(time);
    },
    [seekTo]
  );

  // ─── Progress for seek bar (anti-skip visual) ────────────────────────
  const progressPercent = duration > 0 ? (currentTime / duration) * 100 : 0;
  const maxReachedPercent = duration > 0 ? (maxReachedRef.current / duration) * 100 : 0;

  // ─── YouTube / Vimeo ──────────────────────────────────────────────────
  if (provider === "youtube") {
    return (
      <div className="space-y-2">
        <div className="aspect-video rounded-lg overflow-hidden bg-black">
          <iframe
            src={`https://www.youtube.com/embed/${sourceId}?enablejsapi=1&modestbranding=1&rel=0`}
            className="w-full h-full"
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
            allowFullScreen
            title={title || "Video"}
            data-testid="video-youtube"
          />
        </div>
        <p className="text-xs text-muted-foreground">
          Tip: YouTube provides its own speed, captions, and quality controls.
        </p>
      </div>
    );
  }

  if (provider === "vimeo") {
    return (
      <div className="space-y-2">
        <div className="aspect-video rounded-lg overflow-hidden bg-black">
          <iframe
            src={`https://player.vimeo.com/video/${sourceId}?byline=0&portrait=0`}
            className="w-full h-full"
            allow="autoplay; fullscreen; picture-in-picture"
            allowFullScreen
            title={title || "Video"}
            data-testid="video-vimeo"
          />
        </div>
        <p className="text-xs text-muted-foreground">
          Tip: Vimeo provides its own speed, captions, and quality controls.
        </p>
      </div>
    );
  }

  // ─── HTML5 video with full custom controls ────────────────────────────
  return (
    <div className="space-y-3" data-testid="enhanced-video-player">
      {/* Resumption banner */}
      {savedProgress?.currentTime && savedProgress.currentTime > 5 && !isPlaying && currentTime < 1 && (
        <div className="flex items-center justify-between bg-primary/10 border border-primary/20 rounded-lg px-4 py-2">
          <span className="text-sm">
            <RotateCcw className="h-4 w-4 inline mr-1" />
            Resume from {formatTime(savedProgress.currentTime)}
          </span>
          <Button
            size="sm"
            variant="secondary"
            onClick={() => {
              seekTo(savedProgress.currentTime);
              plyrRef.current?.play();
            }}
          >
            Resume
          </Button>
        </div>
      )}

      {/* Video container */}
      <div
        ref={containerRef}
        className="relative group rounded-lg overflow-hidden bg-black"
        onMouseMove={showControls}
        onMouseLeave={() => isPlaying && setControlsVisible(false)}
      >
        {/* The actual video element — Plyr takes over */}
        <video
          ref={videoRef}
          className="w-full aspect-video"
          crossOrigin="anonymous"
          playsInline
          data-testid="video-html5"
        >
          <source src={videoUrl} />
          {captions.map((track) => (
            <track
              key={track.srclang}
              kind="captions"
              src={track.src}
              srcLang={track.srclang}
              label={track.label}
              default={track.default}
            />
          ))}
        </video>

        {/* Click-to-play overlay */}
        <div
          className="absolute inset-0 cursor-pointer z-10"
          onClick={togglePlay}
          onDoubleClick={toggleFullscreen}
        />

        {/* Play/Pause large center icon */}
        {!isPlaying && isReady && (
          <div className="absolute inset-0 flex items-center justify-center z-20 pointer-events-none">
            <div className="w-16 h-16 rounded-full bg-black/60 flex items-center justify-center">
              <Play className="h-8 w-8 text-white ml-1" />
            </div>
          </div>
        )}

        {/* Custom controls overlay */}
        <div
          className={cn(
            "absolute bottom-0 left-0 right-0 z-30 transition-opacity duration-300",
            "bg-gradient-to-t from-black/80 via-black/40 to-transparent",
            controlsVisible || !isPlaying ? "opacity-100" : "opacity-0 pointer-events-none"
          )}
        >
          {/* Seek bar */}
          <div className="px-4 pt-8 pb-1 relative">
            {/* Anti-skip indicator */}
            {antiSkipLocked && duration > 0 && (
              <div
                className="absolute top-8 left-4 h-1 bg-primary/40 rounded pointer-events-none"
                style={{ width: `${maxReachedPercent}%` }}
              />
            )}
            {/* Bookmark markers on seek bar */}
            {bookmarks.map((bm: VideoBookmark) => (
              <div
                key={bm.bookmarkId}
                className="absolute top-[30px] w-2 h-2 bg-yellow-400 rounded-full transform -translate-x-1/2 z-10 cursor-pointer"
                style={{ left: `calc(${(bm.timestamp / Math.max(duration, 1)) * 100}% + 16px)` }}
                title={bm.note || `Bookmark at ${formatTime(bm.timestamp)}`}
                onClick={(e) => {
                  e.stopPropagation();
                  seekTo(bm.timestamp);
                }}
              />
            ))}
            <Slider
              value={[currentTime]}
              min={0}
              max={duration || 100}
              step={0.1}
              onValueChange={handleSeekBarChange}
              className="[&_[role=slider]]:h-3 [&_[role=slider]]:w-3 [&_[role=slider]]:bg-white [&_.relative]:h-1"
            />
          </div>

          {/* Controls row */}
          <div className="flex items-center gap-1 px-4 pb-3">
            {/* Play/Pause */}
            <ControlButton
              icon={isPlaying ? Pause : Play}
              label={isPlaying ? "Pause (K)" : "Play (K)"}
              onClick={togglePlay}
            />

            {/* Skip back 10s */}
            <ControlButton
              icon={SkipBack}
              label="Back 10s (J)"
              onClick={() => seekRelative(-10)}
            />

            {/* Skip forward 10s */}
            <ControlButton
              icon={SkipForward}
              label="Forward 10s (L)"
              onClick={() => seekRelative(10)}
            />

            {/* Time display */}
            <span className="text-white text-xs font-mono mx-2 select-none whitespace-nowrap">
              {formatTime(currentTime)} / {formatTime(duration)}
            </span>

            <div className="flex-1" />

            {/* Anti-skip toggle (if configured) */}
            {!allowSkip && (
              <ControlButton
                icon={antiSkipLocked ? Lock : Unlock}
                label={antiSkipLocked ? "Skip locked" : "Skip unlocked"}
                onClick={() => setAntiSkipLocked(prev => !prev)}
                className={antiSkipLocked ? "text-yellow-400" : "text-white/60"}
              />
            )}

            {/* Volume */}
            <div className="flex items-center gap-1 group/vol">
              <ControlButton
                icon={isMuted || volume === 0 ? VolumeX : Volume2}
                label={isMuted ? "Unmute (M)" : "Mute (M)"}
                onClick={toggleMute}
              />
              <div className="w-0 group-hover/vol:w-20 transition-all duration-200 overflow-hidden">
                <Slider
                  value={[isMuted ? 0 : volume]}
                  min={0}
                  max={1}
                  step={0.05}
                  onValueChange={(v) => {
                    adjustVolume(v[0] - volume);
                  }}
                  className="[&_[role=slider]]:h-3 [&_[role=slider]]:w-3 [&_[role=slider]]:bg-white [&_.relative]:h-1"
                />
              </div>
            </div>

            {/* Speed */}
            <div className="relative">
              <ControlButton
                icon={Settings}
                label={`Speed: ${speed}x`}
                onClick={() => setShowSpeedMenu((prev) => !prev)}
              >
                <span className="text-[10px] text-white font-bold ml-0.5">{speed}x</span>
              </ControlButton>
              {showSpeedMenu && (
                <div className="absolute bottom-full right-0 mb-2 bg-black/90 backdrop-blur rounded-lg border border-white/10 p-1 min-w-[100px] z-50">
                  {SPEED_OPTIONS.map((s) => (
                    <button
                      key={s}
                      onClick={() => setPlaybackSpeed(s)}
                      className={cn(
                        "block w-full text-left px-3 py-1.5 text-sm rounded hover:bg-white/10 transition-colors",
                        s === speed ? "text-primary font-semibold" : "text-white"
                      )}
                    >
                      {s}x
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Captions */}
            {captions.length > 0 && (
              <ControlButton
                icon={showCaptions ? Captions : CaptionsOff}
                label={showCaptions ? "Hide captions (C)" : "Show captions (C)"}
                onClick={() => {
                  setShowCaptions((prev) => !prev);
                  const player = plyrRef.current;
                  if (player) {
                    (player as any).captions.active = !showCaptions;
                  }
                }}
              />
            )}

            {/* Transcript toggle */}
            {captions.length > 0 && (
              <ControlButton
                icon={MessageSquare}
                label="Transcript"
                onClick={() => setShowTranscript((prev) => !prev)}
                className={showTranscript ? "text-primary" : "text-white"}
              />
            )}

            {/* Bookmark */}
            {unitId && (
              <ControlButton
                icon={BookmarkPlus}
                label="Add bookmark"
                onClick={handleAddBookmark}
              />
            )}

            {/* Bookmarks panel toggle */}
            {unitId && bookmarks.length > 0 && (
              <ControlButton
                icon={Bookmark}
                label={`Bookmarks (${bookmarks.length})`}
                onClick={() => setShowBookmarks((prev) => !prev)}
                className={showBookmarks ? "text-primary" : "text-white"}
              />
            )}

            {/* PiP */}
            <ControlButton
              icon={PictureInPicture2}
              label="Picture-in-Picture"
              onClick={togglePiP}
            />

            {/* Fullscreen */}
            <ControlButton
              icon={Maximize2}
              label="Fullscreen (F)"
              onClick={toggleFullscreen}
            />
          </div>
        </div>
      </div>

      {/* Keyboard shortcuts hint */}
      <div className="flex flex-wrap gap-x-4 gap-y-1 text-[11px] text-muted-foreground">
        <span><kbd className="px-1 py-0.5 bg-muted rounded text-[10px] font-mono">Space</kbd> Play/Pause</span>
        <span><kbd className="px-1 py-0.5 bg-muted rounded text-[10px] font-mono">J</kbd>/<kbd className="px-1 py-0.5 bg-muted rounded text-[10px] font-mono">L</kbd> ±10s</span>
        <span><kbd className="px-1 py-0.5 bg-muted rounded text-[10px] font-mono">←</kbd>/<kbd className="px-1 py-0.5 bg-muted rounded text-[10px] font-mono">→</kbd> ±5s</span>
        <span><kbd className="px-1 py-0.5 bg-muted rounded text-[10px] font-mono">↑</kbd>/<kbd className="px-1 py-0.5 bg-muted rounded text-[10px] font-mono">↓</kbd> Volume</span>
        <span><kbd className="px-1 py-0.5 bg-muted rounded text-[10px] font-mono">M</kbd> Mute</span>
        <span><kbd className="px-1 py-0.5 bg-muted rounded text-[10px] font-mono">F</kbd> Fullscreen</span>
        <span><kbd className="px-1 py-0.5 bg-muted rounded text-[10px] font-mono">C</kbd> Captions</span>
        <span><kbd className="px-1 py-0.5 bg-muted rounded text-[10px] font-mono">&lt;</kbd>/<kbd className="px-1 py-0.5 bg-muted rounded text-[10px] font-mono">&gt;</kbd> Speed</span>
        <span><kbd className="px-1 py-0.5 bg-muted rounded text-[10px] font-mono">0-9</kbd> Seek %</span>
      </div>

      {/* Transcript panel */}
      {showTranscript && captions.length > 0 && (
        <VideoTranscript
          captionSrc={captions[0].src}
          currentTime={currentTime}
          onSeek={handleTranscriptSeek}
        />
      )}

      {/* Bookmarks panel */}
      {showBookmarks && unitId && (
        <VideoBookmarks
          bookmarks={bookmarks}
          onSeek={seekTo}
          unitId={unitId}
          blockIndex={blockIndex}
        />
      )}
    </div>
  );
}

// ─── Reusable control button ──────────────────────────────────────────────
function ControlButton({
  icon: Icon,
  label,
  onClick,
  className,
  children,
}: {
  icon: React.ElementType;
  label: string;
  onClick: () => void;
  className?: string;
  children?: React.ReactNode;
}) {
  return (
    <TooltipProvider delayDuration={300}>
      <Tooltip>
        <TooltipTrigger asChild>
          <button
            onClick={(e) => {
              e.stopPropagation();
              onClick();
            }}
            className={cn(
              "p-1.5 rounded hover:bg-white/20 transition-colors flex items-center text-white",
              className
            )}
            aria-label={label}
          >
            <Icon className="h-4 w-4" />
            {children}
          </button>
        </TooltipTrigger>
        <TooltipContent side="top" className="text-xs">
          {label}
        </TooltipContent>
      </Tooltip>
    </TooltipProvider>
  );
}
