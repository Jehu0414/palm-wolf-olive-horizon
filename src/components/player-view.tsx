import { useEffect, useMemo, useRef, useState } from "react";
import {
  Captions,
  ChevronDown,
  Drum,
  EllipsisVertical,
  Guitar,
  Hash,
  LayoutGrid,
  Mic,
  Music2,
  Pause,
  Piano,
  Play,
  Repeat,
  Share,
  SkipBack,
  SkipForward,
  SlidersHorizontal,
  Sparkles,
  Timer,
} from "lucide-react";
import { Cover } from "@/components/cover";
import { cn } from "@/lib/cn";
import type { Snap } from "@/lib/engine";
import { getEngine } from "@/lib/engine";
import { formatTime, lyricLines, STEM_LABEL, transposeKey, type ChordMark, type Section, type StemId, type Track } from "@/lib/model";
import { playNext, playPrev, playTrackById, setActivePitch, setActiveSpeed, togglePlayback } from "@/lib/playback";
import { useHalve } from "@/lib/store";

const STEM_ICON = {
  vocals: Mic,
  drums: Drum,
  bass: Guitar,
  other: Music2,
} as const;

const TOOLS = [
  { id: "mix", label: "Mixer", icon: SlidersHorizontal },
  { id: "lyrics", label: "Lyrics", icon: Captions },
  { id: "sections", label: "Sections", icon: LayoutGrid },
  { id: "chords", label: "Chords", icon: Piano },
] as const;

type Tool = (typeof TOOLS)[number]["id"];

function Slider({
  value,
  min = 0,
  max = 1,
  step = 0.01,
  tone = "brand",
  label,
  onChange,
}: {
  value: number;
  min?: number;
  max?: number;
  step?: number;
  tone?: "brand" | "ink";
  label: string;
  onChange: (value: number) => void;
}) {
  const pct = max === min ? 0 : ((value - min) / (max - min)) * 100;
  const color = tone === "brand" ? "var(--color-brand)" : "var(--color-ink)";
  return (
    <label className="relative flex h-11 w-full items-center">
      <span className="sr-only">{label}</span>
      <span
        className="pointer-events-none absolute inset-x-0 h-1 rounded-full"
        style={{ background: `linear-gradient(90deg, ${color} ${pct}%, var(--color-track) ${pct}%)` }}
      />
      <input
        className="fader relative z-10 w-full"
        type="range"
        min={min}
        max={max}
        step={step}
        value={Number.isFinite(value) ? value : min}
        aria-label={label}
        onChange={(event) => onChange(Number(event.target.value))}
      />
    </label>
  );
}

function marksFor(track: Track) {
  if (track.chords.length) {
    const sorted = [...track.chords].sort((a, b) => a.time - b.time);
    const end = track.duration || (sorted[sorted.length - 1]?.time ?? 0) + 2;
    return sorted.map((chord, index) => ({
      id: chord.id,
      time: chord.time,
      dur: Math.max(0.4, (sorted[index + 1]?.time ?? end) - chord.time),
      name: chord.name,
    }));
  }
  if (track.sections.length) {
    const sorted = [...track.sections].sort((a, b) => a.time - b.time);
    const end = track.duration || (sorted[sorted.length - 1]?.time ?? 0) + 4;
    return sorted.map((section, index) => ({
      id: section.id,
      time: section.time,
      dur: Math.max(0.4, (sorted[index + 1]?.time ?? end) - section.time),
      name: section.label,
    }));
  }
  return [{ id: "all", time: 0, dur: track.duration || 30, name: "" }];
}

function ChordStrip({ track, position }: { track: Track; position: number }) {
  const scroller = useRef<HTMLDivElement>(null);
  const hold = useRef(false);
  const marks = useMemo(() => marksFor(track), [track]);
  let active = 0;
  for (let i = 0; i < marks.length; i++) if ((marks[i]?.time ?? 0) <= position + 0.05) active = i;

  useEffect(() => {
    const node = scroller.current;
    const current = node?.querySelector<HTMLElement>(`[data-i="${active}"]`);
    if (!node || !current || hold.current) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const left = current.offsetLeft - node.clientWidth / 2 + current.clientWidth / 2;
    node.scrollTo({ left, behavior: reduce ? "auto" : "smooth" });
  }, [active]);

  return (
    <div
      ref={scroller}
      className="no-scroll flex h-16 items-stretch gap-1 overflow-x-auto px-4"
      onPointerDown={() => {
        hold.current = true;
      }}
      onPointerUp={() => {
        window.setTimeout(() => {
          hold.current = false;
        }, 900);
      }}
    >
      {marks.map((mark, index) => (
        <button
          key={mark.id}
          type="button"
          data-i={index}
          onClick={() => getEngine().seek(mark.time)}
          style={{ width: Math.max(64, mark.dur * 34) }}
          className={cn(
            "press relative h-full shrink-0 rounded-md",
            index === active ? "bg-ink text-canvas" : "bg-chip text-soft",
          )}
        >
          <span className="absolute bottom-1.5 left-2 text-sm font-semibold">{mark.name}</span>
        </button>
      ))}
    </div>
  );
}

function Mixer({ track }: { track: Track }) {
  const mixes = useHalve((state) => state.mixes);
  const solos = useHalve((state) => state.solos);
  const setVol = useHalve((state) => state.setVol);
  const toggleMute = useHalve((state) => state.toggleMute);
  const toggleSolo = useHalve((state) => state.toggleSolo);
  const resetMix = useHalve((state) => state.resetMix);
  const stored = mixes[track.id];
  const vols = stored?.vols ?? {
    vocals: track.source === "studio" ? 0.86 : 1,
    drums: track.source === "studio" ? 0.62 : 1,
    bass: track.source === "studio" ? 0.78 : 1,
    other: track.source === "studio" ? 0.54 : 1,
  };
  const muted = stored?.muted ?? [];

  if (track.source === "youtube") {
    return (
      <div className="px-5 py-6">
        <p className="text-sm font-semibold">Full video mix</p>
        <p className="mt-2 text-sm leading-relaxed text-soft">
          This YouTube video plays as recorded. Speed, loop, metronome, lyrics, and sections still work. Stem faders
          isolate studio songs, uploads, and recordings.
        </p>
        <button
          type="button"
          className="press mt-5 h-11 rounded-full bg-chip px-4 text-sm font-semibold"
          onClick={() => {
            const studio = useHalve.getState().tracks.find((item) => item.source === "studio");
            if (!studio) return;
            void playTrackById(studio.id);
          }}
        >
          Try an isolated studio song
        </button>
      </div>
    );
  }

  const order: StemId[] = ["vocals", "drums", "bass", "other"];
  return (
    <div className="px-4 py-2">
      <p className="px-1 pb-3 text-xs font-semibold tracking-wide text-dim uppercase">
        {track.source === "studio" ? "Isolated stems" : "Band split · full up is the original"}
      </p>
      <div className="space-y-3">
        {order.map((id) => {
          const Icon = STEM_ICON[id];
          const isMuted = muted.includes(id);
          return (
            <div key={id} className={cn("flex items-center gap-2", isMuted && "opacity-45")}>
              <Icon className="size-6 shrink-0" aria-hidden />
              <Slider
                label={STEM_LABEL[id]}
                value={vols[id]}
                onChange={(value) => setVol(track.id, id, value)}
              />
              <button
                type="button"
                aria-label={isMuted ? `Unmute ${STEM_LABEL[id]}` : `Mute ${STEM_LABEL[id]}`}
                aria-pressed={isMuted}
                className="press grid size-11 shrink-0 place-items-center text-soft"
                onClick={() => toggleMute(track.id, id)}
              >
                <EllipsisVertical className="size-5" />
              </button>
            </div>
          );
        })}
      </div>
      <div className="no-scroll mt-5 flex gap-2 overflow-x-auto pb-2">
        <button
          type="button"
          aria-label="Reset mix"
          className="press grid size-11 shrink-0 place-items-center rounded-full border border-chip-2"
          onClick={() => resetMix(track.id)}
        >
          <Sparkles className="size-5" />
        </button>
        {(["drums", "bass", "vocals", "other"] as StemId[]).map((id) => {
          const Icon = STEM_ICON[id];
          const on = solos.includes(id);
          return (
            <button
              key={id}
              type="button"
              aria-pressed={on}
              onClick={() => toggleSolo(id)}
              className={cn(
                "press flex h-11 shrink-0 items-center gap-2 rounded-full border px-4 text-sm font-medium",
                on ? "border-brand text-ink" : "border-chip-2 text-ink",
              )}
            >
              <Icon className="size-4" />
              {STEM_LABEL[id]}
            </button>
          );
        })}
      </div>
    </div>
  );
}

function LyricsPane({ track, position }: { track: Track; position: number }) {
  const patchTrack = useHalve((state) => state.patchTrack);
  const [editing, setEditing] = useState(false);
  const [text, setText] = useState(track.lyrics);
  useEffect(() => {
    setText(track.lyrics);
    setEditing(track.lyrics.trim().length === 0);
  }, [track.id, track.lyrics]);
  const lines = lyricLines(text, track.duration);
  let current = -1;
  lines.forEach((line, index) => {
    if (line.time <= position + 0.05) current = index;
  });

  return (
    <div className="flex h-full flex-col px-5 py-2">
      {editing ? (
        <textarea
          value={text}
          onChange={(event) => setText(event.target.value)}
          onBlur={() => patchTrack(track.id, { lyrics: text })}
          placeholder={"Write lyrics\nStart a line with 0:15 to lock it to the playhead"}
          className="min-h-40 w-full flex-1 resize-none rounded-2xl bg-chip p-4 text-base leading-relaxed text-ink outline-none placeholder:text-dim"
        />
      ) : (
        <div className="min-h-0 flex-1 space-y-3 overflow-y-auto py-2">
          {lines.map((line, index) => (
            <button
              key={`${line.time}-${index}`}
              type="button"
              onClick={() => getEngine().seek(line.time)}
              className={cn(
                "block w-full text-left text-lg leading-snug",
                index === current ? "font-semibold text-ink" : "text-dim",
              )}
            >
              {line.text}
            </button>
          ))}
        </div>
      )}
      <button
        type="button"
        className="press mt-3 h-11 self-start rounded-full bg-chip px-4 text-sm font-semibold"
        onClick={() => {
          if (editing) patchTrack(track.id, { lyrics: text });
          setEditing((value) => !value);
        }}
      >
        {editing ? "Done" : "Edit lyrics"}
      </button>
    </div>
  );
}

function SectionsPane({ track, position }: { track: Track; position: number }) {
  const patchTrack = useHalve((state) => state.patchTrack);
  const repeat = useHalve((state) => state.repeat);
  const sorted = [...track.sections].sort((a, b) => a.time - b.time);

  function save(next: Section[]) {
    patchTrack(track.id, { sections: next });
  }

  return (
    <div className="space-y-2 px-5 py-2">
      <button
        type="button"
        className="press h-11 rounded-full bg-brand px-4 text-sm font-semibold text-onbrand"
        onClick={() => {
          const time = getEngine().position();
          save([...track.sections, { id: crypto.randomUUID(), time, label: "Section" }]);
        }}
      >
        Mark section here
      </button>
      {sorted.length === 0 && <p className="py-6 text-sm text-soft">No sections yet. Mark the playhead to jump back later.</p>}
      {sorted.map((section) => (
        <div key={section.id} className="flex items-center gap-2 rounded-2xl bg-chip px-3 py-2">
          <button type="button" className="w-14 shrink-0 text-left text-sm text-soft" onClick={() => getEngine().seek(section.time)}>
            {formatTime(section.time)}
          </button>
          <input
            value={section.label}
            aria-label="Section name"
            onChange={(event) =>
              save(track.sections.map((item) => (item.id === section.id ? { ...item, label: event.target.value } : item)))
            }
            className="min-w-0 flex-1 bg-transparent text-base text-ink outline-none"
          />
          <button
            type="button"
            className={cn("text-sm font-semibold", repeat === "section" && position >= section.time ? "text-brand" : "text-soft")}
            onClick={() => {
              useHalve.setState({ repeat: "section" });
              getEngine().seek(section.time);
            }}
          >
            Loop
          </button>
          <button
            type="button"
            aria-label={`Remove ${section.label}`}
            className="grid size-10 place-items-center text-dim"
            onClick={() => save(track.sections.filter((item) => item.id !== section.id))}
          >
            ×
          </button>
        </div>
      ))}
    </div>
  );
}

function ChordsPane({ track, position }: { track: Track; position: number }) {
  const patchTrack = useHalve((state) => state.patchTrack);
  const [name, setName] = useState("D");
  const sorted = [...track.chords].sort((a, b) => a.time - b.time);
  let current: ChordMark | undefined;
  for (const chord of sorted) if (chord.time <= position + 0.05) current = chord;

  function save(next: ChordMark[]) {
    patchTrack(track.id, { chords: next });
  }

  return (
    <div className="px-5 py-2">
      <p className="text-center text-6xl font-semibold tracking-tight">{current?.name || "—"}</p>
      <p className="mt-1 text-center text-sm text-soft">{current ? formatTime(current.time) : "No chord at the playhead"}</p>
      <form
        className="mt-5 flex gap-2"
        onSubmit={(event) => {
          event.preventDefault();
          const chord = name.trim();
          if (!chord) return;
          save([...track.chords, { id: crypto.randomUUID(), time: getEngine().position(), name: chord.slice(0, 8) }]);
        }}
      >
        <input
          value={name}
          onChange={(event) => setName(event.target.value)}
          aria-label="Chord name"
          className="h-12 min-w-0 flex-1 rounded-2xl bg-chip px-4 text-base outline-none"
        />
        <button type="submit" className="press h-12 rounded-full bg-brand px-4 font-semibold text-onbrand">
          Mark
        </button>
      </form>
      <div className="mt-4 space-y-2">
        {sorted.map((chord) => (
          <div key={chord.id} className="flex items-center gap-2">
            <button type="button" className="w-14 text-left text-sm text-soft" onClick={() => getEngine().seek(chord.time)}>
              {formatTime(chord.time)}
            </button>
            <input
              value={chord.name}
              aria-label="Chord"
              onChange={(event) =>
                save(track.chords.map((item) => (item.id === chord.id ? { ...item, name: event.target.value.slice(0, 8) } : item)))
              }
              className="h-11 min-w-0 flex-1 rounded-xl bg-chip px-3 outline-none"
            />
            <button
              type="button"
              aria-label="Remove chord"
              className="grid size-11 place-items-center text-dim"
              onClick={() => save(track.chords.filter((item) => item.id !== chord.id))}
            >
              ×
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}

export function PlayerView({ snap }: { snap: Snap }) {
  const track = useHalve((state) => state.tracks.find((item) => item.id === state.activeTrackId) ?? null);
  const repeat = useHalve((state) => state.repeat);
  const metronome = useHalve((state) => state.settings.metronome);
  const patchSettings = useHalve((state) => state.patchSettings);
  const practice = useHalve((state) => (track ? state.practice[track.id] : undefined));
  const [tool, setTool] = useState<Tool>("mix");
  if (!track) return null;

  const duration = snap.trackId === track.id && snap.duration > 0 ? snap.duration : track.duration;
  const position = snap.trackId === track.id ? snap.position : 0;
  const playing = snap.trackId === track.id && snap.status === "playing";
  const speed = practice?.speed ?? 1;
  const loading = snap.trackId === track.id && snap.status === "loading";
  const failed = snap.trackId === track.id && snap.status === "error";

  return (
    <div className="absolute inset-0 z-20 flex flex-col bg-canvas">
      <header className="flex items-center gap-2 px-2 pt-3">
        <button
          type="button"
          aria-label="Close player"
          className="press grid size-11 place-items-center"
          onClick={() => useHalve.setState({ playerOpen: false })}
        >
          <ChevronDown className="size-7" />
        </button>
        <div className="size-12 shrink-0 overflow-hidden rounded-lg">
          <Cover track={track} live className="size-full" />
        </div>
        <div className="min-w-0 flex-1">
          <p className="truncate font-semibold">{track.title}</p>
          {speed !== 1 && <p className="text-xs font-semibold text-brand">{speed.toFixed(2)}×</p>}
        </div>
        <button
          type="button"
          aria-label={repeat === "off" ? "Repeat off" : repeat === "one" ? "Repeat song" : "Loop section"}
          className={cn("press grid size-11 place-items-center", repeat !== "off" && "text-brand")}
          onClick={() => {
            const order = ["off", "one", "section"] as const;
            const next = order[(order.indexOf(repeat) + 1) % order.length] ?? "off";
            useHalve.setState({ repeat: next });
          }}
        >
          <Repeat className="size-5" />
        </button>
        <button
          type="button"
          aria-label="Song options"
          className="press grid size-11 place-items-center"
          onClick={() => useHalve.setState({ sheet: "menu", menuTrackId: track.id })}
        >
          <EllipsisVertical className="size-5" />
        </button>
      </header>

      <ChordStrip track={track} position={position} />

      <div className="min-h-0 flex-1 overflow-y-auto">
        {loading && (
          <div className="flex items-center gap-3 px-5 py-8 text-soft">
            <span className="spinner" />
            {track.source === "youtube"
              ? "Opening YouTube…"
              : track.source === "studio"
                ? "Preparing stems…"
                : "Splitting stems…"}
          </div>
        )}
        {failed && (
          <div className="px-5 py-6">
            <p className="text-sm leading-relaxed text-soft">{snap.error}</p>
            <button
              type="button"
              className="press mt-4 h-11 rounded-full bg-brand px-4 font-semibold text-onbrand"
              onClick={() => void playTrackById(track.id)}
            >
              Try again
            </button>
          </div>
        )}
        {!loading && !failed && tool === "mix" && <Mixer track={track} />}
        {!loading && !failed && tool === "lyrics" && <LyricsPane track={track} position={position} />}
        {!loading && !failed && tool === "sections" && <SectionsPane track={track} position={position} />}
        {!loading && !failed && tool === "chords" && <ChordsPane track={track} position={position} />}
        {track.musicalKey && tool === "mix" && !loading && !failed && (
          <p className="px-5 pb-4 text-sm text-dim">
            Key {transposeKey(track.musicalKey, track.source === "youtube" ? 0 : (practice?.semitones ?? 0))} · {track.bpm} BPM
          </p>
        )}
      </div>

      <div className="px-5 pt-2">
        <Slider
          tone="ink"
          min={0}
          max={duration > 0 ? duration : 1}
          step={0.1}
          value={Math.min(position, duration > 0 ? duration : 0)}
          label="Seek"
          onChange={(value) => {
            if (duration > 0) getEngine().seek(value);
          }}
        />
        <div className="flex justify-between text-xs text-soft">
          <span>{formatTime(position)}</span>
          <span>-{formatTime(Math.max(0, duration - position))}</span>
        </div>
      </div>

      <div className="flex items-center justify-between px-4 py-1">
        <button
          type="button"
          aria-label="Metronome"
          aria-pressed={metronome}
          className={cn("press grid size-12 place-items-center", metronome && "text-brand")}
          onClick={() => {
            getEngine().arm();
            patchSettings({ metronome: !metronome });
          }}
        >
          <Timer className="size-6" />
        </button>
        <button type="button" aria-label="Previous" className="press grid size-12 place-items-center" onClick={playPrev}>
          <SkipBack className="size-7 fill-current" />
        </button>
        <button
          type="button"
          aria-label={playing ? "Pause" : "Play"}
          className="press grid size-14 place-items-center"
          onClick={togglePlayback}
        >
          {playing ? <Pause className="size-8 fill-current" /> : <Play className="size-8 fill-current" />}
        </button>
        <button type="button" aria-label="Next" className="press grid size-12 place-items-center" onClick={playNext}>
          <SkipForward className="size-7 fill-current" />
        </button>
        <button
          type="button"
          aria-label="Speed and pitch"
          className="press grid size-12 place-items-center"
          onClick={() => useHalve.setState({ sheet: "pitch" })}
        >
          <Hash className="size-6" />
        </button>
      </div>

      <div className="safe-bottom flex items-center gap-3 px-4">
        <div className="flex flex-1 items-center justify-between rounded-full bg-card p-1.5">
          {TOOLS.map((item) => {
            const Icon = item.icon;
            const on = tool === item.id;
            return (
              <button
                key={item.id}
                type="button"
                aria-label={item.label}
                aria-pressed={on}
                onClick={() => setTool(item.id)}
                className={cn("press grid size-11 flex-1 place-items-center rounded-full", on && "bg-brand text-onbrand")}
              >
                <Icon className="size-5" />
              </button>
            );
          })}
        </div>
        <button
          type="button"
          aria-label="Share"
          className="press grid size-12 place-items-center rounded-full bg-card"
          onClick={() => useHalve.setState({ sheet: "share" })}
        >
          <Share className="size-5" />
        </button>
      </div>
    </div>
  );
}

export function PitchControls() {
  const track = useHalve((state) => state.tracks.find((item) => item.id === state.activeTrackId) ?? null);
  const practice = useHalve((state) => (track ? state.practice[track.id] : undefined));
  const patchTrack = useHalve((state) => state.patchTrack);
  if (!track) return null;
  const speed = practice?.speed ?? 1;
  const semis = practice?.semitones ?? 0;
  const stems = track.source !== "youtube";
  return (
    <div className="space-y-5">
      <div>
        <div className="mb-1 flex justify-between text-sm">
          <span>Speed</span>
          <span className="text-brand">{speed.toFixed(2)}×</span>
        </div>
        <Slider min={0.5} max={1.5} step={0.05} value={speed} label="Speed" onChange={setActiveSpeed} />
        <div className="mt-2 flex gap-2">
          {[0.75, 1, 1.25].map((preset) => (
            <button
              key={preset}
              type="button"
              className="press h-10 flex-1 rounded-full bg-chip text-sm font-semibold"
              onClick={() => setActiveSpeed(preset)}
            >
              {preset === 1 ? "Normal" : `${preset}×`}
            </button>
          ))}
        </div>
      </div>
      {stems ? (
        <div>
          <div className="mb-1 flex justify-between text-sm">
            <span>Pitch</span>
            <span className="text-brand">
              {semis > 0 ? `+${semis}` : semis} {track.musicalKey ? `· ${transposeKey(track.musicalKey, semis)}` : "st"}
            </span>
          </div>
          <Slider min={-6} max={6} step={1} value={semis} label="Pitch in semitones" onChange={setActivePitch} />
          <p className="mt-2 text-sm text-soft">Pitch stays put when you change speed.</p>
        </div>
      ) : (
        <p className="text-sm leading-relaxed text-soft">
          On YouTube, speed changes pitch too. Uploads and studio songs can be slowed without dropping the key.
        </p>
      )}
      <div>
        <div className="mb-1 flex justify-between text-sm">
          <span>Metronome</span>
          <span>{track.bpm} BPM</span>
        </div>
        <Slider
          min={40}
          max={220}
          step={1}
          value={track.bpm}
          label="Metronome tempo"
          onChange={(value) => patchTrack(track.id, { bpm: Math.round(value) })}
        />
      </div>
    </div>
  );
}
