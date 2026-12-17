import { idbGet } from "@/lib/idb";
import type { StemId, Track } from "@/lib/model";
import { STEMS } from "@/lib/model";
import { loadStudio } from "@/lib/studio";
import { splitBlob, type Stems } from "@/lib/split";
import { ensureYouTubePlayer, ytHooks, type YtPlayer } from "@/lib/yt";

export type EngineMode = "none" | "stems" | "youtube";
export type EngineStatus = "idle" | "loading" | "playing" | "paused" | "error";

export type Snap = {
  status: EngineStatus;
  position: number;
  duration: number;
  trackId: string | null;
  mode: EngineMode;
  error?: string;
};

export type EngineMix = {
  vols: Record<StemId, number>;
  muted: StemId[];
  solos: StemId[];
};

export type Transport = {
  repeat: "off" | "one" | "section";
  section: { start: number; end: number } | null;
  metro: boolean;
  bpm: number;
};

type Providers = {
  getTransport: (position: number) => Transport;
  onEnded: () => void;
  onDuration: (id: string, duration: number) => void;
  onPlayed: (seconds: number) => void;
  onMeta: (id: string, meta: { title: string; artist: string }) => void;
};

export const EMPTY_SNAP: Snap = {
  status: "idle",
  position: 0,
  duration: 0,
  trackId: null,
  mode: "none",
};

const YT_ERRORS: Record<number, string> = {
  2: "That YouTube link isn't valid.",
  5: "This browser couldn't play the video.",
  100: "That video isn't available anymore.",
  101: "The owner turned off playback on other sites. Try another video.",
  150: "The owner turned off playback on other sites. Try another video.",
};

function clamp(value: number, min: number, max: number) {
  return Math.min(max, Math.max(min, value));
}

class Engine {
  private ctx: AudioContext | null = null;
  private stemGains: Record<StemId, GainNode> | null = null;
  private playGain: GainNode | null = null;
  private sources: AudioBufferSourceNode[] = [];
  private buffers: Stems | null = null;
  private yt: YtPlayer | null = null;
  private mode: EngineMode = "none";
  private playing = false;
  private anchorPos = 0;
  private anchorCtx = 0;
  private speed = 1;
  private semitones = 0;
  private duration = 0;
  private token = 0;
  private endedLatch = false;
  private tookYtTitle = false;
  private lastBeat = -1;
  private playedAcc = 0;
  private timer = 0;
  private snap: Snap = { ...EMPTY_SNAP };
  private listeners = new Set<(snap: Snap) => void>();
  private providers: Providers | null = null;
  private mix: EngineMix = {
    vols: { vocals: 1, drums: 1, bass: 1, other: 1 },
    muted: [],
    solos: [],
  };

  constructor() {
    ytHooks.onError = (code) => this.onYtError(code);
    ytHooks.onState = (state) => this.onYtState(state);
    this.timer = window.setInterval(() => this.tick(), 100);
  }

  setProviders(providers: Providers) {
    this.providers = providers;
  }

  subscribe(listener: (snap: Snap) => void) {
    this.listeners.add(listener);
    listener(this.snap);
    return () => this.listeners.delete(listener);
  }

  getSnap() {
    return this.snap;
  }

  position() {
    if (this.mode === "youtube") return this.snap.position;
    return this.computePosition();
  }

  arm() {
    this.ensureCtx();
    if (this.ctx?.state === "suspended") void this.ctx.resume();
  }

  setMix(mix: EngineMix) {
    this.mix = mix;
    if (this.stemGains && this.ctx) this.applyGains();
  }

  setSpeed(speed: number) {
    this.speed = clamp(speed, 0.5, 1.5);
    if (this.mode === "youtube") {
      try {
        this.yt?.setPlaybackRate(this.speed);
      } catch {
        /* YouTube rejects unsupported rates quietly. */
      }
      return;
    }
    if (this.playing && this.ctx) {
      this.anchorPos = this.computePosition();
      this.anchorCtx = this.ctx.currentTime;
      this.applyRate();
    }
  }

  setSemitones(semitones: number) {
    this.semitones = clamp(Math.round(semitones), -6, 6);
    if (this.mode !== "stems" || !this.playing || !this.ctx) return;
    this.anchorPos = this.computePosition();
    this.anchorCtx = this.ctx.currentTime;
    this.applyRate();
  }

  async load(track: Track) {
    const token = ++this.token;
    this.endedLatch = false;
    this.tookYtTitle = false;
    this.lastBeat = -1;
    this.mode = "none";
    this.playing = false;
    this.stopSources();
    this.safePauseYt();
    this.playing = false;
    this.anchorPos = 0;
    this.buffers = null;
    this.duration = track.duration || 0;
    this.snap = {
      status: "loading",
      position: 0,
      duration: this.duration,
      trackId: track.id,
      mode: track.source === "youtube" ? "youtube" : "stems",
    };
    this.emit();
    try {
      this.ensureCtx();
      if (this.ctx?.state === "suspended") await this.ctx.resume();
      if (token !== this.token) return;
      if (track.source === "youtube") {
        if (!track.youtubeId) throw new Error("That YouTube link is missing a video id.");
        this.mode = "youtube";
        const player = await ensureYouTubePlayer();
        if (token !== this.token) return;
        this.yt = player;
        player.setVolume(100);
        player.loadVideoById({ videoId: track.youtubeId, startSeconds: 0 });
        try {
          player.setPlaybackRate(this.speed);
        } catch {
          /* ignore */
        }
        this.playing = false;
        this.snap = { ...this.snap, status: "loading", mode: "youtube" };
        this.emit();
        window.setTimeout(() => {
          if (token !== this.token || this.snap.status !== "loading") return;
          this.snap = { ...this.snap, status: "paused" };
          this.emit();
        }, 2200);
        return;
      }
      this.mode = "stems";
      const stems =
        track.source === "studio"
          ? await loadStudio(track.studioId ?? "")
          : await splitBlob(await this.readBlob(track.id));
      if (token !== this.token) return;
      this.buffers = stems;
      this.duration = stems.vocals.duration;
      this.providers?.onDuration(track.id, this.duration);
      this.snap = { ...this.snap, duration: this.duration, mode: "stems" };
      this.startStems(0);
      this.snap = { ...this.snap, status: "playing" };
      this.emit();
    } catch (error) {
      if (token !== this.token) return;
      this.playing = false;
      this.mode = "none";
      this.snap = {
        ...this.snap,
        status: "error",
        error: error instanceof Error ? error.message : "Couldn't play that song.",
      };
      this.emit();
    }
  }

  play() {
    this.arm();
    this.endedLatch = false;
    if (this.mode === "youtube") {
      try {
        this.yt?.playVideo();
      } catch {
        this.fail("YouTube couldn't start. Tap play again.");
      }
      this.playing = true;
      this.snap = { ...this.snap, status: "playing" };
      this.emit();
      return;
    }
    if (!this.buffers) return;
    if (this.playing) return;
    if (this.anchorPos >= this.duration - 0.05) this.anchorPos = 0;
    this.startStems(this.anchorPos);
    this.snap = { ...this.snap, status: "playing" };
    this.emit();
  }

  pause() {
    if (this.mode === "youtube") {
      this.safePauseYt();
      this.playing = false;
      if (this.snap.status !== "error") this.snap = { ...this.snap, status: "paused" };
      this.emit();
      return;
    }
    if (!this.playing) return;
    this.anchorPos = this.computePosition();
    this.playing = false;
    this.stopSources();
    this.snap = { ...this.snap, status: "paused", position: this.anchorPos };
    this.emit();
  }

  toggle() {
    if (this.playing || this.snap.status === "playing") this.pause();
    else this.play();
  }

  seek(seconds: number) {
    const limit = this.duration > 0 ? this.duration - 0.05 : 0;
    const next = clamp(seconds, 0, Math.max(0, limit));
    this.endedLatch = false;
    this.lastBeat = -1;
    if (this.mode === "youtube") {
      try {
        this.yt?.seekTo(next, true);
      } catch {
        /* ignore seek before the player is ready */
      }
      this.snap = { ...this.snap, position: next };
      this.emit();
      return;
    }
    this.anchorPos = next;
    if (this.playing && this.buffers) this.startStems(next);
    else this.snap = { ...this.snap, position: next };
    this.emit();
  }

  stop() {
    this.token += 1;
    this.playing = false;
    this.stopSources();
    this.safePauseYt();
    this.mode = "none";
    this.buffers = null;
    this.duration = 0;
    this.anchorPos = 0;
    this.snap = { ...EMPTY_SNAP };
    this.emit();
  }

  async exportWav() {
    if (this.mode !== "stems" || !this.buffers) {
      throw new Error("Play a studio song, upload, or recording, then export the mix.");
    }
    const sampleRate = this.buffers.vocals.sampleRate;
    const outDuration = this.buffers.vocals.duration / this.speed;
    if (outDuration > 360) throw new Error("This song is too long to export in the browser.");
    const offline = new OfflineAudioContext(2, Math.max(1, Math.ceil(outDuration * sampleRate)), sampleRate);
    const sum = offline.createGain();
    sum.connect(offline.destination);
    const detune = this.pitchCents();
    for (const id of STEMS) {
      const source = offline.createBufferSource();
      source.buffer = this.buffers[id];
      source.playbackRate.value = this.speed;
      source.detune.value = detune;
      const gain = offline.createGain();
      gain.gain.value = this.effective(id);
      source.connect(gain);
      gain.connect(sum);
      source.start(0);
    }
    const rendered = await offline.startRendering();
    return encodeWav(rendered);
  }

  private async readBlob(id: string) {
    const blob = await idbGet(id);
    if (!blob) throw new Error("That audio is no longer saved on this device.");
    return blob;
  }

  private fail(message: string) {
    this.playing = false;
    this.snap = { ...this.snap, status: "error", error: message };
    this.emit();
  }

  private ensureCtx() {
    if (this.ctx) return;
    const Ctx =
      window.AudioContext ||
      (window as Window & { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!Ctx) throw new Error("This browser doesn't support audio.");
    this.ctx = new Ctx();
    const sum = this.ctx.createGain();
    this.playGain = this.ctx.createGain();
    const compressor = this.ctx.createDynamicsCompressor();
    compressor.threshold.value = -10;
    compressor.knee.value = 18;
    compressor.ratio.value = 3;
    compressor.attack.value = 0.004;
    compressor.release.value = 0.18;
    sum.connect(this.playGain);
    this.playGain.connect(compressor);
    compressor.connect(this.ctx.destination);
    this.stemGains = {
      vocals: this.ctx.createGain(),
      drums: this.ctx.createGain(),
      bass: this.ctx.createGain(),
      other: this.ctx.createGain(),
    };
    for (const gain of Object.values(this.stemGains)) gain.connect(sum);
  }

  private pitchCents() {
    const speed = this.speed <= 0 ? 1 : this.speed;
    return this.semitones * 100 - 1200 * Math.log2(speed);
  }

  private applyRate() {
    const detune = this.pitchCents();
    for (const source of this.sources) {
      source.playbackRate.value = this.speed;
      source.detune.value = detune;
    }
  }

  private effective(id: StemId) {
    if (this.mix.muted.includes(id)) return 0;
    if (this.mix.solos.length && !this.mix.solos.includes(id)) return 0;
    return clamp(this.mix.vols[id] ?? 1, 0, 1);
  }

  private applyGains() {
    if (!this.ctx || !this.stemGains) return;
    const now = this.ctx.currentTime;
    for (const id of STEMS) {
      const node = this.stemGains[id];
      const target = this.effective(id);
      node.gain.cancelScheduledValues(now);
      node.gain.setValueAtTime(node.gain.value, now);
      node.gain.linearRampToValueAtTime(target, now + 0.03);
    }
  }

  private startStems(offset: number) {
    if (!this.ctx || !this.buffers || !this.stemGains || !this.playGain) return;
    this.stopSources();
    const now = this.ctx.currentTime;
    this.applyGains();
    this.playGain.gain.cancelScheduledValues(now);
    this.playGain.gain.setValueAtTime(0, now);
    this.playGain.gain.linearRampToValueAtTime(1, now + 0.02);
    const detune = this.pitchCents();
    for (const id of STEMS) {
      const source = this.ctx.createBufferSource();
      source.buffer = this.buffers[id];
      source.playbackRate.value = this.speed;
      source.detune.value = detune;
      source.connect(this.stemGains[id]);
      const startAt = clamp(offset, 0, Math.max(0, this.buffers[id].duration - 0.01));
      source.start(now, startAt);
      this.sources.push(source);
    }
    this.anchorPos = offset;
    this.anchorCtx = now;
    this.playing = true;
    this.snap = { ...this.snap, position: offset, status: "playing" };
  }

  private stopSources() {
    const now = this.ctx?.currentTime ?? 0;
    if (this.playGain && this.ctx) {
      this.playGain.gain.cancelScheduledValues(now);
      this.playGain.gain.setValueAtTime(this.playGain.gain.value, now);
      this.playGain.gain.linearRampToValueAtTime(0, now + 0.02);
    }
    for (const source of this.sources) {
      try {
        source.stop(now + 0.03);
      } catch {
        /* already stopped */
      }
      try {
        source.disconnect();
      } catch {
        /* already disconnected */
      }
    }
    this.sources = [];
  }

  private computePosition() {
    if (!this.playing || !this.ctx) return this.anchorPos;
    return this.anchorPos + (this.ctx.currentTime - this.anchorCtx) * this.speed;
  }

  private safePauseYt() {
    try {
      this.yt?.pauseVideo();
    } catch {
      /* player not ready */
    }
  }

  private onYtError(code: number) {
    if (this.mode !== "youtube") return;
    this.playing = false;
    this.snap = {
      ...this.snap,
      status: "error",
      error: YT_ERRORS[code] ?? "YouTube couldn't play that video.",
    };
    this.emit();
  }

  private onYtState(state: number) {
    if (this.mode !== "youtube") return;
    if (state === 1) {
      this.playing = true;
      this.endedLatch = false;
      this.snap = { ...this.snap, status: "playing", error: undefined };
      this.emit();
    } else if (state === 2) {
      this.playing = false;
      if (this.snap.status !== "error") this.snap = { ...this.snap, status: "paused" };
      this.emit();
    } else if (state === 0) {
      this.handleNaturalEnd();
    }
  }

  private handleNaturalEnd() {
    if (this.endedLatch) return;
    const transport = this.providers?.getTransport(this.duration) ?? {
      repeat: "off" as const,
      section: null,
      metro: false,
      bpm: 96,
    };
    if (transport.repeat === "one" || (transport.repeat === "section" && !transport.section)) {
      this.endedLatch = false;
      if (this.mode === "youtube") {
        try {
          this.yt?.seekTo(0, true);
          this.yt?.playVideo();
        } catch {
          /* ignore */
        }
        return;
      }
      this.seek(0);
      return;
    }
    this.endedLatch = true;
    this.playing = false;
    if (this.mode === "stems") this.stopSources();
    this.anchorPos = 0;
    this.snap = { ...this.snap, status: "paused", position: 0 };
    this.emit();
    this.providers?.onEnded();
  }

  private click(accent: boolean) {
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = "square";
    osc.frequency.value = accent ? 1760 : 1180;
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(accent ? 0.12 : 0.07, now + 0.004);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.045);
    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + 0.05);
  }

  private metronome(position: number, transport: Transport) {
    if (!transport.metro || !this.playing) {
      this.lastBeat = -1;
      return;
    }
    this.ensureCtx();
    const beat = Math.floor(position / (60 / Math.max(40, transport.bpm)) + 0.0001);
    if (beat !== this.lastBeat && position > 0.02) {
      this.lastBeat = beat;
      this.click(beat % 4 === 0);
    }
  }

  private tick() {
    if (this.playing) {
      this.playedAcc += 0.1;
      if (this.playedAcc >= 5) {
        const chunk = this.playedAcc;
        this.playedAcc = 0;
        this.providers?.onPlayed(chunk);
      }
    }
    if (this.mode === "youtube" && this.yt) {
      let position = this.snap.position;
      let duration = this.duration;
      try {
        position = this.yt.getCurrentTime() || 0;
        duration = this.yt.getDuration() || this.duration;
      } catch {
        return;
      }
      if (duration > 0 && Math.abs(duration - this.duration) > 0.35 && this.snap.trackId) {
        this.duration = duration;
        this.providers?.onDuration(this.snap.trackId, duration);
      }
      if (!this.tookYtTitle && this.snap.trackId && this.yt.getVideoData) {
        const data = this.yt.getVideoData();
        if (data?.title) {
          this.tookYtTitle = true;
          this.providers?.onMeta(this.snap.trackId, {
            title: data.title,
            artist: data.author || "YouTube",
          });
        }
      }
      const transport = this.providers?.getTransport(position);
      if (this.playing && transport?.repeat === "section" && transport.section && position >= transport.section.end - 0.08) {
        try {
          this.yt.seekTo(transport.section.start, true);
        } catch {
          /* ignore */
        }
      }
      this.snap = { ...this.snap, position, duration: duration || this.snap.duration };
      if (transport) this.metronome(position, transport);
      this.emit();
      return;
    }
    if (this.mode !== "stems") return;
    const position = this.computePosition();
    const transport = this.providers?.getTransport(position);
    if (this.playing && transport?.repeat === "section" && transport.section && position >= transport.section.end - 0.03) {
      this.seek(transport.section.start);
      return;
    }
    if (this.playing && this.duration > 0 && position >= this.duration - 0.04) {
      this.handleNaturalEnd();
      return;
    }
    if (transport) this.metronome(position, transport);
    if (Math.abs(position - this.snap.position) > 0.02 || this.playing) {
      this.snap = { ...this.snap, position };
      this.emit();
    }
  }

  private emit() {
    const snap = { ...this.snap };
    this.snap = snap;
    for (const listener of this.listeners) listener(snap);
  }
}

let engine: Engine | null = null;

export function getEngine() {
  if (!engine) engine = new Engine();
  return engine;
}

function encodeWav(buffer: AudioBuffer) {
  const channels = buffer.numberOfChannels;
  const sampleRate = buffer.sampleRate;
  const samples = buffer.length;
  const dataSize = samples * channels * 2;
  const bytes = new ArrayBuffer(44 + dataSize);
  const view = new DataView(bytes);
  const write = (offset: number, text: string) => {
    for (let i = 0; i < text.length; i++) view.setUint8(offset + i, text.charCodeAt(i));
  };
  write(0, "RIFF");
  view.setUint32(4, 36 + dataSize, true);
  write(8, "WAVE");
  write(12, "fmt ");
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true);
  view.setUint16(22, channels, true);
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * channels * 2, true);
  view.setUint16(32, channels * 2, true);
  view.setUint16(34, 16, true);
  write(36, "data");
  view.setUint32(40, dataSize, true);
  const data = Array.from({ length: channels }, (_, index) => buffer.getChannelData(index));
  let offset = 44;
  for (let i = 0; i < samples; i++) {
    for (let channel = 0; channel < channels; channel++) {
      const sample = Math.max(-1, Math.min(1, data[channel]?.[i] ?? 0));
      view.setInt16(offset, sample < 0 ? sample * 0x8000 : sample * 0x7fff, true);
      offset += 2;
    }
  }
  return new Blob([bytes], { type: "audio/wav" });
}
