import { useEffect, useState } from "react";

export type RecSnap = {
  state: "idle" | "recording";
  seconds: number;
  level: number;
  error: string | null;
};

const initial: RecSnap = { state: "idle", seconds: 0, level: 0, error: null };

let snap: RecSnap = initial;
let recorder: MediaRecorder | null = null;
let stream: MediaStream | null = null;
let chunks: Blob[] = [];
let startedAt = 0;
let raf = 0;
let analyser: AnalyserNode | null = null;
let context: AudioContext | null = null;
let lastEmit = 0;
let stopping = false;
const listeners = new Set<(value: RecSnap) => void>();

function emit(force = false) {
  const now = performance.now();
  if (!force && now - lastEmit < 120) return;
  lastEmit = now;
  const current = snap;
  for (const listener of listeners) listener(current);
}

function micMessage(error: unknown) {
  const name = error instanceof DOMException ? error.name : "";
  if (name === "NotAllowedError" || name === "PermissionDeniedError") {
    return "Microphone permission was blocked. Allow the mic and try again.";
  }
  if (name === "NotFoundError") return "No microphone was found on this device.";
  return "Couldn't start recording.";
}

function cleanup() {
  cancelAnimationFrame(raf);
  stream?.getTracks().forEach((track) => track.stop());
  stream = null;
  recorder = null;
  analyser = null;
  const closing = context;
  context = null;
  void closing?.close().catch(() => undefined);
}

function pump() {
  if (snap.state !== "recording") return;
  const seconds = (performance.now() - startedAt) / 1000;
  let level = 0;
  if (analyser) {
    const data = new Uint8Array(analyser.fftSize);
    analyser.getByteTimeDomainData(data);
    let sum = 0;
    for (const value of data) {
      const sample = (value - 128) / 128;
      sum += sample * sample;
    }
    level = Math.min(1, Math.sqrt(sum / data.length) * 3.2);
  }
  snap = { ...snap, seconds, level };
  emit();
  if (seconds >= 300) {
    void stopRecording();
    return;
  }
  raf = requestAnimationFrame(pump);
}

export function subscribeRec(listener: (value: RecSnap) => void) {
  listeners.add(listener);
  listener(snap);
  return () => {
    listeners.delete(listener);
  };
}

export function useRecorder() {
  const [value, setValue] = useState<RecSnap>(initial);
  useEffect(() => subscribeRec(setValue), []);
  return value;
}

export async function startRecording() {
  if (snap.state === "recording" || stopping) return;
  snap = { ...snap, error: null };
  emit(true);
  if (!navigator.mediaDevices?.getUserMedia) {
    snap = { ...snap, error: "This browser doesn't support recording." };
    emit(true);
    return;
  }
  try {
    stream = await navigator.mediaDevices.getUserMedia({ audio: true });
  } catch (error) {
    snap = { ...snap, error: micMessage(error) };
    emit(true);
    return;
  }
  try {
    const Ctx = window.AudioContext;
    context = new Ctx();
    const source = context.createMediaStreamSource(stream);
    analyser = context.createAnalyser();
    analyser.fftSize = 256;
    source.connect(analyser);
    const mime = MediaRecorder.isTypeSupported("audio/webm;codecs=opus") ? "audio/webm;codecs=opus" : "";
    recorder = new MediaRecorder(stream, mime ? { mimeType: mime } : undefined);
    chunks = [];
    recorder.ondataavailable = (event) => {
      if (event.data.size) chunks.push(event.data);
    };
    recorder.start();
    startedAt = performance.now();
    snap = { state: "recording", seconds: 0, level: 0, error: null };
    emit(true);
    pump();
  } catch {
    cleanup();
    snap = { ...initial, error: "Couldn't start recording." };
    emit(true);
  }
}

export async function stopRecording() {
  if (!recorder || snap.state !== "recording" || stopping) return null;
  stopping = true;
  const active = recorder;
  const blob = await new Promise<Blob>((resolve) => {
    active.onstop = () => resolve(new Blob(chunks, { type: active.mimeType || "audio/webm" }));
    try {
      active.stop();
    } catch {
      resolve(new Blob(chunks, { type: "audio/webm" }));
    }
  });
  const seconds = snap.seconds;
  cleanup();
  stopping = false;
  snap = { ...initial };
  emit(true);
  return { blob, seconds };
}

export function cancelRecording() {
  if (recorder && snap.state === "recording") {
    try {
      recorder.onstop = null;
      recorder.stop();
    } catch {
      /* already stopped */
    }
  }
  cleanup();
  stopping = false;
  snap = { ...initial };
  emit(true);
}
