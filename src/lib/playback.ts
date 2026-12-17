import { getEngine, type EngineMix } from "@/lib/engine";
import { defaultVols, visibleTracks, type Track } from "@/lib/model";
import { useHalve, type HalveStore } from "@/lib/store";

function engineMix(track: Track, state: HalveStore): EngineMix {
  const stored = state.mixes[track.id];
  return {
    vols: stored?.vols ?? defaultVols(track.source),
    muted: stored?.muted ?? [],
    solos: state.solos,
  };
}

async function startEngine(track: Track) {
  const state = useHalve.getState();
  const practice = state.practice[track.id] ?? { speed: 1, semitones: 0 };
  const engine = getEngine();
  engine.setSpeed(practice.speed);
  engine.setSemitones(track.source === "youtube" ? 0 : practice.semitones);
  engine.setMix(engineMix(track, useHalve.getState()));
  await engine.load(track);
}

export function bindEngine() {
  const engine = getEngine();
  engine.setProviders({
    getTransport: (position) => {
      const state = useHalve.getState();
      const track = state.tracks.find((item) => item.id === state.activeTrackId);
      const sections = [...(track?.sections ?? [])].sort((a, b) => a.time - b.time);
      let section: { start: number; end: number } | null = null;
      if (state.repeat === "section" && sections.length) {
        let index = 0;
        for (let i = 0; i < sections.length; i++) if ((sections[i]?.time ?? 0) <= position + 0.02) index = i;
        const current = sections[index];
        if (current) {
          const end = sections[index + 1]?.time ?? track?.duration ?? current.time + 1;
          section = { start: current.time, end: Math.max(end, current.time + 0.25) };
        }
      }
      return {
        repeat: state.repeat === "section" && !section ? "one" : state.repeat,
        section,
        metro: state.settings.metronome,
        bpm: track?.bpm || 96,
      };
    },
    onEnded: () => playNextFromEnd(),
    onDuration: (id, duration) => useHalve.getState().setDuration(id, duration),
    onPlayed: (seconds) => useHalve.getState().addPlayed(seconds),
    onMeta: (id, meta) => useHalve.getState().adoptMeta(id, meta),
  });
  const push = () => {
    const state = useHalve.getState();
    const track = state.tracks.find((item) => item.id === state.activeTrackId);
    if (track) engine.setMix(engineMix(track, state));
  };
  push();
  return useHalve.subscribe(push);
}

export async function playTrackById(id: string, queue?: string[]) {
  getEngine().arm();
  const state = useHalve.getState();
  const track = state.tracks.find((item) => item.id === id);
  if (!track) return;
  useHalve.setState({
    activeTrackId: id,
    playerOpen: true,
    queue: queue ?? visibleTracks(state).map((item) => item.id),
    solos: [],
  });
  await startEngine(track);
}

export async function playQueueIndex(id: string) {
  getEngine().arm();
  const track = useHalve.getState().tracks.find((item) => item.id === id);
  if (!track) return;
  useHalve.setState({ activeTrackId: id, solos: [] });
  await startEngine(track);
}

export function togglePlayback() {
  const engine = getEngine();
  engine.arm();
  const state = useHalve.getState();
  const snap = engine.getSnap();
  if (!state.activeTrackId) return;
  if (snap.trackId !== state.activeTrackId || snap.status === "idle" || snap.status === "error") {
    void playQueueIndex(state.activeTrackId);
    return;
  }
  engine.toggle();
}

export function playNext() {
  const state = useHalve.getState();
  const queue = state.queue.length ? state.queue : state.tracks.map((track) => track.id);
  const index = queue.indexOf(state.activeTrackId ?? "");
  const next = queue[index + 1] ?? queue[0];
  if (next) void playQueueIndex(next);
}

export function playNextFromEnd() {
  const state = useHalve.getState();
  if (state.repeat === "one" || state.repeat === "section") return;
  const queue = state.queue.length ? state.queue : state.tracks.map((track) => track.id);
  const index = queue.indexOf(state.activeTrackId ?? "");
  const next = queue[index + 1];
  if (next) void playQueueIndex(next);
}

export function playPrev() {
  const engine = getEngine();
  if (engine.position() > 2) {
    engine.seek(0);
    return;
  }
  const state = useHalve.getState();
  const queue = state.queue.length ? state.queue : state.tracks.map((track) => track.id);
  const index = queue.indexOf(state.activeTrackId ?? "");
  const prev = queue[index - 1];
  if (prev) void playQueueIndex(prev);
  else engine.seek(0);
}

export function setActiveSpeed(speed: number) {
  const id = useHalve.getState().activeTrackId;
  if (!id) return;
  useHalve.getState().setPractice(id, { speed });
  getEngine().setSpeed(speed);
}

export function setActivePitch(semitones: number) {
  const state = useHalve.getState();
  if (!state.activeTrackId) return;
  state.setPractice(state.activeTrackId, { semitones });
  const track = state.tracks.find((item) => item.id === state.activeTrackId);
  getEngine().setSemitones(track?.source === "youtube" ? 0 : semitones);
}
