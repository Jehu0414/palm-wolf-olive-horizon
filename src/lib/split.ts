import type { StemId } from "@/lib/model";

export type Stems = Record<StemId, AudioBuffer>;

function lowpass(input: Float32Array, sampleRate: number, frequency: number) {
  const out = new Float32Array(input.length);
  const q = Math.SQRT1_2;
  const w0 = (2 * Math.PI * frequency) / sampleRate;
  const alpha = Math.sin(w0) / (2 * q);
  const cosw = Math.cos(w0);
  const b0 = (1 - cosw) / 2;
  const b1 = 1 - cosw;
  const b2 = (1 - cosw) / 2;
  const a0 = 1 + alpha;
  const a1 = -2 * cosw;
  const a2 = 1 - alpha;
  const bb0 = b0 / a0;
  const bb1 = b1 / a0;
  const bb2 = b2 / a0;
  const aa1 = a1 / a0;
  const aa2 = a2 / a0;
  let x1 = 0;
  let x2 = 0;
  let y1 = 0;
  let y2 = 0;
  for (let i = 0; i < input.length; i++) {
    const x0 = input[i] ?? 0;
    const y0 = bb0 * x0 + bb1 * x1 + bb2 * x2 - aa1 * y1 - aa2 * y2;
    x2 = x1;
    x1 = x0;
    y2 = y1;
    y1 = y0;
    out[i] = y0;
  }
  return out;
}

function subtract(left: Float32Array, right: Float32Array) {
  const out = new Float32Array(left.length);
  for (let i = 0; i < left.length; i++) out[i] = (left[i] ?? 0) - (right[i] ?? 0);
  return out;
}

function asChannel(data: Float32Array) {
  const copy = new Float32Array(data.length);
  copy.set(data);
  return copy as Float32Array<ArrayBuffer>;
}

function splitChannel(data: Float32Array, sampleRate: number): Record<StemId, Float32Array> {
  const bass = lowpass(data, sampleRate, 170);
  const rest = subtract(data, bass);
  const other = lowpass(rest, sampleRate, 700);
  const rest2 = subtract(rest, other);
  const vocals = lowpass(rest2, sampleRate, 4500);
  const drums = subtract(rest2, vocals);
  return { bass, other, vocals, drums };
}

export function splitBuffer(buffer: AudioBuffer): Stems {
  const sampleRate = buffer.sampleRate;
  const left = buffer.getChannelData(0);
  const right = buffer.numberOfChannels > 1 ? buffer.getChannelData(1) : left;
  const leftStems = splitChannel(left, sampleRate);
  const rightStems = left === right ? leftStems : splitChannel(right, sampleRate);
  const stem = (id: StemId) => {
    const audio = new AudioBuffer({
      length: left.length,
      numberOfChannels: 2,
      sampleRate,
    });
    audio.copyToChannel(asChannel(leftStems[id]), 0);
    audio.copyToChannel(asChannel(rightStems[id]), 1);
    return audio;
  };
  return {
    vocals: stem("vocals"),
    drums: stem("drums"),
    bass: stem("bass"),
    other: stem("other"),
  };
}

export async function splitBlob(blob: Blob): Promise<Stems> {
  const Ctx = window.AudioContext;
  const context = new Ctx();
  try {
    const raw = await blob.arrayBuffer();
    let decoded: AudioBuffer;
    try {
      decoded = await context.decodeAudioData(raw.slice(0));
    } catch {
      throw new Error("This browser couldn't read that audio. Try MP3 or WAV.");
    }
    if (decoded.duration < 0.25) throw new Error("That clip is too short to split.");
    if (decoded.duration > 360) throw new Error("Keep songs under 6 minutes.");
    return splitBuffer(decoded);
  } finally {
    await context.close().catch(() => undefined);
  }
}
