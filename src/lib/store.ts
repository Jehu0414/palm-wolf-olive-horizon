import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import { studioTracks } from "@/lib/catalog";
import {
  defaultSections,
  defaultVols,
  type Mix,
  type Practice,
  type RepeatMode,
  type Setlist,
  type SheetName,
  type SortDir,
  type SortKey,
  type SourceFilter,
  type StemId,
  type Track,
} from "@/lib/model";

type Settings = {
  name: string;
  metronome: boolean;
};

type HalveState = {
  hydrated: boolean;
  seeded: boolean;
  tracks: Track[];
  setlists: Setlist[];
  mixes: Record<string, Mix>;
  practice: Record<string, Practice>;
  secondsPlayed: number;
  activeTrackId: string | null;
  queue: string[];
  solos: StemId[];
  repeat: RepeatMode;
  tab: "play" | "setlists" | "profile";
  playerOpen: boolean;
  searchOpen: boolean;
  query: string;
  sourceFilter: SourceFilter;
  sortKey: SortKey;
  sortDir: SortDir;
  sheet: SheetName;
  menuTrackId: string | null;
  setlistOpenId: string | null;
  seenProfile: boolean;
  toast: string | null;
};

type HalveActions = {
  ensureSeed: () => void;
  showToast: (message: string) => void;
  addTrack: (track: Track) => void;
  patchTrack: (id: string, patch: Partial<Track>) => void;
  deleteTrack: (id: string) => void;
  setDuration: (id: string, duration: number) => void;
  adoptMeta: (id: string, meta: { title: string; artist: string }) => void;
  addPlayed: (seconds: number) => void;
  setVol: (id: string, stem: StemId, value: number) => void;
  toggleMute: (id: string, stem: StemId) => void;
  toggleSolo: (stem: StemId) => void;
  resetMix: (id: string) => void;
  setPractice: (id: string, patch: Partial<Practice>) => void;
  patchSettings: (patch: Partial<Settings>) => void;
  createSetlist: (name: string) => string;
  toggleInSetlist: (setlistId: string, trackId: string) => void;
  moveInSetlist: (setlistId: string, trackId: string, direction: -1 | 1) => void;
  deleteSetlist: (id: string) => void;
  restoreStudio: () => void;
  resetToSeed: () => void;
};

export type HalveStore = HalveState & { settings: Settings } & HalveActions;

let toastTimer = 0;

const seededTracks = studioTracks(1_700_000_000_000);

const initialSettings: Settings = { name: "Listener", metronome: false };

export const useHalve = create<HalveStore>()(
  persist(
    (set, get) => ({
      hydrated: true,
      seeded: true,
      tracks: seededTracks,
      setlists: [],
      mixes: {},
      practice: {},
      secondsPlayed: 0,
      activeTrackId: seededTracks[0]?.id ?? null,
      queue: seededTracks.map((track) => track.id),
      solos: [],
      repeat: "off",
      tab: "play",
      playerOpen: false,
      searchOpen: false,
      query: "",
      sourceFilter: "all",
      sortKey: "added",
      sortDir: "desc",
      sheet: null,
      menuTrackId: null,
      setlistOpenId: null,
      seenProfile: false,
      toast: null,
      settings: initialSettings,
      ensureSeed: () => {
        const state = get();
        if (!state.seeded) {
          const tracks = studioTracks();
          set({
            tracks,
            seeded: true,
            activeTrackId: tracks[0]?.id ?? null,
            queue: tracks.map((track) => track.id),
          });
          return;
        }
        if (state.activeTrackId && !state.tracks.some((track) => track.id === state.activeTrackId)) {
          set({ activeTrackId: state.tracks[0]?.id ?? null });
        }
      },
      showToast: (message) => {
        set({ toast: message });
        window.clearTimeout(toastTimer);
        toastTimer = window.setTimeout(() => set({ toast: null }), 2800);
      },
      addTrack: (track) => set((state) => ({ tracks: [track, ...state.tracks] })),
      patchTrack: (id, patch) =>
        set((state) => ({
          tracks: state.tracks.map((track) => (track.id === id ? { ...track, ...patch } : track)),
        })),
      deleteTrack: (id) => {
        const state = get();
        const tracks = state.tracks.filter((track) => track.id !== id);
        const mixes = { ...state.mixes };
        const practice = { ...state.practice };
        delete mixes[id];
        delete practice[id];
        set({
          tracks,
          mixes,
          practice,
          setlists: state.setlists.map((list) => ({
            ...list,
            trackIds: list.trackIds.filter((trackId) => trackId !== id),
          })),
          queue: state.queue.filter((trackId) => trackId !== id),
          activeTrackId: state.activeTrackId === id ? (tracks[0]?.id ?? null) : state.activeTrackId,
          sheet: null,
          menuTrackId: null,
        });
      },
      setDuration: (id, duration) =>
        set((state) => ({
          tracks: state.tracks.map((track) => {
            if (track.id !== id || !Number.isFinite(duration) || duration <= 0) return track;
            if (Math.abs(track.duration - duration) < 0.25 && track.sections.length) return track;
            const first = track.duration <= 0 && track.sections.length === 0;
            return {
              ...track,
              duration,
              sections: first ? defaultSections(duration) : track.sections,
            };
          }),
        })),
      adoptMeta: (id, meta) =>
        set((state) => ({
          tracks: state.tracks.map((track) => {
            if (track.id !== id) return track;
            return {
              ...track,
              title: track.title === "YouTube video" && meta.title ? meta.title.slice(0, 140) : track.title,
              artist: track.artist === "YouTube" && meta.artist ? meta.artist.slice(0, 80) : track.artist,
            };
          }),
        })),
      addPlayed: (seconds) => set((state) => ({ secondsPlayed: state.secondsPlayed + seconds })),
      setVol: (id, stem, value) =>
        set((state) => {
          const track = state.tracks.find((item) => item.id === id);
          const prev = state.mixes[id] ?? { vols: defaultVols(track?.source ?? "upload"), muted: [] };
          return {
            mixes: {
              ...state.mixes,
              [id]: { ...prev, vols: { ...prev.vols, [stem]: value } },
            },
          };
        }),
      toggleMute: (id, stem) =>
        set((state) => {
          const track = state.tracks.find((item) => item.id === id);
          const prev = state.mixes[id] ?? { vols: defaultVols(track?.source ?? "upload"), muted: [] as StemId[] };
          const muted = prev.muted.includes(stem) ? prev.muted.filter((item) => item !== stem) : [...prev.muted, stem];
          return { mixes: { ...state.mixes, [id]: { ...prev, muted } } };
        }),
      toggleSolo: (stem) =>
        set((state) => ({
          solos: state.solos.includes(stem) ? state.solos.filter((item) => item !== stem) : [...state.solos, stem],
        })),
      resetMix: (id) =>
        set((state) => {
          const mixes = { ...state.mixes };
          delete mixes[id];
          return { mixes, solos: [] };
        }),
      setPractice: (id, patch) =>
        set((state) => {
          const prev = state.practice[id] ?? { speed: 1, semitones: 0 };
          return {
            practice: {
              ...state.practice,
              [id]: { ...prev, ...patch },
            },
          };
        }),
      patchSettings: (patch) => set((state) => ({ settings: { ...state.settings, ...patch } })),
      createSetlist: (name) => {
        const id = crypto.randomUUID();
        const item: Setlist = {
          id,
          name: name.trim() || "New setlist",
          trackIds: [],
          createdAt: Date.now(),
        };
        set((state) => ({ setlists: [item, ...state.setlists] }));
        return id;
      },
      toggleInSetlist: (setlistId, trackId) =>
        set((state) => ({
          setlists: state.setlists.map((list) => {
            if (list.id !== setlistId) return list;
            const has = list.trackIds.includes(trackId);
            return {
              ...list,
              trackIds: has ? list.trackIds.filter((id) => id !== trackId) : [...list.trackIds, trackId],
            };
          }),
        })),
      moveInSetlist: (setlistId, trackId, direction) =>
        set((state) => ({
          setlists: state.setlists.map((list) => {
            if (list.id !== setlistId) return list;
            const index = list.trackIds.indexOf(trackId);
            const next = index + direction;
            if (index < 0 || next < 0 || next >= list.trackIds.length) return list;
            const trackIds = [...list.trackIds];
            const [item] = trackIds.splice(index, 1);
            if (!item) return list;
            trackIds.splice(next, 0, item);
            return { ...list, trackIds };
          }),
        })),
      deleteSetlist: (id) =>
        set((state) => ({
          setlists: state.setlists.filter((list) => list.id !== id),
          setlistOpenId: state.setlistOpenId === id ? null : state.setlistOpenId,
        })),
      restoreStudio: () =>
        set((state) => {
          const have = new Set(state.tracks.filter((track) => track.source === "studio").map((track) => track.id));
          const missing = studioTracks().filter((track) => !have.has(track.id));
          return { tracks: [...missing, ...state.tracks] };
        }),
      resetToSeed: () => {
        const tracks = studioTracks();
        set({
          tracks,
          setlists: [],
          mixes: {},
          practice: {},
          secondsPlayed: 0,
          seeded: true,
          activeTrackId: tracks[0]?.id ?? null,
          queue: tracks.map((track) => track.id),
          solos: [],
          repeat: "off",
          sheet: null,
          playerOpen: false,
          query: "",
          searchOpen: false,
          menuTrackId: null,
        });
      },
    }),
    {
      name: "halve-v1",
      skipHydration: true,
      storage: createJSONStorage(() => localStorage),
      partialize: (state) => ({
        seeded: state.seeded,
        tracks: state.tracks,
        setlists: state.setlists,
        mixes: state.mixes,
        practice: state.practice,
        secondsPlayed: state.secondsPlayed,
        activeTrackId: state.activeTrackId,
        sourceFilter: state.sourceFilter,
        sortKey: state.sortKey,
        sortDir: state.sortDir,
        seenProfile: state.seenProfile,
        settings: state.settings,
      }),
    },
  ),
);
