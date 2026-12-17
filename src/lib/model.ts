export type StemId = "vocals" | "drums" | "bass" | "other";
export type TrackSource = "studio" | "youtube" | "upload" | "recording";
export type SourceFilter = "all" | TrackSource;
export type SortKey = "added" | "title" | "artist";
export type SortDir = "asc" | "desc";
export type RepeatMode = "off" | "one" | "section";
export type CoverId = "a" | "b" | "c";
export type SheetName =
  | null
  | "add"
  | "record"
  | "filter"
  | "sort"
  | "menu"
  | "rename"
  | "delete"
  | "setlist-pick"
  | "fill-setlist"
  | "pitch"
  | "share"
  | "reset";

export interface Section {
  id: string;
  time: number;
  label: string;
}

export interface ChordMark {
  id: string;
  time: number;
  name: string;
}

export interface Track {
  id: string;
  title: string;
  artist: string;
  source: TrackSource;
  youtubeId?: string;
  thumbnail?: string;
  studioId?: string;
  addedAt: number;
  duration: number;
  bpm: number;
  musicalKey: string;
  lyrics: string;
  sections: Section[];
  chords: ChordMark[];
  cover: CoverId;
}

export interface Setlist {
  id: string;
  name: string;
  trackIds: string[];
  createdAt: number;
}

export interface Mix {
  vols: Record<StemId, number>;
  muted: StemId[];
}

export interface Practice {
  speed: number;
  semitones: number;
}

export const STEMS: StemId[] = ["vocals", "drums", "bass", "other"];

export const STEM_LABEL: Record<StemId, string> = {
  vocals: "Vocals",
  drums: "Drums",
  bass: "Bass",
  other: "Other",
};

export function defaultVols(source: TrackSource): Record<StemId, number> {
  if (source === "studio") {
    return { vocals: 0.86, drums: 0.62, bass: 0.78, other: 0.54 };
  }
  return { vocals: 1, drums: 1, bass: 1, other: 1 };
}

export function formatTime(sec: number) {
  if (!Number.isFinite(sec) || sec < 0) sec = 0;
  const whole = Math.floor(sec);
  const m = Math.floor(whole / 60);
  const s = whole % 60;
  return `${m}:${s.toString().padStart(2, "0")}`;
}

export function formatPractice(sec: number) {
  const m = Math.floor(sec / 60);
  if (m < 1) return "Less than a minute";
  if (m < 60) return `${m} min`;
  const h = Math.floor(m / 60);
  return `${h} h ${m % 60} min`;
}

export function filterLabel(filter: SourceFilter) {
  if (filter === "all") return "All";
  if (filter === "studio") return "Studio";
  if (filter === "youtube") return "YouTube";
  if (filter === "upload") return "Uploads";
  return "Recordings";
}

export function sortLabel(key: SortKey) {
  if (key === "title") return "Title";
  if (key === "artist") return "Artist";
  return "Added";
}

export function transposeKey(key: string, semis: number) {
  const match = key.trim().match(/^([A-G]#?)(m?)$/i);
  if (!match) return key;
  const names = ["C", "C#", "D", "D#", "E", "F", "F#", "G", "G#", "A", "A#", "B"];
  const root = match[1].toUpperCase();
  const index = names.indexOf(root);
  if (index < 0) return key;
  const next = names[(index + semis + 1200) % 12];
  return `${next}${match[2].toLowerCase()}`;
}

export function lyricLines(text: string, duration: number) {
  const rows = text
    .split(/\n/)
    .map((line) => line.trim())
    .filter(Boolean);
  if (!rows.length) return [];
  const stamped = rows.map((line) => {
    const match = line.match(/^(\d+):(\d{1,2})(?:\.(\d+))?\s+(.*)$/);
    if (!match) return null;
    const time = Number(match[1]) * 60 + Number(match[2]) + (match[3] ? Number(`0.${match[3]}`) : 0);
    return { time, text: match[4] };
  });
  if (stamped.every(Boolean)) return stamped as { time: number; text: string }[];
  const span = duration > 0 ? duration : rows.length * 4;
  return rows.map((line, index) => ({
    time: (span * index) / rows.length,
    text: line.replace(/^\d+:\d{2}(?:\.\d+)?\s+/, ""),
  }));
}

export function defaultSections(duration: number): Section[] {
  const labels = ["Intro", "Verse", "Chorus", "Bridge"];
  const span = duration > 0 ? duration : 30;
  return labels.map((label, index) => ({
    id: crypto.randomUUID(),
    time: (span * index) / labels.length,
    label,
  }));
}

export function visibleTracks(input: {
  tracks: Track[];
  query: string;
  sourceFilter: SourceFilter;
  sortKey: SortKey;
  sortDir: SortDir;
}) {
  const query = input.query.trim().toLowerCase();
  let list = input.tracks;
  if (input.sourceFilter !== "all") list = list.filter((track) => track.source === input.sourceFilter);
  if (query) {
    list = list.filter((track) => `${track.title} ${track.artist}`.toLowerCase().includes(query));
  }
  const dir = input.sortDir === "asc" ? 1 : -1;
  return [...list].sort((a, b) => {
    if (input.sortKey === "title") return a.title.localeCompare(b.title) * dir || b.addedAt - a.addedAt;
    if (input.sortKey === "artist") return a.artist.localeCompare(b.artist) * dir || b.addedAt - a.addedAt;
    return (a.addedAt - b.addedAt) * dir;
  });
}

export function errorText(error: unknown, fallback: string) {
  return error instanceof Error && error.message ? error.message : fallback;
}
