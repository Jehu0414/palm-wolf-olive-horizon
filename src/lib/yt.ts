export type YtPlayer = {
  playVideo: () => void;
  pauseVideo: () => void;
  seekTo: (seconds: number, allowSeekAhead: boolean) => void;
  loadVideoById: (options: { videoId: string; startSeconds?: number }) => void;
  getCurrentTime: () => number;
  getDuration: () => number;
  setPlaybackRate: (rate: number) => void;
  getPlayerState: () => number;
  setVolume: (volume: number) => void;
  getVideoData?: () => { title?: string; author?: string };
};

export const ytHooks = {
  onError: (_code: number) => undefined as void,
  onState: (_state: number) => undefined as void,
};

let wrap: HTMLDivElement | null = null;
let apiPromise: Promise<void> | null = null;
let playerPromise: Promise<YtPlayer> | null = null;

export function getYouTubeWrap() {
  if (!wrap) {
    wrap = document.createElement("div");
    wrap.className = "yt-wrap yt-park";
    document.body.appendChild(wrap);
  }
  return wrap;
}

function loadApi() {
  if (window.YT?.Player) return Promise.resolve();
  if (apiPromise) return apiPromise;
  apiPromise = new Promise((resolve, reject) => {
    let settled = false;
    const finish = (error?: Error) => {
      if (settled) return;
      settled = true;
      if (error) {
        apiPromise = null;
        reject(error);
      } else resolve();
    };
    const previous = window.onYouTubeIframeAPIReady;
    window.onYouTubeIframeAPIReady = () => {
      previous?.();
      if (window.YT?.Player) finish();
      else finish(new Error("YouTube player failed to start."));
    };
    if (!document.querySelector("script[src*='youtube.com/iframe_api']")) {
      const script = document.createElement("script");
      script.src = "https://www.youtube.com/iframe_api";
      script.async = true;
      script.onerror = () => finish(new Error("Couldn't reach YouTube. Check your connection and try again."));
      document.head.appendChild(script);
    }
    window.setTimeout(() => {
      if (window.YT?.Player) finish();
      else finish(new Error("Couldn't reach YouTube. Check your connection and try again."));
    }, 10000);
  });
  return apiPromise;
}

declare global {
  interface Window {
    YT?: {
      Player: new (element: HTMLElement, options: unknown) => YtPlayer;
    };
    onYouTubeIframeAPIReady?: () => void;
  }
}

export function ensureYouTubePlayer() {
  if (playerPromise) return playerPromise;
  playerPromise = loadApi().then(
    () =>
      new Promise<YtPlayer>((resolve, reject) => {
        const host = getYouTubeWrap();
        const inner = document.createElement("div");
        host.appendChild(inner);
        const timeout = window.setTimeout(() => {
          playerPromise = null;
          reject(new Error("YouTube took too long to respond."));
        }, 12000);
        const Player = window.YT?.Player;
        if (!Player) {
          window.clearTimeout(timeout);
          playerPromise = null;
          reject(new Error("YouTube player failed to start."));
          return;
        }
        new Player(inner, {
          width: "100%",
          height: "100%",
          host: "https://www.youtube-nocookie.com",
          playerVars: {
            autoplay: 0,
            controls: 0,
            disablekb: 1,
            fs: 0,
            modestbranding: 1,
            rel: 0,
            playsinline: 1,
            origin: window.location.origin,
          },
          events: {
            onReady: (event: { target: YtPlayer }) => {
              window.clearTimeout(timeout);
              resolve(event.target);
            },
            onError: (event: { data: number }) => ytHooks.onError(event.data),
            onStateChange: (event: { data: number }) => ytHooks.onState(event.data),
          },
        });
      }),
  );
  playerPromise.catch(() => {
    playerPromise = null;
  });
  return playerPromise;
}
