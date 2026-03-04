// Override Plyr's bundled types which have conflicting export = / export default
// This allows `import Plyr from "plyr"` to work with moduleResolution: "bundler"
declare module "plyr" {
  class Plyr {
    static setup(
      targets: NodeList | HTMLElement | HTMLElement[] | string,
      options?: Plyr.Options,
    ): Plyr[];

    static supported(
      mediaType?: Plyr.MediaType,
      provider?: Plyr.Provider,
      playsInline?: boolean,
    ): Plyr.Support;

    constructor(
      targets: NodeList | HTMLElement | HTMLElement[] | string,
      options?: Plyr.Options,
    );

    readonly isHTML5: boolean;
    readonly isEmbed: boolean;
    readonly playing: boolean;
    readonly paused: boolean;
    readonly stopped: boolean;
    readonly ended: boolean;
    readonly buffered: number;
    readonly seeking: boolean;
    readonly duration: number;
    readonly hasAudio: boolean;
    readonly provider: Plyr.Provider;
    readonly embed?: any;
    readonly fullscreen: Plyr.FullscreenControl;

    currentTime: number;
    volume: number;
    muted: boolean;
    speed: number;
    quality: number;
    loop: boolean;
    source: Plyr.SourceInfo;
    poster: string;
    autoplay: boolean;
    currentTrack: number;
    language: string;
    pip: boolean;
    ratio?: string;
    elements: Plyr.Elements;

    play(): Promise<void> | void;
    pause(): void;
    togglePlay(toggle?: boolean): boolean;
    stop(): void;
    restart(): void;
    rewind(seekTime?: number): void;
    forward(seekTime?: number): void;
    increaseVolume(step?: number): void;
    decreaseVolume(step?: number): void;
    toggleCaptions(toggle?: boolean): void;
    airplay(): void;
    setPreviewThumbnails(source: Plyr.PreviewThumbnailsOptions): void;
    toggleControls(toggle: boolean): void;

    on(event: string, callback: (...args: any[]) => void): void;
    once(event: string, callback: (...args: any[]) => void): void;
    off(event: string, callback: (...args: any[]) => void): void;
    supports(type: string): boolean;
    destroy(callback?: (...args: any[]) => void, soft?: boolean): void;
  }

  namespace Plyr {
    type MediaType = "audio" | "video";
    type Provider = "html5" | "youtube" | "vimeo";

    interface Options {
      enabled?: boolean;
      debug?: boolean;
      controls?: string[] | HTMLElement;
      settings?: string[];
      i18n?: Record<string, string>;
      loadSprite?: boolean;
      iconUrl?: string;
      iconPrefix?: string;
      blankVideo?: string;
      autoplay?: boolean;
      autopause?: boolean;
      seekTime?: number;
      volume?: number;
      muted?: boolean;
      clickToPlay?: boolean;
      disableContextMenu?: boolean;
      hideControls?: boolean;
      resetOnEnd?: boolean;
      keyboard?: { focused?: boolean; global?: boolean };
      tooltips?: { controls?: boolean; seek?: boolean };
      duration?: number;
      displayDuration?: boolean;
      invertTime?: boolean;
      toggleInvert?: boolean;
      listeners?: Record<string, (...args: any[]) => void>;
      captions?: { active?: boolean; language?: string; update?: boolean };
      fullscreen?: {
        enabled?: boolean;
        fallback?: boolean;
        iosNative?: boolean;
        container?: string | null;
      };
      ratio?: string;
      storage?: { enabled?: boolean; key?: string };
      speed?: { selected?: number; options?: number[] };
      quality?: {
        default?: number;
        options?: number[];
        forced?: boolean;
        onChange?: (quality: number) => void;
      };
      loop?: { active?: boolean };
      ads?: { enabled?: boolean; publisherId?: string; tagUrl?: string };
      urls?: Record<string, string>;
      previewThumbnails?: PreviewThumbnailsOptions;
      mediaMetadata?: Record<string, any>;
      markers?: { enabled?: boolean; points?: MarkerPoint[] };
      [key: string]: any;
    }

    interface MarkerPoint {
      time: number;
      label?: string;
    }

    interface PreviewThumbnailsOptions {
      enabled?: boolean;
      src?: string | string[];
    }

    interface SourceInfo {
      type: MediaType;
      title?: string;
      sources: Source[];
      poster?: string;
      tracks?: Track[];
      previewThumbnails?: PreviewThumbnailsOptions;
    }

    interface Source {
      src: string;
      type?: string;
      provider?: Provider;
      size?: number;
    }

    interface Track {
      kind: string;
      label: string;
      srcLang?: string;
      src: string;
      default?: boolean;
    }

    interface FullscreenControl {
      readonly active: boolean;
      readonly enabled: boolean;
      enter(): void;
      exit(): void;
      toggle(): void;
    }

    interface Elements {
      container?: HTMLElement | null;
      captions?: HTMLElement | null;
      buttons?: Record<string, HTMLButtonElement | HTMLButtonElement[]>;
      display?: Record<string, HTMLElement>;
      progress?: HTMLProgressElement | null;
      inputs?: Record<string, HTMLInputElement>;
      [key: string]: any;
    }

    interface Support {
      api: boolean;
      ui: boolean;
    }
  }

  export default Plyr;
}

declare module "plyr/dist/plyr.css" {
  const content: string;
  export default content;
}
