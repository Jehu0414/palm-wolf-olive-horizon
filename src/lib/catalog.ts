import type { Track } from "@/lib/model";
import { SONGS, barSeconds, songSeconds } from "@/lib/songs";

export function studioTracks(now = Date.now()): Track[] {
  return SONGS.map((song, index) => ({
    id: `studio-${song.id}`,
    title: song.title,
    artist: song.artist,
    source: "studio" as const,
    studioId: song.id,
    addedAt: now - index * 60_000,
    duration: songSeconds(song),
    bpm: song.bpm,
    musicalKey: song.key,
    lyrics: song.lyrics.join("\n"),
    sections: song.sections.map((section) => ({
      id: `${song.id}-section-${section.bar}`,
      time: section.bar * barSeconds(song.bpm),
      label: section.label,
    })),
    chords: Array.from({ length: song.bars }, (_, bar) => {
      const chord = song.progression[bar % song.progression.length];
      return {
        id: `${song.id}-chord-${bar}`,
        time: bar * barSeconds(song.bpm),
        name: chord?.name ?? "",
      };
    }),
    cover: song.cover,
  }));
}
