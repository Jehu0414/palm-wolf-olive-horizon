import type { Stems } from "@/lib/split";
import { songById, type SongSpec } from "@/lib/songs";

const SAMPLE_RATE = 44100;
const cache = new Map<string, Stems>();

function midiToHz(midi: number) {
  return 440 * 2 ** ((midi - 69) / 12);
}

function makeRng(seed: number) {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function addTone(
  buffer: Float32Array,
  sampleRate: number,
  startSec: number,
  duration: number,
  frequency: number,
  amp: number,
  decay: number,
  harmonic: number,
) {
  if (duration <= 0 || amp <= 0) return;
  const start = Math.max(0, Math.floor(startSec * sampleRate));
  const end = Math.min(buffer.length, start + Math.floor(duration * sampleRate));
  const attack = Math.max(1, Math.floor(0.014 * sampleRate));
  const release = Math.max(1, Math.floor(0.02 * sampleRate));
  const omega = 2 * Math.PI * frequency;
  for (let i = start; i < end; i++) {
    const n = i - start;
    const time = n / sampleRate;
    let env = Math.exp(-time * decay);
    if (n < attack) env *= n / attack;
    const remain = end - i;
    if (remain < release) env *= remain / release;
    const fundamental = Math.sin(omega * time);
    const overtone = harmonic > 0 ? Math.sin(omega * 2 * time) * harmonic : 0;
    buffer[i] = (buffer[i] ?? 0) + (fundamental + overtone) * env * amp;
  }
}

function addKick(buffer: Float32Array, sampleRate: number, startSec: number, amp: number) {
  const start = Math.floor(startSec * sampleRate);
  const len = Math.floor(0.2 * sampleRate);
  let phase = 0;
  for (let i = 0; i < len; i++) {
    const index = start + i;
    if (index >= buffer.length) break;
    const time = i / sampleRate;
    const freq = 46 + 140 * Math.exp(-time * 26);
    phase += (2 * Math.PI * freq) / sampleRate;
    let env = Math.exp(-time * 11);
    if (i < 8) env *= i / 8;
    let sample = Math.sin(phase) * env * amp;
    if (time < 0.006) sample += (Math.random() * 2 - 1) * (1 - time / 0.006) * amp * 0.22;
    buffer[index] = (buffer[index] ?? 0) + sample;
  }
}

function addSnare(
  buffer: Float32Array,
  sampleRate: number,
  startSec: number,
  amp: number,
  rng: () => number,
) {
  const start = Math.floor(startSec * sampleRate);
  const len = Math.floor(0.16 * sampleRate);
  let high = 0;
  let prev = 0;
  for (let i = 0; i < len; i++) {
    const index = start + i;
    if (index >= buffer.length) break;
    const time = i / sampleRate;
    const white = rng() * 2 - 1;
    high = white - prev + 0.55 * high;
    prev = white;
    const tone = Math.sin(2 * Math.PI * 188 * time) * Math.exp(-time * 28);
    const noise = high * Math.exp(-time * 20);
    buffer[index] = (buffer[index] ?? 0) + (tone * 0.35 + noise * 0.75) * amp;
  }
}

function addHat(
  buffer: Float32Array,
  sampleRate: number,
  startSec: number,
  open: boolean,
  amp: number,
  rng: () => number,
) {
  const start = Math.floor(startSec * sampleRate);
  const len = Math.floor((open ? 0.11 : 0.032) * sampleRate);
  let high = 0;
  let prev = 0;
  const decay = open ? 16 : 68;
  for (let i = 0; i < len; i++) {
    const index = start + i;
    if (index >= buffer.length) break;
    const time = i / sampleRate;
    const white = rng() * 2 - 1;
    high = white - prev + 0.9 * high;
    prev = white;
    buffer[index] = (buffer[index] ?? 0) + high * Math.exp(-time * decay) * amp;
  }
}

function normalize(buffer: Float32Array, peak: number) {
  let max = 0;
  for (let i = 0; i < buffer.length; i++) max = Math.max(max, Math.abs(buffer[i] ?? 0));
  if (max < 0.0001) return;
  const gain = peak / max;
  for (let i = 0; i < buffer.length; i++) buffer[i] = (buffer[i] ?? 0) * gain;
}

function fadeEnds(buffer: Float32Array, sampleRate: number) {
  const attack = Math.floor(0.012 * sampleRate);
  const release = Math.floor(0.28 * sampleRate);
  for (let i = 0; i < attack && i < buffer.length; i++) buffer[i] = (buffer[i] ?? 0) * (i / attack);
  for (let i = 0; i < release && i < buffer.length; i++) {
    const index = buffer.length - 1 - i;
    buffer[index] = (buffer[index] ?? 0) * (i / release);
  }
}

function widen(mono: Float32Array, sampleRate: number, delaySec: number) {
  const left = new Float32Array(mono.length);
  const right = new Float32Array(mono.length);
  const delay = Math.floor(delaySec * sampleRate);
  for (let i = 0; i < mono.length; i++) {
    left[i] = (mono[i] ?? 0) * 0.92;
    right[i] = (i >= delay ? (mono[i - delay] ?? 0) : 0) * 0.84;
  }
  return { left, right };
}

function toBuffer(left: Float32Array, right: Float32Array) {
  const audio = new AudioBuffer({ length: left.length, numberOfChannels: 2, sampleRate: SAMPLE_RATE });
  const cast = (data: Float32Array) => {
    const copy = new Float32Array(data.length);
    copy.set(data);
    return copy as Float32Array<ArrayBuffer>;
  };
  audio.copyToChannel(cast(left), 0);
  audio.copyToChannel(cast(right), 1);
  return audio;
}

function renderDrums(song: SongSpec, length: number) {
  const buffer = new Float32Array(length);
  const beat = 60 / song.bpm;
  const rng = makeRng(song.bpm * 97 + song.bars * 13);
  for (let bar = 0; bar < song.bars; bar++) {
    const origin = bar * 4 * beat;
    if (song.drum === "soft") {
      addKick(buffer, SAMPLE_RATE, origin, 0.5);
      addSnare(buffer, SAMPLE_RATE, origin + 2 * beat, 0.26, rng);
      addHat(buffer, SAMPLE_RATE, origin + beat, false, 0.1, rng);
      addHat(buffer, SAMPLE_RATE, origin + 3 * beat, false, 0.08, rng);
    } else if (song.drum === "pop") {
      for (let step = 0; step < 4; step++) {
        addKick(buffer, SAMPLE_RATE, origin + step * beat, step % 2 === 0 ? 0.82 : 0.5);
      }
      addSnare(buffer, SAMPLE_RATE, origin + beat, 0.66, rng);
      addSnare(buffer, SAMPLE_RATE, origin + 3 * beat, 0.66, rng);
      for (let step = 0; step < 8; step++) {
        addHat(buffer, SAMPLE_RATE, origin + step * beat * 0.5, step === 7, step % 2 ? 0.1 : 0.15, rng);
      }
    } else {
      addKick(buffer, SAMPLE_RATE, origin, 0.88);
      addKick(buffer, SAMPLE_RATE, origin + 2 * beat, 0.72);
      if (bar % 2 === 1) addKick(buffer, SAMPLE_RATE, origin + 3.5 * beat, 0.42);
      addSnare(buffer, SAMPLE_RATE, origin + beat, 0.68, rng);
      addSnare(buffer, SAMPLE_RATE, origin + 3 * beat, 0.68, rng);
      for (let step = 0; step < 8; step++) {
        addHat(buffer, SAMPLE_RATE, origin + step * beat * 0.5, step === 6, 0.13, rng);
      }
    }
  }
  return buffer;
}

function renderBass(song: SongSpec, length: number) {
  const buffer = new Float32Array(length);
  const beat = 60 / song.bpm;
  for (let bar = 0; bar < song.bars; bar++) {
    const chord = song.progression[bar % song.progression.length];
    if (!chord) continue;
    const origin = bar * 4 * beat;
    const notes =
      song.drum === "soft"
        ? [
            [0, 2, chord.root],
            [2, 1.6, chord.root + 7],
          ]
        : [
            [0, 0.85, chord.root],
            [1.5, 0.35, chord.root + 12],
            [2, 0.85, chord.root + 7],
            [3.5, 0.35, chord.root],
          ];
    for (const [start, duration, midi] of notes) {
      addTone(buffer, SAMPLE_RATE, origin + start * beat, duration * beat, midiToHz(midi), 0.72, 3.4, 0.04);
    }
  }
  return buffer;
}

function renderOther(song: SongSpec, length: number) {
  const buffer = new Float32Array(length);
  const beat = 60 / song.bpm;
  for (let bar = 0; bar < song.bars; bar++) {
    const chord = song.progression[bar % song.progression.length];
    if (!chord) continue;
    const origin = bar * 4 * beat;
    for (const midi of chord.tones) {
      addTone(buffer, SAMPLE_RATE, origin, beat * 3.9, midiToHz(midi), 0.18, 0.45, 0.05);
      addTone(buffer, SAMPLE_RATE, origin, beat * 3.9, midiToHz(midi) * 1.004, 0.1, 0.45, 0);
    }
    const plucks = song.drum === "soft" ? [0, 1, 2, 3] : [0.5, 1.5, 2.5, 3.5];
    plucks.forEach((start, index) => {
      const midi = (chord.tones[index % chord.tones.length] ?? 60) + 12;
      addTone(buffer, SAMPLE_RATE, origin + start * beat, beat * 0.45, midiToHz(midi), 0.22, 7, 0.18);
    });
  }
  return buffer;
}

function renderLead(song: SongSpec, length: number) {
  const buffer = new Float32Array(length);
  const beat = 60 / song.bpm;
  const cycles = Math.ceil(song.bars / song.melodyBars);
  for (let cycle = 0; cycle < cycles; cycle++) {
    for (const [bar, start, duration, midi] of song.melody) {
      const absolute = cycle * song.melodyBars + bar;
      if (absolute >= song.bars) continue;
      const time = (absolute * 4 + start) * beat;
      const lift = cycle % 2 === 1 && start === 0 ? 0 : 0;
      addTone(buffer, SAMPLE_RATE, time, duration * beat * 0.92, midiToHz(midi + lift), 0.5, 2.2, 0.32);
    }
  }
  return buffer;
}

function renderSong(song: SongSpec): Stems {
  const length = Math.floor(song.bars * 4 * (60 / song.bpm) * SAMPLE_RATE);
  const drums = renderDrums(song, length);
  const bass = renderBass(song, length);
  const other = renderOther(song, length);
  const vocals = renderLead(song, length);
  normalize(drums, 0.92);
  normalize(bass, 0.86);
  normalize(other, 0.62);
  normalize(vocals, 0.7);
  for (const stem of [drums, bass, other, vocals]) fadeEnds(stem, SAMPLE_RATE);
  const wideOther = widen(other, SAMPLE_RATE, 0.014);
  const wideLead = widen(vocals, SAMPLE_RATE, 0.008);
  return {
    drums: toBuffer(drums, drums),
    bass: toBuffer(bass, bass),
    other: toBuffer(wideOther.left, wideOther.right),
    vocals: toBuffer(wideLead.left, wideLead.right),
  };
}

export async function loadStudio(id: string) {
  const cached = cache.get(id);
  if (cached) return cached;
  const song = songById(id);
  if (!song) throw new Error("That studio song is missing.");
  await new Promise((resolve) => setTimeout(resolve, 30));
  const stems = renderSong(song);
  cache.set(id, stems);
  return stems;
}
