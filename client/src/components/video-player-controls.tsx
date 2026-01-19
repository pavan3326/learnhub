import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { 
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Gauge, Maximize, Play, Pause, SkipBack, SkipForward } from "lucide-react";

interface VideoPlayerControlsProps {
  isPlaying?: boolean;
  currentSpeed?: number;
  onPlayPause?: () => void;
  onSpeedChange?: (speed: number) => void;
  onSeekBack?: () => void;
  onSeekForward?: () => void;
  onFullscreen?: () => void;
}

const speedOptions = [0.5, 0.75, 1, 1.25, 1.5, 1.75, 2];

export function VideoPlayerControls({
  isPlaying = false,
  currentSpeed = 1,
  onPlayPause,
  onSpeedChange,
  onSeekBack,
  onSeekForward,
  onFullscreen,
}: VideoPlayerControlsProps) {
  const [speed, setSpeed] = useState(currentSpeed);

  useEffect(() => {
    setSpeed(currentSpeed);
  }, [currentSpeed]);

  const handleSpeedChange = (newSpeed: number) => {
    setSpeed(newSpeed);
    onSpeedChange?.(newSpeed);
  };

  return (
    <div 
      className="flex items-center gap-2 p-2 bg-background/95 backdrop-blur rounded-lg border"
      data-testid="video-player-controls"
    >
      <Button
        size="icon"
        variant="ghost"
        onClick={onSeekBack}
        data-testid="button-seek-back"
      >
        <SkipBack className="h-4 w-4" />
      </Button>

      <Button
        size="icon"
        variant="default"
        onClick={onPlayPause}
        data-testid="button-play-pause"
      >
        {isPlaying ? (
          <Pause className="h-4 w-4" />
        ) : (
          <Play className="h-4 w-4" />
        )}
      </Button>

      <Button
        size="icon"
        variant="ghost"
        onClick={onSeekForward}
        data-testid="button-seek-forward"
      >
        <SkipForward className="h-4 w-4" />
      </Button>

      <div className="w-px h-6 bg-border mx-1" />

      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button
            variant="ghost"
            size="sm"
            className="gap-1.5"
            data-testid="button-playback-speed"
          >
            <Gauge className="h-4 w-4" />
            <span className="text-xs font-medium">{speed}x</span>
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="center">
          {speedOptions.map((option) => (
            <DropdownMenuItem
              key={option}
              onClick={() => handleSpeedChange(option)}
              data-testid={`speed-option-${option}`}
            >
              <span className={speed === option ? "font-medium" : ""}>
                {option}x
              </span>
              {option === 1 && (
                <span className="ml-2 text-xs text-muted-foreground">Normal</span>
              )}
            </DropdownMenuItem>
          ))}
        </DropdownMenuContent>
      </DropdownMenu>

      <div className="flex-1" />

      <Button
        size="icon"
        variant="ghost"
        onClick={onFullscreen}
        data-testid="button-fullscreen"
      >
        <Maximize className="h-4 w-4" />
      </Button>
    </div>
  );
}

export function PlaybackSpeedControl({
  currentSpeed = 1,
  onSpeedChange,
}: {
  currentSpeed?: number;
  onSpeedChange?: (speed: number) => void;
}) {
  const [speed, setSpeed] = useState(currentSpeed);

  useEffect(() => {
    setSpeed(currentSpeed);
  }, [currentSpeed]);

  const handleSpeedChange = (newSpeed: number) => {
    setSpeed(newSpeed);
    onSpeedChange?.(newSpeed);
  };

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          variant="outline"
          size="sm"
          className="gap-1.5"
          data-testid="button-playback-speed-inline"
        >
          <Gauge className="h-4 w-4" />
          <span>{speed}x</span>
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        {speedOptions.map((option) => (
          <DropdownMenuItem
            key={option}
            onClick={() => handleSpeedChange(option)}
            data-testid={`speed-option-inline-${option}`}
          >
            {option}x
            {option === 1 && (
              <span className="ml-2 text-xs text-muted-foreground">Normal</span>
            )}
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
