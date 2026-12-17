export type DrumStyle = "drive" | "soft" | "pop";

export type SongSpec = {
  id: "midnight" | "quiet" | "glass";
  title: string;
  artist: string;
  bpm: number;
  bars: number;
  key: string;
  cover: "a" | "b" | "c";
  progression: { name: string; root: number; tones: number[] }[];
  melody: Array<[number, number, number, number]>;
  melodyBars: number;
  drum: DrumStyle;
  lyrics: string[];
  sections: { bar: number; label: string }[];
};

export function barSeconds(bpm: number) {
  return (4 * 60) / bpm;
}

export function songSeconds(song: SongSpec) {
  return song.bars * barSeconds(song.bpm);
}

export const SONGS: SongSpec[] = [
  {
    id: "midnight",
    title: "Midnight Signal",
    artist: "Northline",
    bpm: 96,
    bars: 16,
    key: "Am",
    cover: "a",
    drum: "drive",
    melodyBars: 4,
    progression: [
      { name: "Am", root: 45, tones: [69, 72, 76] },
      { name: "F", root: 41, tones: [65, 69, 72] },
      { name: "C", root: 48, tones: [72, 76, 79] },
      { name: "G", root: 43, tones: [67, 71, 74] },
    ],
    melody: [
      [0, 0, 1, 69],
      [0, 1, 1, 72],
      [0, 2, 1.5, 76],
      [0, 3.5, 0.5, 74],
      [1, 0, 1, 72],
      [1, 1, 1, 69],
      [1, 2, 2, 67],
      [2, 0, 0.5, 69],
      [2, 0.5, 0.5, 72],
      [2, 1, 1, 76],
      [2, 2, 2, 79],
      [3, 0, 1, 76],
      [3, 1, 1, 74],
      [3, 2, 2, 72],
    ],
    sections: [
      { bar: 0, label: "Intro" },
      { bar: 4, label: "Verse" },
      { bar: 8, label: "Chorus" },
      { bar: 12, label: "Break" },
    ],
    lyrics: [
      "City lights in the rearview",
      "We don't name the hour",
      "Signal in the static",
      "Keep it low, keep it ours",
      "Hold the green until it answers",
      "Then let the night take the wheel",
    ],
  },
  {
    id: "quiet",
    title: "Quiet Room",
    artist: "Halve Ensemble",
    bpm: 76,
    bars: 12,
    key: "C",
    cover: "b",
    drum: "soft",
    melodyBars: 4,
    progression: [
      { name: "C", root: 36, tones: [60, 64, 67] },
      { name: "Am", root: 45, tones: [69, 72, 76] },
      { name: "F", root: 41, tones: [65, 69, 72] },
      { name: "G", root: 43, tones: [67, 71, 74] },
    ],
    melody: [
      [0, 0, 2, 64],
      [0, 2, 2, 67],
      [1, 0, 2, 69],
      [1, 2, 2, 67],
      [2, 0, 1.5, 64],
      [2, 2, 2, 60],
      [3, 0, 2, 62],
      [3, 2, 2, 64],
    ],
    sections: [
      { bar: 0, label: "Intro" },
      { bar: 4, label: "Verse" },
      { bar: 8, label: "Chorus" },
    ],
    lyrics: [
      "Leave the window a little open",
      "The room already knows the song",
      "Soft on the downbeat",
      "Nothing here needs to be loud",
    ],
  },
  {
    id: "glass",
    title: "Glass Sunday",
    artist: "Field Notes",
    bpm: 108,
    bars: 16,
    key: "G",
    cover: "c",
    drum: "pop",
    melodyBars: 4,
    progression: [
      { name: "G", root: 43, tones: [67, 71, 74] },
      { name: "D", root: 38, tones: [62, 66, 69] },
      { name: "Em", root: 40, tones: [64, 67, 71] },
      { name: "C", root: 36, tones: [60, 64, 67] },
    ],
    melody: [
      [0, 0, 1, 67],
      [0, 1, 1, 71],
      [0, 2, 1, 74],
      [0, 3, 1, 71],
      [1, 0, 1.5, 74],
      [1, 1.5, 0.5, 76],
      [1, 2, 2, 74],
      [2, 0, 1, 67],
      [2, 1, 1, 69],
      [2, 2, 2, 71],
      [3, 0, 1, 74],
      [3, 1, 1, 71],
      [3, 2, 2, 67],
    ],
    sections: [
      { bar: 0, label: "Intro" },
      { bar: 4, label: "Verse" },
      { bar: 8, label: "Chorus" },
      { bar: 12, label: "Tag" },
    ],
    lyrics: [
      "Sun on the kitchen tile",
      "Dancing in a major key",
      "Everybody on the chorus",
      "Glass Sunday, wide and free",
      "Take the high part if you want it",
      "I'll keep the root underneath",
    ],
  },
];

export function songById(id: string | undefined) {
  return SONGS.find((song) => song.id === id);
}
