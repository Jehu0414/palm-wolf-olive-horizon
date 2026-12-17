import { useEffect, useRef, useState, type ReactNode } from "react";
import {
  ArrowDown,
  ArrowUp,
  AudioLines,
  Check,
  ChevronLeft,
  EllipsisVertical,
  Link2,
  ListFilter,
  ListMusic,
  Pause,
  Play,
  Plus,
  Search,
  SkipForward,
  Trash2,
  Upload,
  UserRound,
  X,
} from "lucide-react";
import { Cover } from "@/components/cover";
import { PitchControls, PlayerView } from "@/components/player-view";
import { cn } from "@/lib/cn";
import { EMPTY_SNAP, getEngine, type Snap } from "@/lib/engine";
import { idbClear, idbDel, idbPut } from "@/lib/idb";
import {
  errorText,
  filterLabel,
  formatPractice,
  formatTime,
  sortLabel,
  visibleTracks,
  type Track,
} from "@/lib/model";
import { bindEngine, playNext, playPrev, playQueueIndex, playTrackById, togglePlayback } from "@/lib/playback";
import { cancelRecording, startRecording, stopRecording, useRecorder } from "@/lib/recorder";
import { useHalve } from "@/lib/store";
import { fetchVideoMeta } from "@/lib/youtube-meta";
import { parseYouTubeId } from "@/lib/youtube";

const field = "w-full rounded-2xl bg-chip px-4 py-3 text-base text-ink outline-none placeholder:text-dim";

function Splash() {
  return (
    <div className="grid flex-1 place-items-center px-6 text-center">
      <div>
        <p className="text-3xl font-semibold tracking-tight">Halve</p>
        <p className="mt-2 text-soft">Your stems, ready when you are.</p>
      </div>
    </div>
  );
}

function Eq() {
  return (
    <span className="flex h-3 w-3 shrink-0 items-end gap-0.5" aria-hidden>
      <span className="eq-bar h-full w-0.5 bg-brand" />
      <span className="eq-bar h-full w-0.5 bg-brand" />
      <span className="eq-bar h-full w-0.5 bg-brand" />
    </span>
  );
}

function Sheet({
  title,
  children,
  onClose,
}: {
  title: string;
  children: ReactNode;
  onClose: () => void;
}) {
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  return (
    <div className="absolute inset-0 z-30 flex flex-col justify-end bg-stage/75" onClick={onClose} role="presentation">
      <div
        role="dialog"
        aria-label={title}
        className="sheet-panel safe-bottom max-h-[85%] overflow-y-auto rounded-t-3xl bg-card px-5 pt-3"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="mx-auto mb-4 h-1 w-10 rounded-full bg-chip-2" />
        <h2 className="mb-4 text-lg font-semibold">{title}</h2>
        {children}
      </div>
    </div>
  );
}

function Library({ snap }: { snap: Snap }) {
  const tracks = useHalve((state) => state.tracks);
  const query = useHalve((state) => state.query);
  const sourceFilter = useHalve((state) => state.sourceFilter);
  const sortKey = useHalve((state) => state.sortKey);
  const sortDir = useHalve((state) => state.sortDir);
  const searchOpen = useHalve((state) => state.searchOpen);
  const activeTrackId = useHalve((state) => state.activeTrackId);
  const list = visibleTracks({ tracks, query, sourceFilter, sortKey, sortDir });
  const totalForFilter = visibleTracks({ tracks, query: "", sourceFilter, sortKey, sortDir }).length;

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <header className="px-5 pt-6">
        <div className="flex items-center justify-between">
          <h1 className="text-4xl font-bold tracking-tight">Play</h1>
          <button
            type="button"
            aria-label={searchOpen ? "Close search" : "Search"}
            className="press grid size-11 place-items-center"
            onClick={() => useHalve.setState({ searchOpen: !searchOpen, query: searchOpen ? "" : query })}
          >
            {searchOpen ? <X className="size-6" /> : <Search className="size-6" />}
          </button>
        </div>
        {searchOpen && (
          <input
            autoFocus
            value={query}
            onChange={(event) => useHalve.setState({ query: event.target.value })}
            placeholder="Search songs"
            aria-label="Search songs"
            className={`mt-3 ${field}`}
          />
        )}
        <div className="mt-5 flex gap-3">
          <button
            type="button"
            className="press flex h-14 flex-1 items-center justify-center gap-3 rounded-2xl bg-chip text-base font-semibold"
            onClick={() => useHalve.setState({ sheet: "record" })}
          >
            <span className="size-4 rounded-full bg-rec" />
            Record
          </button>
          <button
            type="button"
            className="press flex h-14 flex-1 items-center justify-center gap-3 rounded-2xl bg-chip text-base font-semibold"
            onClick={() => useHalve.setState({ sheet: "add" })}
          >
            <Plus className="size-5" />
            Add
          </button>
        </div>
        <div className="mt-5 flex items-center justify-between pb-2">
          <button
            type="button"
            className="press flex h-11 items-center gap-2 text-sm font-semibold"
            onClick={() => useHalve.setState({ sheet: "filter" })}
          >
            <ListFilter className="size-4" />
            {filterLabel(sourceFilter)} ({query ? list.length : totalForFilter})
          </button>
          <button
            type="button"
            className="press flex h-11 items-center gap-1 text-sm text-soft"
            onClick={() => useHalve.setState({ sheet: "sort" })}
          >
            {sortLabel(sortKey)}
            {sortDir === "desc" ? <ArrowDown className="size-4" /> : <ArrowUp className="size-4" />}
          </button>
        </div>
      </header>
      <div className="min-h-0 flex-1 overflow-y-auto pb-2">
        {list.length === 0 && (
          <div className="px-5 py-16 text-center">
            <p className="font-semibold">Nothing in this list</p>
            <p className="mt-2 text-sm text-soft">Add a YouTube link or upload a song to split.</p>
          </div>
        )}
        {list.map((track) => {
          const current = track.id === activeTrackId;
          const playing = current && snap.status === "playing";
          return (
            <div key={track.id} className="flex items-center gap-1 px-3 py-1.5">
              <button
                type="button"
                className="press flex min-w-0 flex-1 items-center gap-3 rounded-xl px-2 py-1 text-left"
                onClick={() => void playTrackById(track.id)}
              >
                <span className="size-12 shrink-0 overflow-hidden rounded-lg">
                  <Cover track={track} className="size-full" />
                </span>
                <span className="min-w-0">
                  <span className={cn("flex min-w-0 items-center gap-2 font-semibold", current && "text-brand")}>
                    {playing && <Eq />}
                    <span className="truncate">{track.title}</span>
                  </span>
                  <span className="block truncate text-sm text-soft">{track.artist}</span>
                </span>
              </button>
              <button
                type="button"
                aria-label={`Options for ${track.title}`}
                className="press grid size-11 shrink-0 place-items-center text-soft"
                onClick={() => useHalve.setState({ sheet: "menu", menuTrackId: track.id })}
              >
                <EllipsisVertical className="size-5" />
              </button>
            </div>
          );
        })}
      </div>
    </div>
  );
}

function Setlists() {
  const setlists = useHalve((state) => state.setlists);
  const tracks = useHalve((state) => state.tracks);
  const openId = useHalve((state) => state.setlistOpenId);
  const [name, setName] = useState("");
  const open = setlists.find((list) => list.id === openId) ?? null;

  if (open) {
    const songs = open.trackIds
      .map((id) => tracks.find((track) => track.id === id))
      .filter((track): track is Track => Boolean(track));
    return (
      <div className="flex min-h-0 flex-1 flex-col">
        <header className="flex items-center gap-1 px-2 pt-4">
          <button
            type="button"
            aria-label="Back"
            className="press grid size-11 place-items-center"
            onClick={() => useHalve.setState({ setlistOpenId: null })}
          >
            <ChevronLeft className="size-6" />
          </button>
          <h1 className="min-w-0 flex-1 truncate text-2xl font-bold">{open.name}</h1>
        </header>
        <div className="flex gap-2 px-5 py-3">
          <button
            type="button"
            disabled={songs.length === 0}
            className="press h-11 flex-1 rounded-full bg-brand font-semibold text-onbrand disabled:opacity-40"
            onClick={() => {
              const first = songs[0];
              if (first) void playTrackById(first.id, songs.map((song) => song.id));
            }}
          >
            Play
          </button>
          <button
            type="button"
            className="press h-11 flex-1 rounded-full bg-chip font-semibold"
            onClick={() => useHalve.setState({ sheet: "fill-setlist" })}
          >
            Add songs
          </button>
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto px-3 pb-4">
          {songs.length === 0 && <p className="px-2 py-8 text-sm text-soft">This setlist is empty.</p>}
          {songs.map((track, index) => (
            <div key={track.id} className="flex items-center gap-2 px-2 py-2">
              <button type="button" className="min-w-0 flex-1 truncate text-left font-medium" onClick={() => void playTrackById(track.id, songs.map((song) => song.id))}>
                {track.title}
              </button>
              <button type="button" aria-label="Move up" className="grid size-10 place-items-center text-soft" onClick={() => useHalve.getState().moveInSetlist(open.id, track.id, -1)} disabled={index === 0}>
                <ArrowUp className="size-4" />
              </button>
              <button type="button" aria-label="Move down" className="grid size-10 place-items-center text-soft" onClick={() => useHalve.getState().moveInSetlist(open.id, track.id, 1)} disabled={index === songs.length - 1}>
                <ArrowDown className="size-4" />
              </button>
              <button type="button" aria-label={`Remove ${track.title}`} className="grid size-10 place-items-center text-dim" onClick={() => useHalve.getState().toggleInSetlist(open.id, track.id)}>
                <X className="size-4" />
              </button>
            </div>
          ))}
          <button type="button" className="press mt-4 px-2 text-sm text-rec" onClick={() => useHalve.getState().deleteSetlist(open.id)}>
            Delete setlist
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <header className="px-5 pt-6">
        <h1 className="text-4xl font-bold tracking-tight">Setlists</h1>
        <form
          className="mt-5 flex gap-2"
          onSubmit={(event) => {
            event.preventDefault();
            const id = useHalve.getState().createSetlist(name);
            setName("");
            useHalve.setState({ setlistOpenId: id });
          }}
        >
          <input value={name} onChange={(event) => setName(event.target.value)} placeholder="New setlist" aria-label="New setlist name" className={field} />
          <button type="submit" aria-label="Create setlist" className="press grid size-12 shrink-0 place-items-center rounded-full bg-brand text-onbrand">
            <Plus className="size-5" />
          </button>
        </form>
      </header>
      <div className="min-h-0 flex-1 overflow-y-auto px-5 py-4">
        {setlists.length === 0 && <p className="py-10 text-sm text-soft">Group songs for a service, a practice, or a set.</p>}
        <div className="space-y-3">
          {setlists.map((list) => (
            <button
              key={list.id}
              type="button"
              className="press flex w-full items-center justify-between rounded-2xl bg-chip px-4 py-4 text-left"
              onClick={() => useHalve.setState({ setlistOpenId: list.id })}
            >
              <span>
                <span className="block font-semibold">{list.name}</span>
                <span className="text-sm text-soft">{list.trackIds.length} songs</span>
              </span>
              <ListMusic className="size-5 text-soft" />
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}

function Profile() {
  const settings = useHalve((state) => state.settings);
  const tracks = useHalve((state) => state.tracks);
  const setlists = useHalve((state) => state.setlists);
  const seconds = useHalve((state) => state.secondsPlayed);
  const patchSettings = useHalve((state) => state.patchSettings);
  return (
    <div className="min-h-0 flex-1 overflow-y-auto px-5 pt-6 pb-6">
      <h1 className="text-4xl font-bold tracking-tight">Profile</h1>
      <div className="mt-6 flex items-center gap-4">
        <div className="grid size-16 place-items-center rounded-full bg-brand text-2xl font-semibold text-onbrand">
          {(settings.name.trim() || "L").slice(0, 1).toUpperCase()}
        </div>
        <div className="min-w-0 flex-1">
          <label className="text-xs font-semibold tracking-wide text-dim uppercase" htmlFor="display-name">
            Display name
          </label>
          <input
            id="display-name"
            value={settings.name}
            maxLength={32}
            onChange={(event) => patchSettings({ name: event.target.value })}
            onBlur={() => {
              if (!settings.name.trim()) patchSettings({ name: "Listener" });
            }}
            className="mt-1 w-full bg-transparent text-xl font-semibold outline-none"
          />
        </div>
      </div>
      <dl className="mt-8 grid grid-cols-3 gap-2 text-center">
        {[
          [String(tracks.length), "Songs"],
          [String(setlists.length), "Setlists"],
          [formatPractice(seconds), "Played"],
        ].map(([value, label]) => (
          <div key={label} className="rounded-2xl bg-chip px-2 py-4">
            <dt className="text-xs text-soft">{label}</dt>
            <dd className="mt-1 text-sm font-semibold">{value}</dd>
          </div>
        ))}
      </dl>
      <div className="mt-8 space-y-3 text-sm leading-relaxed text-soft">
        <p className="font-semibold text-ink">How Halve splits a song</p>
        <p>Studio songs are real separate vocals, drums, bass, and other. Move a fader and that part follows.</p>
        <p>Uploads and recordings are split into bands. With every fader up, you hear the original.</p>
        <p>YouTube plays the real video. Use speed, loop, the metronome, lyrics, and sections while you practice.</p>
      </div>
      <div className="mt-8 flex flex-col gap-3">
        <button type="button" className="press h-12 rounded-full bg-chip font-semibold" onClick={() => useHalve.getState().restoreStudio()}>
          Restore studio songs
        </button>
        <button type="button" className="press h-12 rounded-full bg-chip font-semibold text-rec" onClick={() => useHalve.setState({ sheet: "reset" })}>
          Reset library
        </button>
      </div>
    </div>
  );
}

function AddSheet() {
  const [url, setUrl] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);
  const showToast = useHalve((state) => state.showToast);

  async function addYouTube() {
    const id = parseYouTubeId(url);
    if (!id) {
      setError("Paste a YouTube link, like youtube.com/watch?v=… or youtu.be/…");
      return;
    }
    const existing = useHalve.getState().tracks.find((track) => track.youtubeId === id);
    if (existing) {
      useHalve.setState({ sheet: null });
      showToast("Already in your library");
      void playTrackById(existing.id);
      return;
    }
    const trackId = crypto.randomUUID();
    useHalve.getState().addTrack({
      id: trackId,
      title: "YouTube video",
      artist: "YouTube",
      source: "youtube",
      youtubeId: id,
      thumbnail: `https://i.ytimg.com/vi/${id}/hqdefault.jpg`,
      addedAt: Date.now(),
      duration: 0,
      bpm: 96,
      musicalKey: "",
      lyrics: "",
      sections: [],
      chords: [],
      cover: "a",
    });
    useHalve.setState({ sheet: null });
    showToast("Added to your library");
    void playTrackById(trackId);
    try {
      const meta = await fetchVideoMeta({ data: { url } });
      if (meta.ok) {
        useHalve.getState().patchTrack(trackId, {
          title: meta.title,
          artist: meta.author,
          thumbnail: meta.thumbnail,
        });
      }
    } catch {
      /* The player can still read the title from YouTube. */
    }
  }

  async function onFile(file: File | undefined) {
    if (!file) return;
    if (file.size > 45 * 1024 * 1024) {
      setError("That file is over 45 MB. Try a shorter clip.");
      return;
    }
    if (file.size < 800) {
      setError("That file looks empty.");
      return;
    }
    setBusy(true);
    setError("");
    try {
      const id = crypto.randomUUID();
      await idbPut(id, file);
      const title = file.name.replace(/\.[^.]+$/, "").replace(/[_]+/g, " ").trim() || "Uploaded song";
      useHalve.getState().addTrack({
        id,
        title: title.slice(0, 120),
        artist: "Upload",
        source: "upload",
        addedAt: Date.now(),
        duration: 0,
        bpm: 100,
        musicalKey: "",
        lyrics: "",
        sections: [],
        chords: [],
        cover: "b",
      });
      useHalve.setState({ sheet: null });
      showToast("Added to your library");
      void playTrackById(id);
    } catch (caught) {
      setError(errorText(caught, "Couldn't save that file on this device."));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-4 pb-2">
      <form
        className="space-y-3"
        onSubmit={(event) => {
          event.preventDefault();
          void addYouTube();
        }}
      >
        <label className="block text-sm text-soft" htmlFor="yt-url">
          YouTube link
        </label>
        <input
          id="yt-url"
          value={url}
          onChange={(event) => {
            setUrl(event.target.value);
            setError("");
          }}
          inputMode="url"
          autoCapitalize="off"
          autoCorrect="off"
          spellCheck={false}
          placeholder="https://youtu.be/…"
          className={field}
        />
        {error && (
          <p role="alert" className="text-sm text-rec">
            {error}
          </p>
        )}
        <div className="flex gap-2">
          <button
            type="button"
            className="press grid size-12 place-items-center rounded-full bg-chip"
            aria-label="Paste link"
            onClick={() => {
              void navigator.clipboard
                .readText()
                .then((text) => {
                  setUrl(text);
                  setError("");
                })
                .catch(() => setError("Clipboard is blocked. Long-press the field and paste."));
            }}
          >
            <Link2 className="size-5" />
          </button>
          <button type="submit" className="press h-12 flex-1 rounded-full bg-brand font-semibold text-onbrand">
            Add link
          </button>
        </div>
      </form>
      <div className="flex items-center gap-3 text-xs tracking-wide text-dim uppercase">
        <span className="h-px flex-1 bg-line" />
        or
        <span className="h-px flex-1 bg-line" />
      </div>
      <button
        type="button"
        disabled={busy}
        className="press flex h-12 w-full items-center justify-center gap-2 rounded-full bg-chip font-semibold disabled:opacity-50"
        onClick={() => fileRef.current?.click()}
      >
        <Upload className="size-5" />
        {busy ? "Saving…" : "Upload audio"}
      </button>
      <input
        ref={fileRef}
        type="file"
        accept="audio/*,.mp3,.wav,.m4a,.aac,.ogg,.flac,.webm"
        className="hidden"
        onChange={(event) => {
          const file = event.target.files?.[0];
          event.target.value = "";
          void onFile(file);
        }}
      />
      <p className="text-sm leading-relaxed text-dim">
        A valid YouTube link is added right away and plays in Halve. Uploads get stem faders.
      </p>
    </div>
  );
}

function RecordSheet() {
  const rec = useRecorder();
  const active = useHalve((state) => state.tracks.find((track) => track.id === state.activeTrackId) ?? null);
  const showToast = useHalve((state) => state.showToast);
  const [playAlong, setPlayAlong] = useState(Boolean(active));
  const [busy, setBusy] = useState(false);

  async function toggle() {
    if (rec.state === "recording") {
      setBusy(true);
      try {
        const take = await stopRecording();
        if (!take || take.blob.size < 400) {
          showToast("That recording was empty.");
          return;
        }
        const id = crypto.randomUUID();
        await idbPut(id, take.blob);
        useHalve.getState().addTrack({
          id,
          title: `Take ${new Date().toLocaleTimeString([], { hour: "numeric", minute: "2-digit" })}`,
          artist: useHalve.getState().settings.name || "Recording",
          source: "recording",
          addedAt: Date.now(),
          duration: take.seconds,
          bpm: active?.bpm ?? 100,
          musicalKey: "",
          lyrics: "",
          sections: [],
          chords: [],
          cover: "c",
        });
        useHalve.setState({ sheet: null });
        showToast("Recording saved");
        void playTrackById(id);
      } catch (caught) {
        showToast(errorText(caught, "Couldn't save the recording."));
      } finally {
        setBusy(false);
      }
      return;
    }
    if (playAlong && active) {
      const snap = getEngine().getSnap();
      if (snap.trackId !== active.id || snap.status !== "playing") void playQueueIndex(active.id);
    }
    await startRecording();
  }

  return (
    <div className="pb-2">
      <p className="text-sm leading-relaxed text-soft">Use headphones so the backing track doesn't leak into the take.</p>
      {active && (
        <button
          type="button"
          aria-pressed={playAlong}
          onClick={() => setPlayAlong((value) => !value)}
          className={cn("press mt-4 flex h-12 w-full items-center justify-between rounded-2xl bg-chip px-4", playAlong && "ring-2 ring-brand")}
        >
          <span className="truncate text-sm">Play along with {active.title}</span>
          <span className={cn("grid size-6 place-items-center rounded-full", playAlong ? "bg-brand text-onbrand" : "bg-chip-2")}>
            {playAlong && <Check className="size-4" />}
          </span>
        </button>
      )}
      <div className="mt-6 h-2 overflow-hidden rounded-full bg-chip-2">
        <div className="h-full bg-brand" style={{ width: `${Math.round(rec.level * 100)}%` }} />
      </div>
      <p className="mt-3 text-center text-sm text-soft">{rec.state === "recording" ? formatTime(rec.seconds) : "Ready"}</p>
      {rec.error && (
        <p role="alert" className="mt-3 text-center text-sm text-rec">
          {rec.error}
        </p>
      )}
      <div className="mt-5 flex justify-center">
        <button
          type="button"
          disabled={busy}
          aria-label={rec.state === "recording" ? "Stop recording" : "Start recording"}
          className={cn("press grid size-24 place-items-center rounded-full", rec.state === "recording" ? "bg-rec" : "bg-chip")}
          onClick={() => void toggle()}
        >
          {rec.state === "recording" ? <span className="size-7 rounded-md bg-ink" /> : <span className="size-8 rounded-full bg-rec" />}
        </button>
      </div>
    </div>
  );
}

function ShareSheet() {
  const track = useHalve((state) => state.tracks.find((item) => item.id === state.activeTrackId) ?? null);
  const showToast = useHalve((state) => state.showToast);
  const [busy, setBusy] = useState(false);
  if (!track) return <p className="pb-4 text-sm text-soft">Nothing is selected.</p>;

  async function copy(text: string) {
    try {
      await navigator.clipboard.writeText(text);
      showToast("Copied");
    } catch {
      showToast("Couldn't copy from this browser.");
    }
  }

  return (
    <div className="space-y-3 pb-2">
      <button type="button" className="press h-12 w-full rounded-full bg-chip font-semibold" onClick={() => void copy(`${track.title} — ${track.artist}`)}>
        Copy title
      </button>
      {track.youtubeId && (
        <button
          type="button"
          className="press h-12 w-full rounded-full bg-chip font-semibold"
          onClick={() => void copy(`https://youtu.be/${track.youtubeId}`)}
        >
          Copy YouTube link
        </button>
      )}
      {track.source !== "youtube" && (
        <button
          type="button"
          disabled={busy}
          className="press h-12 w-full rounded-full bg-brand font-semibold text-onbrand disabled:opacity-50"
          onClick={() => {
            setBusy(true);
            void getEngine()
              .exportWav()
              .then((blob) => {
                const link = document.createElement("a");
                const safe = track.title.replace(/[^\w\s-]+/g, "").trim() || "mix";
                link.href = URL.createObjectURL(blob);
                link.download = `${safe}.wav`;
                link.click();
                URL.revokeObjectURL(link.href);
                showToast("Mix downloaded");
              })
              .catch((caught: unknown) => showToast(errorText(caught, "Couldn't export that mix.")))
              .finally(() => setBusy(false));
          }}
        >
          {busy ? "Rendering mix…" : "Download stem mix"}
        </button>
      )}
      {"share" in navigator && (
        <button
          type="button"
          className="press h-12 w-full rounded-full bg-chip font-semibold"
          onClick={() => {
            const url = track.youtubeId ? `https://youtu.be/${track.youtubeId}` : undefined;
            void navigator.share({ title: track.title, text: `${track.title} — ${track.artist}`, url }).catch(() => undefined);
          }}
        >
          Share…
        </button>
      )}
    </div>
  );
}

function Sheets() {
  const sheet = useHalve((state) => state.sheet);
  const tracks = useHalve((state) => state.tracks);
  const menuTrack = useHalve((state) => state.tracks.find((track) => track.id === state.menuTrackId) ?? null);
  const setlists = useHalve((state) => state.setlists);
  const setlistOpenId = useHalve((state) => state.setlistOpenId);
  const sourceFilter = useHalve((state) => state.sourceFilter);
  const sortKey = useHalve((state) => state.sortKey);
  const close = () => useHalve.setState({ sheet: null });
  if (!sheet) return null;

  if (sheet === "add") {
    return (
      <Sheet title="Add" onClose={close}>
        <AddSheet />
      </Sheet>
    );
  }
  if (sheet === "record") {
    return (
      <Sheet title="Record" onClose={close}>
        <RecordSheet />
      </Sheet>
    );
  }
  if (sheet === "filter") {
    const filters = ["all", "studio", "youtube", "upload", "recording"] as const;
    return (
      <Sheet title="Show" onClose={close}>
        <div className="space-y-2 pb-2">
          {filters.map((filter) => {
            const count = filter === "all" ? tracks.length : tracks.filter((track) => track.source === filter).length;
            return (
              <button
                key={filter}
                type="button"
                className={cn("press flex h-12 w-full items-center justify-between rounded-2xl px-4", sourceFilter === filter ? "bg-brand text-onbrand" : "bg-chip")}
                onClick={() => useHalve.setState({ sourceFilter: filter, sheet: null })}
              >
                <span>{filterLabel(filter)}</span>
                <span>{count}</span>
              </button>
            );
          })}
        </div>
      </Sheet>
    );
  }
  if (sheet === "sort") {
    const keys = ["added", "title", "artist"] as const;
    return (
      <Sheet title="Sort" onClose={close}>
        <div className="space-y-2 pb-2">
          {keys.map((key) => (
            <button
              key={key}
              type="button"
              className={cn("press flex h-12 w-full items-center justify-between rounded-2xl px-4", sortKey === key ? "bg-brand text-onbrand" : "bg-chip")}
              onClick={() => {
                const state = useHalve.getState();
                if (state.sortKey === key) {
                  useHalve.setState({ sortDir: state.sortDir === "asc" ? "desc" : "asc", sheet: null });
                } else {
                  useHalve.setState({ sortKey: key, sortDir: key === "added" ? "desc" : "asc", sheet: null });
                }
              }}
            >
              <span>{sortLabel(key)}</span>
              {sortKey === key && (useHalve.getState().sortDir === "desc" ? <ArrowDown className="size-4" /> : <ArrowUp className="size-4" />)}
            </button>
          ))}
        </div>
      </Sheet>
    );
  }
  if (sheet === "menu" && menuTrack) {
    return (
      <Sheet title={menuTrack.title} onClose={close}>
        <div className="space-y-2 pb-2">
          <button type="button" className="press h-12 w-full rounded-full bg-brand font-semibold text-onbrand" onClick={() => void playTrackById(menuTrack.id)}>
            Play
          </button>
          <button type="button" className="press h-12 w-full rounded-full bg-chip font-semibold" onClick={() => useHalve.setState({ sheet: "setlist-pick" })}>
            Add to setlist
          </button>
          <button type="button" className="press h-12 w-full rounded-full bg-chip font-semibold" onClick={() => useHalve.setState({ sheet: "rename" })}>
            Rename
          </button>
          <button type="button" className="press h-12 w-full rounded-full bg-chip font-semibold text-rec" onClick={() => useHalve.setState({ sheet: "delete" })}>
            Remove
          </button>
        </div>
      </Sheet>
    );
  }
  if (sheet === "rename" && menuTrack) {
    return (
      <Sheet title="Rename" onClose={close}>
        <RenameForm track={menuTrack} onDone={close} />
      </Sheet>
    );
  }
  if (sheet === "delete" && menuTrack) {
    return (
      <Sheet title="Remove song" onClose={close}>
        <p className="text-sm leading-relaxed text-soft">
          Remove {menuTrack.title} from this device?
          {menuTrack.source === "studio" ? " You can restore studio songs from Profile." : ""}
        </p>
        <button
          type="button"
          className="press mt-4 flex h-12 w-full items-center justify-center gap-2 rounded-full bg-rec font-semibold"
          onClick={() => {
            if (getEngine().getSnap().trackId === menuTrack.id) getEngine().stop();
            useHalve.getState().deleteTrack(menuTrack.id);
            if (menuTrack.source === "upload" || menuTrack.source === "recording") void idbDel(menuTrack.id);
            useHalve.getState().showToast("Removed");
          }}
        >
          <Trash2 className="size-4" />
          Remove
        </button>
      </Sheet>
    );
  }
  if (sheet === "setlist-pick" && menuTrack) {
    return (
      <Sheet title="Setlists" onClose={close}>
        <div className="space-y-2 pb-2">
          {setlists.length === 0 && <p className="text-sm text-soft">Create a setlist first.</p>}
          {setlists.map((list) => {
            const on = list.trackIds.includes(menuTrack.id);
            return (
              <button
                key={list.id}
                type="button"
                className="press flex h-12 w-full items-center justify-between rounded-2xl bg-chip px-4"
                onClick={() => useHalve.getState().toggleInSetlist(list.id, menuTrack.id)}
              >
                <span className="truncate">{list.name}</span>
                {on && <Check className="size-4 text-brand" />}
              </button>
            );
          })}
        </div>
      </Sheet>
    );
  }
  if (sheet === "fill-setlist" && setlistOpenId) {
    return (
      <Sheet title="Add songs" onClose={close}>
        <div className="space-y-2 pb-2">
          {tracks.map((track) => {
            const list = setlists.find((item) => item.id === setlistOpenId);
            const on = list?.trackIds.includes(track.id);
            return (
              <button
                key={track.id}
                type="button"
                className="press flex h-12 w-full items-center justify-between rounded-2xl bg-chip px-4 text-left"
                onClick={() => useHalve.getState().toggleInSetlist(setlistOpenId, track.id)}
              >
                <span className="truncate">{track.title}</span>
                {on && <Check className="size-4 text-brand" />}
              </button>
            );
          })}
        </div>
      </Sheet>
    );
  }
  if (sheet === "pitch") {
    return (
      <Sheet title="Practice" onClose={close}>
        <div className="pb-4">
          <PitchControls />
        </div>
      </Sheet>
    );
  }
  if (sheet === "share") {
    return (
      <Sheet title="Share" onClose={close}>
        <ShareSheet />
      </Sheet>
    );
  }
  if (sheet === "reset") {
    return (
      <Sheet title="Reset library" onClose={close}>
        <p className="text-sm leading-relaxed text-soft">This clears YouTube songs, uploads, recordings, and setlists on this device. Studio songs come back.</p>
        <button
          type="button"
          className="press mt-4 h-12 w-full rounded-full bg-rec font-semibold"
          onClick={() => {
            getEngine().stop();
            void idbClear().catch(() => undefined);
            useHalve.getState().resetToSeed();
            useHalve.getState().showToast("Library reset");
          }}
        >
          Reset
        </button>
      </Sheet>
    );
  }
  return null;
}

function RenameForm({ track, onDone }: { track: Track; onDone: () => void }) {
  const [title, setTitle] = useState(track.title);
  const [artist, setArtist] = useState(track.artist);
  return (
    <form
      className="space-y-3 pb-2"
      onSubmit={(event) => {
        event.preventDefault();
        useHalve.getState().patchTrack(track.id, {
          title: title.trim() || track.title,
          artist: artist.trim() || track.artist,
        });
        onDone();
      }}
    >
      <input value={title} onChange={(event) => setTitle(event.target.value)} aria-label="Title" className={field} />
      <input value={artist} onChange={(event) => setArtist(event.target.value)} aria-label="Artist" className={field} />
      <button type="submit" className="press h-12 w-full rounded-full bg-brand font-semibold text-onbrand">
        Save
      </button>
    </form>
  );
}

function MiniPlayer({ snap }: { snap: Snap }) {
  const track = useHalve((state) => state.tracks.find((item) => item.id === state.activeTrackId) ?? null);
  if (!track) return null;
  const playing = snap.trackId === track.id && snap.status === "playing";
  return (
    <div className="px-3 pb-2">
      <div className="flex items-center gap-2 rounded-3xl bg-chip py-2 pr-2 pl-2">
        <button
          type="button"
          className="flex min-w-0 flex-1 items-center gap-3 text-left"
          onClick={() => useHalve.setState({ playerOpen: true })}
        >
          <span className="size-11 shrink-0 overflow-hidden rounded-lg">
            <Cover track={track} live className="size-full" />
          </span>
          <span className="min-w-0">
            <span className="block truncate text-sm font-semibold">{track.title}</span>
            <span className="block truncate text-xs text-soft">{track.artist}</span>
          </span>
        </button>
        <button type="button" aria-label={playing ? "Pause" : "Play"} className="press grid size-11 place-items-center" onClick={togglePlayback}>
          {playing ? <Pause className="size-5 fill-current" /> : <Play className="size-5 fill-current" />}
        </button>
        <button type="button" aria-label="Next" className="press grid size-11 place-items-center" onClick={playNext}>
          <SkipForward className="size-5 fill-current" />
        </button>
      </div>
    </div>
  );
}

function BottomNav() {
  const tab = useHalve((state) => state.tab);
  const seen = useHalve((state) => state.seenProfile);
  const items = [
    { id: "play" as const, label: "Play", icon: AudioLines },
    { id: "setlists" as const, label: "Setlists", icon: ListMusic },
    { id: "profile" as const, label: "Profile", icon: UserRound },
  ];
  return (
    <div className="safe-bottom px-3">
      <nav className="flex rounded-full bg-card p-1.5" aria-label="Primary">
        {items.map((item) => {
          const Icon = item.icon;
          const on = tab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              aria-current={on ? "page" : undefined}
              className={cn("press relative flex flex-1 flex-col items-center gap-1 rounded-full py-2 text-xs", on ? "bg-chip-2 text-ink" : "text-soft")}
              onClick={() =>
                useHalve.setState({
                  tab: item.id,
                  seenProfile: item.id === "profile" ? true : seen,
                  playerOpen: false,
                })
              }
            >
              <Icon className="size-5" />
              {item.label}
              {item.id === "profile" && !seen && <span className="absolute top-2 right-[30%] size-2 rounded-full bg-brand" />}
            </button>
          );
        })}
      </nav>
    </div>
  );
}

function Shell() {
  const tab = useHalve((state) => state.tab);
  const playerOpen = useHalve((state) => state.playerOpen);
  const sheet = useHalve((state) => state.sheet);
  const toast = useHalve((state) => state.toast);
  const [snap, setSnap] = useState<Snap>(EMPTY_SNAP);
  const rec = useRecorder();

  useEffect(() => {
    const engine = getEngine();
    const unbind = bindEngine();
    const unsub = engine.subscribe(setSnap);
    const onKey = (event: KeyboardEvent) => {
      const tag = (event.target as HTMLElement | null)?.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return;
      if (event.key === "Escape") {
        const state = useHalve.getState();
        if (state.sheet) useHalve.setState({ sheet: null });
        else if (state.playerOpen) useHalve.setState({ playerOpen: false });
      } else if (event.key === " " && tag !== "BUTTON" && tag !== "A") {
        event.preventDefault();
        togglePlayback();
      } else if (event.key === "ArrowRight" && tag !== "BUTTON") {
        getEngine().seek(getEngine().position() + 5);
      } else if (event.key === "ArrowLeft" && tag !== "BUTTON") {
        getEngine().seek(Math.max(0, getEngine().position() - 5));
      }
    };
    window.addEventListener("keydown", onKey);
    return () => {
      unbind();
      unsub();
      window.removeEventListener("keydown", onKey);
      cancelRecording();
    };
  }, []);

  useEffect(() => {
    if (!("mediaSession" in navigator)) return;
    const track = useHalve.getState().tracks.find((item) => item.id === useHalve.getState().activeTrackId);
    if (!track) return;
    try {
      navigator.mediaSession.metadata = new MediaMetadata({
        title: track.title,
        artist: track.artist,
        album: "Halve",
        artwork: track.thumbnail ? [{ src: track.thumbnail, sizes: "480x360", type: "image/jpeg" }] : [],
      });
      navigator.mediaSession.playbackState = snap.status === "playing" ? "playing" : "paused";
    } catch {
      /* metadata is optional */
    }
  }, [snap.status, snap.trackId]);

  useEffect(() => {
    if (!("mediaSession" in navigator)) return;
    const set = (action: MediaSessionAction, handler: () => void) => {
      try {
        navigator.mediaSession.setActionHandler(action, handler);
      } catch {
        /* unsupported action */
      }
    };
    set("play", () => togglePlayback());
    set("pause", () => getEngine().pause());
    set("nexttrack", () => playNext());
    set("previoustrack", () => playPrev());
  }, []);

  return (
    <>
      {tab === "play" && <Library snap={snap} />}
      {tab === "setlists" && <Setlists />}
      {tab === "profile" && <Profile />}
      {rec.state === "recording" && sheet !== "record" && !playerOpen && (
        <button
          type="button"
          className="mx-5 mb-2 rounded-full bg-rec px-4 py-2 text-sm font-semibold"
          onClick={() => useHalve.setState({ sheet: "record" })}
        >
          Recording {formatTime(rec.seconds)} — tap to open
        </button>
      )}
      {!playerOpen && <MiniPlayer snap={snap} />}
      {!playerOpen && <BottomNav />}
      {playerOpen && <PlayerView snap={snap} />}
      <Sheets />
      {toast && (
        <div className="pointer-events-none absolute inset-x-0 top-4 z-40 flex justify-center px-6">
          <p className="rounded-full bg-ink px-4 py-2 text-sm font-medium text-canvas">{toast}</p>
        </div>
      )}
    </>
  );
}

export function HalveApp() {
  useEffect(() => {
    let cancel = false;
    void useHalve.persist
      .rehydrate()
      .catch(() => undefined)
      .then(() => {
        if (cancel) return;
        useHalve.getState().ensureSeed();
      });
    return () => {
      cancel = true;
    };
  }, []);

  return (
    <div className="h-dvh bg-stage text-ink">
      <div className="relative mx-auto flex h-full w-full max-w-md flex-col overflow-hidden bg-canvas md:border-x md:border-line">
        <Shell />
      </div>
    </div>
  );
}
