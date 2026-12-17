import { r as __toESM } from "../_runtime.mjs";
import { Gt as require_react, y as require_jsx_runtime } from "../_libs/@tanstack/react-router+[...].mjs";
import { A as Check, C as LayoutGrid, D as Drum, E as EllipsisVertical, M as AudioLines, N as ArrowUp, O as ChevronLeft, P as ArrowDown, S as Link2, T as Guitar, _ as Pause, a as Trash2, b as ListMusic, c as SlidersHorizontal, d as Share, f as Search, g as Piano, h as Play, j as Captions, k as ChevronDown, l as SkipForward, m as Plus, n as UserRound, o as Timer, p as Repeat, r as Upload, s as Sparkles, t as X, u as SkipBack, v as Music2, w as Hash, x as ListFilter, y as Mic } from "../_libs/lucide-react.mjs";
import { n as persist, r as create, t as createJSONStorage } from "../_libs/zustand.mjs";
import { n as TSS_SERVER_FUNCTION, r as getServerFnById, t as createServerFn } from "./ssr.mjs";
import { t as parseYouTubeId } from "./youtube-BqyvYZw6.mjs";
// node_modules/.nitro/vite/services/ssr/assets/routes-DhJWXKje.js
var import_react = /* @__PURE__ */ __toESM(require_react());
var import_jsx_runtime = require_jsx_runtime();
var ytHooks = {
	onError: (_code) => void 0,
	onState: (_state) => void 0
};
var wrap = null;
var apiPromise = null;
var playerPromise = null;
function getYouTubeWrap() {
	if (!wrap) {
		wrap = document.createElement("div");
		wrap.className = "yt-wrap yt-park";
		document.body.appendChild(wrap);
	}
	return wrap;
}
function loadApi() {
	if (window.YT?.Player) return Promise.resolve();
	if (apiPromise) return apiPromise;
	apiPromise = new Promise((resolve, reject) => {
		let settled = false;
		const finish = (error) => {
			if (settled) return;
			settled = true;
			if (error) {
				apiPromise = null;
				reject(error);
			} else resolve();
		};
		const previous = window.onYouTubeIframeAPIReady;
		window.onYouTubeIframeAPIReady = () => {
			previous?.();
			if (window.YT?.Player) finish();
			else finish(/* @__PURE__ */ new Error("YouTube player failed to start."));
		};
		if (!document.querySelector("script[src*='youtube.com/iframe_api']")) {
			const script = document.createElement("script");
			script.src = "https://www.youtube.com/iframe_api";
			script.async = true;
			script.onerror = () => finish(/* @__PURE__ */ new Error("Couldn't reach YouTube. Check your connection and try again."));
			document.head.appendChild(script);
		}
		window.setTimeout(() => {
			if (window.YT?.Player) finish();
			else finish(/* @__PURE__ */ new Error("Couldn't reach YouTube. Check your connection and try again."));
		}, 1e4);
	});
	return apiPromise;
}
function ensureYouTubePlayer() {
	if (playerPromise) return playerPromise;
	playerPromise = loadApi().then(() => new Promise((resolve, reject) => {
		const host = getYouTubeWrap();
		const inner = document.createElement("div");
		host.appendChild(inner);
		const timeout = window.setTimeout(() => {
			playerPromise = null;
			reject(/* @__PURE__ */ new Error("YouTube took too long to respond."));
		}, 12e3);
		const Player = window.YT?.Player;
		if (!Player) {
			window.clearTimeout(timeout);
			playerPromise = null;
			reject(/* @__PURE__ */ new Error("YouTube player failed to start."));
			return;
		}
		new Player(inner, {
			width: "100%",
			height: "100%",
			host: "https://www.youtube-nocookie.com",
			playerVars: {
				autoplay: 0,
				controls: 0,
				disablekb: 1,
				fs: 0,
				modestbranding: 1,
				rel: 0,
				playsinline: 1,
				origin: window.location.origin
			},
			events: {
				onReady: (event) => {
					window.clearTimeout(timeout);
					resolve(event.target);
				},
				onError: (event) => ytHooks.onError(event.data),
				onStateChange: (event) => ytHooks.onState(event.data)
			}
		});
	}));
	playerPromise.catch(() => {
		playerPromise = null;
	});
	return playerPromise;
}
function Cover({ track, live = false, className = "" }) {
	const host = (0, import_react.useRef)(null);
	const [broken, setBroken] = (0, import_react.useState)(false);
	(0, import_react.useEffect)(() => {
		if (!live || track.source !== "youtube") return;
		const wrap = getYouTubeWrap();
		const node = host.current;
		if (!node) return;
		wrap.classList.remove("yt-park");
		node.appendChild(wrap);
		return () => {
			wrap.classList.add("yt-park");
			document.body.appendChild(wrap);
		};
	}, [
		live,
		track.id,
		track.source
	]);
	if (live && track.source === "youtube") return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
		ref: host,
		className: `yt-host bg-canvas ${className}`
	});
	if (track.thumbnail && !broken) return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("img", {
		src: track.thumbnail,
		alt: "",
		referrerPolicy: "no-referrer",
		onError: () => setBroken(true),
		className: `object-cover ${className}`
	});
	const icon = track.source === "recording" ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Mic, { className: "size-5" }) : track.source === "upload" ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Music2, { className: "size-5" }) : null;
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
		className: `cover-${track.cover} relative grid place-items-center text-ink ${className}`,
		children: icon
	});
}
function cn(...parts) {
	return parts.filter(Boolean).join(" ");
}
var DB_NAME = "halve";
var STORE = "audio";
var database = null;
function openDb() {
	if (!database) database = new Promise((resolve, reject) => {
		const request = indexedDB.open(DB_NAME, 1);
		request.onupgradeneeded = () => {
			if (!request.result.objectStoreNames.contains(STORE)) request.result.createObjectStore(STORE);
		};
		request.onsuccess = () => resolve(request.result);
		request.onerror = () => {
			database = null;
			reject(request.error ?? /* @__PURE__ */ new Error("Storage unavailable on this device."));
		};
	});
	return database;
}
function wait(tx) {
	return new Promise((resolve, reject) => {
		tx.oncomplete = () => resolve();
		tx.onerror = () => reject(tx.error ?? /* @__PURE__ */ new Error("Couldn't save audio on this device."));
		tx.onabort = () => reject(tx.error ?? /* @__PURE__ */ new Error("Saving was interrupted."));
	});
}
async function idbPut(key, value) {
	const tx = (await openDb()).transaction(STORE, "readwrite");
	tx.objectStore(STORE).put(value, key);
	await wait(tx);
}
async function idbGet(key) {
	const tx = (await openDb()).transaction(STORE, "readonly");
	const request = tx.objectStore(STORE).get(key);
	const value = await new Promise((resolve, reject) => {
		request.onsuccess = () => resolve(request.result);
		request.onerror = () => reject(request.error ?? /* @__PURE__ */ new Error("Couldn't read saved audio."));
	});
	await wait(tx);
	return value ?? null;
}
async function idbDel(key) {
	const tx = (await openDb()).transaction(STORE, "readwrite");
	tx.objectStore(STORE).delete(key);
	await wait(tx);
}
async function idbClear() {
	const tx = (await openDb()).transaction(STORE, "readwrite");
	tx.objectStore(STORE).clear();
	await wait(tx);
}
var STEMS = [
	"vocals",
	"drums",
	"bass",
	"other"
];
var STEM_LABEL = {
	vocals: "Vocals",
	drums: "Drums",
	bass: "Bass",
	other: "Other"
};
function defaultVols(source) {
	if (source === "studio") return {
		vocals: .86,
		drums: .62,
		bass: .78,
		other: .54
	};
	return {
		vocals: 1,
		drums: 1,
		bass: 1,
		other: 1
	};
}
function formatTime(sec) {
	if (!Number.isFinite(sec) || sec < 0) sec = 0;
	const whole = Math.floor(sec);
	return `${Math.floor(whole / 60)}:${(whole % 60).toString().padStart(2, "0")}`;
}
function formatPractice(sec) {
	const m = Math.floor(sec / 60);
	if (m < 1) return "Less than a minute";
	if (m < 60) return `${m} min`;
	return `${Math.floor(m / 60)} h ${m % 60} min`;
}
function filterLabel(filter) {
	if (filter === "all") return "All";
	if (filter === "studio") return "Studio";
	if (filter === "youtube") return "YouTube";
	if (filter === "upload") return "Uploads";
	return "Recordings";
}
function sortLabel(key) {
	if (key === "title") return "Title";
	if (key === "artist") return "Artist";
	return "Added";
}
function transposeKey(key, semis) {
	const match = key.trim().match(/^([A-G]#?)(m?)$/i);
	if (!match) return key;
	const names = [
		"C",
		"C#",
		"D",
		"D#",
		"E",
		"F",
		"F#",
		"G",
		"G#",
		"A",
		"A#",
		"B"
	];
	const root = match[1].toUpperCase();
	const index = names.indexOf(root);
	if (index < 0) return key;
	return `${names[(index + semis + 1200) % 12]}${match[2].toLowerCase()}`;
}
function lyricLines(text, duration) {
	const rows = text.split(/\n/).map((line) => line.trim()).filter(Boolean);
	if (!rows.length) return [];
	const stamped = rows.map((line) => {
		const match = line.match(/^(\d+):(\d{1,2})(?:\.(\d+))?\s+(.*)$/);
		if (!match) return null;
		return {
			time: Number(match[1]) * 60 + Number(match[2]) + (match[3] ? Number(`0.${match[3]}`) : 0),
			text: match[4]
		};
	});
	if (stamped.every(Boolean)) return stamped;
	const span = duration > 0 ? duration : rows.length * 4;
	return rows.map((line, index) => ({
		time: span * index / rows.length,
		text: line.replace(/^\d+:\d{2}(?:\.\d+)?\s+/, "")
	}));
}
function defaultSections(duration) {
	const labels = [
		"Intro",
		"Verse",
		"Chorus",
		"Bridge"
	];
	const span = duration > 0 ? duration : 30;
	return labels.map((label, index) => ({
		id: crypto.randomUUID(),
		time: span * index / labels.length,
		label
	}));
}
function visibleTracks(input) {
	const query = input.query.trim().toLowerCase();
	let list = input.tracks;
	if (input.sourceFilter !== "all") list = list.filter((track) => track.source === input.sourceFilter);
	if (query) list = list.filter((track) => `${track.title} ${track.artist}`.toLowerCase().includes(query));
	const dir = input.sortDir === "asc" ? 1 : -1;
	return [...list].sort((a, b) => {
		if (input.sortKey === "title") return a.title.localeCompare(b.title) * dir || b.addedAt - a.addedAt;
		if (input.sortKey === "artist") return a.artist.localeCompare(b.artist) * dir || b.addedAt - a.addedAt;
		return (a.addedAt - b.addedAt) * dir;
	});
}
function errorText(error, fallback) {
	return error instanceof Error && error.message ? error.message : fallback;
}
function barSeconds(bpm) {
	return 240 / bpm;
}
function songSeconds(song) {
	return song.bars * barSeconds(song.bpm);
}
var SONGS = [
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
			{
				name: "Am",
				root: 45,
				tones: [
					69,
					72,
					76
				]
			},
			{
				name: "F",
				root: 41,
				tones: [
					65,
					69,
					72
				]
			},
			{
				name: "C",
				root: 48,
				tones: [
					72,
					76,
					79
				]
			},
			{
				name: "G",
				root: 43,
				tones: [
					67,
					71,
					74
				]
			}
		],
		melody: [
			[
				0,
				0,
				1,
				69
			],
			[
				0,
				1,
				1,
				72
			],
			[
				0,
				2,
				1.5,
				76
			],
			[
				0,
				3.5,
				.5,
				74
			],
			[
				1,
				0,
				1,
				72
			],
			[
				1,
				1,
				1,
				69
			],
			[
				1,
				2,
				2,
				67
			],
			[
				2,
				0,
				.5,
				69
			],
			[
				2,
				.5,
				.5,
				72
			],
			[
				2,
				1,
				1,
				76
			],
			[
				2,
				2,
				2,
				79
			],
			[
				3,
				0,
				1,
				76
			],
			[
				3,
				1,
				1,
				74
			],
			[
				3,
				2,
				2,
				72
			]
		],
		sections: [
			{
				bar: 0,
				label: "Intro"
			},
			{
				bar: 4,
				label: "Verse"
			},
			{
				bar: 8,
				label: "Chorus"
			},
			{
				bar: 12,
				label: "Break"
			}
		],
		lyrics: [
			"City lights in the rearview",
			"We don't name the hour",
			"Signal in the static",
			"Keep it low, keep it ours",
			"Hold the green until it answers",
			"Then let the night take the wheel"
		]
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
			{
				name: "C",
				root: 36,
				tones: [
					60,
					64,
					67
				]
			},
			{
				name: "Am",
				root: 45,
				tones: [
					69,
					72,
					76
				]
			},
			{
				name: "F",
				root: 41,
				tones: [
					65,
					69,
					72
				]
			},
			{
				name: "G",
				root: 43,
				tones: [
					67,
					71,
					74
				]
			}
		],
		melody: [
			[
				0,
				0,
				2,
				64
			],
			[
				0,
				2,
				2,
				67
			],
			[
				1,
				0,
				2,
				69
			],
			[
				1,
				2,
				2,
				67
			],
			[
				2,
				0,
				1.5,
				64
			],
			[
				2,
				2,
				2,
				60
			],
			[
				3,
				0,
				2,
				62
			],
			[
				3,
				2,
				2,
				64
			]
		],
		sections: [
			{
				bar: 0,
				label: "Intro"
			},
			{
				bar: 4,
				label: "Verse"
			},
			{
				bar: 8,
				label: "Chorus"
			}
		],
		lyrics: [
			"Leave the window a little open",
			"The room already knows the song",
			"Soft on the downbeat",
			"Nothing here needs to be loud"
		]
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
			{
				name: "G",
				root: 43,
				tones: [
					67,
					71,
					74
				]
			},
			{
				name: "D",
				root: 38,
				tones: [
					62,
					66,
					69
				]
			},
			{
				name: "Em",
				root: 40,
				tones: [
					64,
					67,
					71
				]
			},
			{
				name: "C",
				root: 36,
				tones: [
					60,
					64,
					67
				]
			}
		],
		melody: [
			[
				0,
				0,
				1,
				67
			],
			[
				0,
				1,
				1,
				71
			],
			[
				0,
				2,
				1,
				74
			],
			[
				0,
				3,
				1,
				71
			],
			[
				1,
				0,
				1.5,
				74
			],
			[
				1,
				1.5,
				.5,
				76
			],
			[
				1,
				2,
				2,
				74
			],
			[
				2,
				0,
				1,
				67
			],
			[
				2,
				1,
				1,
				69
			],
			[
				2,
				2,
				2,
				71
			],
			[
				3,
				0,
				1,
				74
			],
			[
				3,
				1,
				1,
				71
			],
			[
				3,
				2,
				2,
				67
			]
		],
		sections: [
			{
				bar: 0,
				label: "Intro"
			},
			{
				bar: 4,
				label: "Verse"
			},
			{
				bar: 8,
				label: "Chorus"
			},
			{
				bar: 12,
				label: "Tag"
			}
		],
		lyrics: [
			"Sun on the kitchen tile",
			"Dancing in a major key",
			"Everybody on the chorus",
			"Glass Sunday, wide and free",
			"Take the high part if you want it",
			"I'll keep the root underneath"
		]
	}
];
function songById(id) {
	return SONGS.find((song) => song.id === id);
}
var SAMPLE_RATE = 44100;
var cache = /* @__PURE__ */ new Map();
function midiToHz(midi) {
	return 440 * 2 ** ((midi - 69) / 12);
}
function makeRng(seed) {
	let state = seed >>> 0;
	return () => {
		state = state + 0x6d2b79f5 >>> 0;
		let t = Math.imul(state ^ state >>> 15, 1 | state);
		t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
		return ((t ^ t >>> 14) >>> 0) / 4294967296;
	};
}
function addTone(buffer, sampleRate, startSec, duration, frequency, amp, decay, harmonic) {
	if (duration <= 0 || amp <= 0) return;
	const start = Math.max(0, Math.floor(startSec * sampleRate));
	const end = Math.min(buffer.length, start + Math.floor(duration * sampleRate));
	const attack = Math.max(1, Math.floor(.014 * sampleRate));
	const release = Math.max(1, Math.floor(.02 * sampleRate));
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
function addKick(buffer, sampleRate, startSec, amp) {
	const start = Math.floor(startSec * sampleRate);
	const len = Math.floor(.2 * sampleRate);
	let phase = 0;
	for (let i = 0; i < len; i++) {
		const index = start + i;
		if (index >= buffer.length) break;
		const time = i / sampleRate;
		const freq = 46 + 140 * Math.exp(-time * 26);
		phase += 2 * Math.PI * freq / sampleRate;
		let env = Math.exp(-time * 11);
		if (i < 8) env *= i / 8;
		let sample = Math.sin(phase) * env * amp;
		if (time < .006) sample += (Math.random() * 2 - 1) * (1 - time / .006) * amp * .22;
		buffer[index] = (buffer[index] ?? 0) + sample;
	}
}
function addSnare(buffer, sampleRate, startSec, amp, rng) {
	const start = Math.floor(startSec * sampleRate);
	const len = Math.floor(.16 * sampleRate);
	let high = 0;
	let prev = 0;
	for (let i = 0; i < len; i++) {
		const index = start + i;
		if (index >= buffer.length) break;
		const time = i / sampleRate;
		const white = rng() * 2 - 1;
		high = white - prev + .55 * high;
		prev = white;
		const tone = Math.sin(2 * Math.PI * 188 * time) * Math.exp(-time * 28);
		const noise = high * Math.exp(-time * 20);
		buffer[index] = (buffer[index] ?? 0) + (tone * .35 + noise * .75) * amp;
	}
}
function addHat(buffer, sampleRate, startSec, open, amp, rng) {
	const start = Math.floor(startSec * sampleRate);
	const len = Math.floor((open ? .11 : .032) * sampleRate);
	let high = 0;
	let prev = 0;
	const decay = open ? 16 : 68;
	for (let i = 0; i < len; i++) {
		const index = start + i;
		if (index >= buffer.length) break;
		const time = i / sampleRate;
		const white = rng() * 2 - 1;
		high = white - prev + .9 * high;
		prev = white;
		buffer[index] = (buffer[index] ?? 0) + high * Math.exp(-time * decay) * amp;
	}
}
function normalize(buffer, peak) {
	let max = 0;
	for (let i = 0; i < buffer.length; i++) max = Math.max(max, Math.abs(buffer[i] ?? 0));
	if (max < 1e-4) return;
	const gain = peak / max;
	for (let i = 0; i < buffer.length; i++) buffer[i] = (buffer[i] ?? 0) * gain;
}
function fadeEnds(buffer, sampleRate) {
	const attack = Math.floor(.012 * sampleRate);
	const release = Math.floor(.28 * sampleRate);
	for (let i = 0; i < attack && i < buffer.length; i++) buffer[i] = (buffer[i] ?? 0) * (i / attack);
	for (let i = 0; i < release && i < buffer.length; i++) {
		const index = buffer.length - 1 - i;
		buffer[index] = (buffer[index] ?? 0) * (i / release);
	}
}
function widen(mono, sampleRate, delaySec) {
	const left = new Float32Array(mono.length);
	const right = new Float32Array(mono.length);
	const delay = Math.floor(delaySec * sampleRate);
	for (let i = 0; i < mono.length; i++) {
		left[i] = (mono[i] ?? 0) * .92;
		right[i] = (i >= delay ? mono[i - delay] ?? 0 : 0) * .84;
	}
	return {
		left,
		right
	};
}
function toBuffer(left, right) {
	const audio = new AudioBuffer({
		length: left.length,
		numberOfChannels: 2,
		sampleRate: SAMPLE_RATE
	});
	const cast = (data) => {
		const copy = new Float32Array(data.length);
		copy.set(data);
		return copy;
	};
	audio.copyToChannel(cast(left), 0);
	audio.copyToChannel(cast(right), 1);
	return audio;
}
function renderDrums(song, length) {
	const buffer = new Float32Array(length);
	const beat = 60 / song.bpm;
	const rng = makeRng(song.bpm * 97 + song.bars * 13);
	for (let bar = 0; bar < song.bars; bar++) {
		const origin = bar * 4 * beat;
		if (song.drum === "soft") {
			addKick(buffer, SAMPLE_RATE, origin, .5);
			addSnare(buffer, SAMPLE_RATE, origin + 2 * beat, .26, rng);
			addHat(buffer, SAMPLE_RATE, origin + beat, false, .1, rng);
			addHat(buffer, SAMPLE_RATE, origin + 3 * beat, false, .08, rng);
		} else if (song.drum === "pop") {
			for (let step = 0; step < 4; step++) addKick(buffer, SAMPLE_RATE, origin + step * beat, step % 2 === 0 ? .82 : .5);
			addSnare(buffer, SAMPLE_RATE, origin + beat, .66, rng);
			addSnare(buffer, SAMPLE_RATE, origin + 3 * beat, .66, rng);
			for (let step = 0; step < 8; step++) addHat(buffer, SAMPLE_RATE, origin + step * beat * .5, step === 7, step % 2 ? .1 : .15, rng);
		} else {
			addKick(buffer, SAMPLE_RATE, origin, .88);
			addKick(buffer, SAMPLE_RATE, origin + 2 * beat, .72);
			if (bar % 2 === 1) addKick(buffer, SAMPLE_RATE, origin + 3.5 * beat, .42);
			addSnare(buffer, SAMPLE_RATE, origin + beat, .68, rng);
			addSnare(buffer, SAMPLE_RATE, origin + 3 * beat, .68, rng);
			for (let step = 0; step < 8; step++) addHat(buffer, SAMPLE_RATE, origin + step * beat * .5, step === 6, .13, rng);
		}
	}
	return buffer;
}
function renderBass(song, length) {
	const buffer = new Float32Array(length);
	const beat = 60 / song.bpm;
	for (let bar = 0; bar < song.bars; bar++) {
		const chord = song.progression[bar % song.progression.length];
		if (!chord) continue;
		const origin = bar * 4 * beat;
		const notes = song.drum === "soft" ? [[
			0,
			2,
			chord.root
		], [
			2,
			1.6,
			chord.root + 7
		]] : [
			[
				0,
				.85,
				chord.root
			],
			[
				1.5,
				.35,
				chord.root + 12
			],
			[
				2,
				.85,
				chord.root + 7
			],
			[
				3.5,
				.35,
				chord.root
			]
		];
		for (const [start, duration, midi] of notes) addTone(buffer, SAMPLE_RATE, origin + start * beat, duration * beat, midiToHz(midi), .72, 3.4, .04);
	}
	return buffer;
}
function renderOther(song, length) {
	const buffer = new Float32Array(length);
	const beat = 60 / song.bpm;
	for (let bar = 0; bar < song.bars; bar++) {
		const chord = song.progression[bar % song.progression.length];
		if (!chord) continue;
		const origin = bar * 4 * beat;
		for (const midi of chord.tones) {
			addTone(buffer, SAMPLE_RATE, origin, beat * 3.9, midiToHz(midi), .18, .45, .05);
			addTone(buffer, SAMPLE_RATE, origin, beat * 3.9, midiToHz(midi) * 1.004, .1, .45, 0);
		}
		(song.drum === "soft" ? [
			0,
			1,
			2,
			3
		] : [
			.5,
			1.5,
			2.5,
			3.5
		]).forEach((start, index) => {
			const midi = (chord.tones[index % chord.tones.length] ?? 60) + 12;
			addTone(buffer, SAMPLE_RATE, origin + start * beat, beat * .45, midiToHz(midi), .22, 7, .18);
		});
	}
	return buffer;
}
function renderLead(song, length) {
	const buffer = new Float32Array(length);
	const beat = 60 / song.bpm;
	const cycles = Math.ceil(song.bars / song.melodyBars);
	for (let cycle = 0; cycle < cycles; cycle++) for (const [bar, start, duration, midi] of song.melody) {
		const absolute = cycle * song.melodyBars + bar;
		if (absolute >= song.bars) continue;
		const time = (absolute * 4 + start) * beat;
		const lift = cycle % 2 === 1 && start === 0 ? 0 : 0;
		addTone(buffer, SAMPLE_RATE, time, duration * beat * .92, midiToHz(midi + lift), .5, 2.2, .32);
	}
	return buffer;
}
function renderSong(song) {
	const length = Math.floor(song.bars * 4 * (60 / song.bpm) * SAMPLE_RATE);
	const drums = renderDrums(song, length);
	const bass = renderBass(song, length);
	const other = renderOther(song, length);
	const vocals = renderLead(song, length);
	normalize(drums, .92);
	normalize(bass, .86);
	normalize(other, .62);
	normalize(vocals, .7);
	for (const stem of [
		drums,
		bass,
		other,
		vocals
	]) fadeEnds(stem, SAMPLE_RATE);
	const wideOther = widen(other, SAMPLE_RATE, .014);
	const wideLead = widen(vocals, SAMPLE_RATE, .008);
	return {
		drums: toBuffer(drums, drums),
		bass: toBuffer(bass, bass),
		other: toBuffer(wideOther.left, wideOther.right),
		vocals: toBuffer(wideLead.left, wideLead.right)
	};
}
async function loadStudio(id) {
	const cached = cache.get(id);
	if (cached) return cached;
	const song = songById(id);
	if (!song) throw new Error("That studio song is missing.");
	await new Promise((resolve) => setTimeout(resolve, 30));
	const stems = renderSong(song);
	cache.set(id, stems);
	return stems;
}
function lowpass(input, sampleRate, frequency) {
	const out = new Float32Array(input.length);
	const q = Math.SQRT1_2;
	const w0 = 2 * Math.PI * frequency / sampleRate;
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
function subtract(left, right) {
	const out = new Float32Array(left.length);
	for (let i = 0; i < left.length; i++) out[i] = (left[i] ?? 0) - (right[i] ?? 0);
	return out;
}
function asChannel(data) {
	const copy = new Float32Array(data.length);
	copy.set(data);
	return copy;
}
function splitChannel(data, sampleRate) {
	const bass = lowpass(data, sampleRate, 170);
	const rest = subtract(data, bass);
	const other = lowpass(rest, sampleRate, 700);
	const rest2 = subtract(rest, other);
	const vocals = lowpass(rest2, sampleRate, 4500);
	return {
		bass,
		other,
		vocals,
		drums: subtract(rest2, vocals)
	};
}
function splitBuffer(buffer) {
	const sampleRate = buffer.sampleRate;
	const left = buffer.getChannelData(0);
	const right = buffer.numberOfChannels > 1 ? buffer.getChannelData(1) : left;
	const leftStems = splitChannel(left, sampleRate);
	const rightStems = left === right ? leftStems : splitChannel(right, sampleRate);
	const stem = (id) => {
		const audio = new AudioBuffer({
			length: left.length,
			numberOfChannels: 2,
			sampleRate
		});
		audio.copyToChannel(asChannel(leftStems[id]), 0);
		audio.copyToChannel(asChannel(rightStems[id]), 1);
		return audio;
	};
	return {
		vocals: stem("vocals"),
		drums: stem("drums"),
		bass: stem("bass"),
		other: stem("other")
	};
}
async function splitBlob(blob) {
	const context = new window.AudioContext();
	try {
		const raw = await blob.arrayBuffer();
		let decoded;
		try {
			decoded = await context.decodeAudioData(raw.slice(0));
		} catch {
			throw new Error("This browser couldn't read that audio. Try MP3 or WAV.");
		}
		if (decoded.duration < .25) throw new Error("That clip is too short to split.");
		if (decoded.duration > 360) throw new Error("Keep songs under 6 minutes.");
		return splitBuffer(decoded);
	} finally {
		await context.close().catch(() => void 0);
	}
}
var EMPTY_SNAP = {
	status: "idle",
	position: 0,
	duration: 0,
	trackId: null,
	mode: "none"
};
var YT_ERRORS = {
	2: "That YouTube link isn't valid.",
	5: "This browser couldn't play the video.",
	100: "That video isn't available anymore.",
	101: "The owner turned off playback on other sites. Try another video.",
	150: "The owner turned off playback on other sites. Try another video."
};
function clamp(value, min, max) {
	return Math.min(max, Math.max(min, value));
}
var Engine = class {
	ctx = null;
	stemGains = null;
	playGain = null;
	sources = [];
	buffers = null;
	yt = null;
	mode = "none";
	playing = false;
	anchorPos = 0;
	anchorCtx = 0;
	speed = 1;
	semitones = 0;
	duration = 0;
	token = 0;
	endedLatch = false;
	tookYtTitle = false;
	lastBeat = -1;
	playedAcc = 0;
	timer = 0;
	snap = { ...EMPTY_SNAP };
	listeners = /* @__PURE__ */ new Set();
	providers = null;
	mix = {
		vols: {
			vocals: 1,
			drums: 1,
			bass: 1,
			other: 1
		},
		muted: [],
		solos: []
	};
	constructor() {
		ytHooks.onError = (code) => this.onYtError(code);
		ytHooks.onState = (state) => this.onYtState(state);
		this.timer = window.setInterval(() => this.tick(), 100);
	}
	setProviders(providers) {
		this.providers = providers;
	}
	subscribe(listener) {
		this.listeners.add(listener);
		listener(this.snap);
		return () => this.listeners.delete(listener);
	}
	getSnap() {
		return this.snap;
	}
	position() {
		if (this.mode === "youtube") return this.snap.position;
		return this.computePosition();
	}
	arm() {
		this.ensureCtx();
		if (this.ctx?.state === "suspended") this.ctx.resume();
	}
	setMix(mix) {
		this.mix = mix;
		if (this.stemGains && this.ctx) this.applyGains();
	}
	setSpeed(speed) {
		this.speed = clamp(speed, .5, 1.5);
		if (this.mode === "youtube") {
			try {
				this.yt?.setPlaybackRate(this.speed);
			} catch {}
			return;
		}
		if (this.playing && this.ctx) {
			this.anchorPos = this.computePosition();
			this.anchorCtx = this.ctx.currentTime;
			this.applyRate();
		}
	}
	setSemitones(semitones) {
		this.semitones = clamp(Math.round(semitones), -6, 6);
		if (this.mode !== "stems" || !this.playing || !this.ctx) return;
		this.anchorPos = this.computePosition();
		this.anchorCtx = this.ctx.currentTime;
		this.applyRate();
	}
	async load(track) {
		const token = ++this.token;
		this.endedLatch = false;
		this.tookYtTitle = false;
		this.lastBeat = -1;
		this.mode = "none";
		this.playing = false;
		this.stopSources();
		this.safePauseYt();
		this.playing = false;
		this.anchorPos = 0;
		this.buffers = null;
		this.duration = track.duration || 0;
		this.snap = {
			status: "loading",
			position: 0,
			duration: this.duration,
			trackId: track.id,
			mode: track.source === "youtube" ? "youtube" : "stems"
		};
		this.emit();
		try {
			this.ensureCtx();
			if (this.ctx?.state === "suspended") await this.ctx.resume();
			if (token !== this.token) return;
			if (track.source === "youtube") {
				if (!track.youtubeId) throw new Error("That YouTube link is missing a video id.");
				this.mode = "youtube";
				const player = await ensureYouTubePlayer();
				if (token !== this.token) return;
				this.yt = player;
				player.setVolume(100);
				player.loadVideoById({
					videoId: track.youtubeId,
					startSeconds: 0
				});
				try {
					player.setPlaybackRate(this.speed);
				} catch {}
				this.playing = false;
				this.snap = {
					...this.snap,
					status: "loading",
					mode: "youtube"
				};
				this.emit();
				window.setTimeout(() => {
					if (token !== this.token || this.snap.status !== "loading") return;
					this.snap = {
						...this.snap,
						status: "paused"
					};
					this.emit();
				}, 2200);
				return;
			}
			this.mode = "stems";
			const stems = track.source === "studio" ? await loadStudio(track.studioId ?? "") : await splitBlob(await this.readBlob(track.id));
			if (token !== this.token) return;
			this.buffers = stems;
			this.duration = stems.vocals.duration;
			this.providers?.onDuration(track.id, this.duration);
			this.snap = {
				...this.snap,
				duration: this.duration,
				mode: "stems"
			};
			this.startStems(0);
			this.snap = {
				...this.snap,
				status: "playing"
			};
			this.emit();
		} catch (error) {
			if (token !== this.token) return;
			this.playing = false;
			this.mode = "none";
			this.snap = {
				...this.snap,
				status: "error",
				error: error instanceof Error ? error.message : "Couldn't play that song."
			};
			this.emit();
		}
	}
	play() {
		this.arm();
		this.endedLatch = false;
		if (this.mode === "youtube") {
			try {
				this.yt?.playVideo();
			} catch {
				this.fail("YouTube couldn't start. Tap play again.");
			}
			this.playing = true;
			this.snap = {
				...this.snap,
				status: "playing"
			};
			this.emit();
			return;
		}
		if (!this.buffers) return;
		if (this.playing) return;
		if (this.anchorPos >= this.duration - .05) this.anchorPos = 0;
		this.startStems(this.anchorPos);
		this.snap = {
			...this.snap,
			status: "playing"
		};
		this.emit();
	}
	pause() {
		if (this.mode === "youtube") {
			this.safePauseYt();
			this.playing = false;
			if (this.snap.status !== "error") this.snap = {
				...this.snap,
				status: "paused"
			};
			this.emit();
			return;
		}
		if (!this.playing) return;
		this.anchorPos = this.computePosition();
		this.playing = false;
		this.stopSources();
		this.snap = {
			...this.snap,
			status: "paused",
			position: this.anchorPos
		};
		this.emit();
	}
	toggle() {
		if (this.playing || this.snap.status === "playing") this.pause();
		else this.play();
	}
	seek(seconds) {
		const limit = this.duration > 0 ? this.duration - .05 : 0;
		const next = clamp(seconds, 0, Math.max(0, limit));
		this.endedLatch = false;
		this.lastBeat = -1;
		if (this.mode === "youtube") {
			try {
				this.yt?.seekTo(next, true);
			} catch {}
			this.snap = {
				...this.snap,
				position: next
			};
			this.emit();
			return;
		}
		this.anchorPos = next;
		if (this.playing && this.buffers) this.startStems(next);
		else this.snap = {
			...this.snap,
			position: next
		};
		this.emit();
	}
	stop() {
		this.token += 1;
		this.playing = false;
		this.stopSources();
		this.safePauseYt();
		this.mode = "none";
		this.buffers = null;
		this.duration = 0;
		this.anchorPos = 0;
		this.snap = { ...EMPTY_SNAP };
		this.emit();
	}
	async exportWav() {
		if (this.mode !== "stems" || !this.buffers) throw new Error("Play a studio song, upload, or recording, then export the mix.");
		const sampleRate = this.buffers.vocals.sampleRate;
		const outDuration = this.buffers.vocals.duration / this.speed;
		if (outDuration > 360) throw new Error("This song is too long to export in the browser.");
		const offline = new OfflineAudioContext(2, Math.max(1, Math.ceil(outDuration * sampleRate)), sampleRate);
		const sum = offline.createGain();
		sum.connect(offline.destination);
		const detune = this.pitchCents();
		for (const id of STEMS) {
			const source = offline.createBufferSource();
			source.buffer = this.buffers[id];
			source.playbackRate.value = this.speed;
			source.detune.value = detune;
			const gain = offline.createGain();
			gain.gain.value = this.effective(id);
			source.connect(gain);
			gain.connect(sum);
			source.start(0);
		}
		return encodeWav(await offline.startRendering());
	}
	async readBlob(id) {
		const blob = await idbGet(id);
		if (!blob) throw new Error("That audio is no longer saved on this device.");
		return blob;
	}
	fail(message) {
		this.playing = false;
		this.snap = {
			...this.snap,
			status: "error",
			error: message
		};
		this.emit();
	}
	ensureCtx() {
		if (this.ctx) return;
		const Ctx = window.AudioContext || window.webkitAudioContext;
		if (!Ctx) throw new Error("This browser doesn't support audio.");
		this.ctx = new Ctx();
		const sum = this.ctx.createGain();
		this.playGain = this.ctx.createGain();
		const compressor = this.ctx.createDynamicsCompressor();
		compressor.threshold.value = -10;
		compressor.knee.value = 18;
		compressor.ratio.value = 3;
		compressor.attack.value = .004;
		compressor.release.value = .18;
		sum.connect(this.playGain);
		this.playGain.connect(compressor);
		compressor.connect(this.ctx.destination);
		this.stemGains = {
			vocals: this.ctx.createGain(),
			drums: this.ctx.createGain(),
			bass: this.ctx.createGain(),
			other: this.ctx.createGain()
		};
		for (const gain of Object.values(this.stemGains)) gain.connect(sum);
	}
	pitchCents() {
		const speed = this.speed <= 0 ? 1 : this.speed;
		return this.semitones * 100 - 1200 * Math.log2(speed);
	}
	applyRate() {
		const detune = this.pitchCents();
		for (const source of this.sources) {
			source.playbackRate.value = this.speed;
			source.detune.value = detune;
		}
	}
	effective(id) {
		if (this.mix.muted.includes(id)) return 0;
		if (this.mix.solos.length && !this.mix.solos.includes(id)) return 0;
		return clamp(this.mix.vols[id] ?? 1, 0, 1);
	}
	applyGains() {
		if (!this.ctx || !this.stemGains) return;
		const now = this.ctx.currentTime;
		for (const id of STEMS) {
			const node = this.stemGains[id];
			const target = this.effective(id);
			node.gain.cancelScheduledValues(now);
			node.gain.setValueAtTime(node.gain.value, now);
			node.gain.linearRampToValueAtTime(target, now + .03);
		}
	}
	startStems(offset) {
		if (!this.ctx || !this.buffers || !this.stemGains || !this.playGain) return;
		this.stopSources();
		const now = this.ctx.currentTime;
		this.applyGains();
		this.playGain.gain.cancelScheduledValues(now);
		this.playGain.gain.setValueAtTime(0, now);
		this.playGain.gain.linearRampToValueAtTime(1, now + .02);
		const detune = this.pitchCents();
		for (const id of STEMS) {
			const source = this.ctx.createBufferSource();
			source.buffer = this.buffers[id];
			source.playbackRate.value = this.speed;
			source.detune.value = detune;
			source.connect(this.stemGains[id]);
			const startAt = clamp(offset, 0, Math.max(0, this.buffers[id].duration - .01));
			source.start(now, startAt);
			this.sources.push(source);
		}
		this.anchorPos = offset;
		this.anchorCtx = now;
		this.playing = true;
		this.snap = {
			...this.snap,
			position: offset,
			status: "playing"
		};
	}
	stopSources() {
		const now = this.ctx?.currentTime ?? 0;
		if (this.playGain && this.ctx) {
			this.playGain.gain.cancelScheduledValues(now);
			this.playGain.gain.setValueAtTime(this.playGain.gain.value, now);
			this.playGain.gain.linearRampToValueAtTime(0, now + .02);
		}
		for (const source of this.sources) {
			try {
				source.stop(now + .03);
			} catch {}
			try {
				source.disconnect();
			} catch {}
		}
		this.sources = [];
	}
	computePosition() {
		if (!this.playing || !this.ctx) return this.anchorPos;
		return this.anchorPos + (this.ctx.currentTime - this.anchorCtx) * this.speed;
	}
	safePauseYt() {
		try {
			this.yt?.pauseVideo();
		} catch {}
	}
	onYtError(code) {
		if (this.mode !== "youtube") return;
		this.playing = false;
		this.snap = {
			...this.snap,
			status: "error",
			error: YT_ERRORS[code] ?? "YouTube couldn't play that video."
		};
		this.emit();
	}
	onYtState(state) {
		if (this.mode !== "youtube") return;
		if (state === 1) {
			this.playing = true;
			this.endedLatch = false;
			this.snap = {
				...this.snap,
				status: "playing",
				error: void 0
			};
			this.emit();
		} else if (state === 2) {
			this.playing = false;
			if (this.snap.status !== "error") this.snap = {
				...this.snap,
				status: "paused"
			};
			this.emit();
		} else if (state === 0) this.handleNaturalEnd();
	}
	handleNaturalEnd() {
		if (this.endedLatch) return;
		const transport = this.providers?.getTransport(this.duration) ?? {
			repeat: "off",
			section: null,
			metro: false,
			bpm: 96
		};
		if (transport.repeat === "one" || transport.repeat === "section" && !transport.section) {
			this.endedLatch = false;
			if (this.mode === "youtube") {
				try {
					this.yt?.seekTo(0, true);
					this.yt?.playVideo();
				} catch {}
				return;
			}
			this.seek(0);
			return;
		}
		this.endedLatch = true;
		this.playing = false;
		if (this.mode === "stems") this.stopSources();
		this.anchorPos = 0;
		this.snap = {
			...this.snap,
			status: "paused",
			position: 0
		};
		this.emit();
		this.providers?.onEnded();
	}
	click(accent) {
		if (!this.ctx) return;
		const now = this.ctx.currentTime;
		const osc = this.ctx.createOscillator();
		const gain = this.ctx.createGain();
		osc.type = "square";
		osc.frequency.value = accent ? 1760 : 1180;
		gain.gain.setValueAtTime(1e-4, now);
		gain.gain.exponentialRampToValueAtTime(accent ? .12 : .07, now + .004);
		gain.gain.exponentialRampToValueAtTime(1e-4, now + .045);
		osc.connect(gain);
		gain.connect(this.ctx.destination);
		osc.start(now);
		osc.stop(now + .05);
	}
	metronome(position, transport) {
		if (!transport.metro || !this.playing) {
			this.lastBeat = -1;
			return;
		}
		this.ensureCtx();
		const beat = Math.floor(position / (60 / Math.max(40, transport.bpm)) + 1e-4);
		if (beat !== this.lastBeat && position > .02) {
			this.lastBeat = beat;
			this.click(beat % 4 === 0);
		}
	}
	tick() {
		if (this.playing) {
			this.playedAcc += .1;
			if (this.playedAcc >= 5) {
				const chunk = this.playedAcc;
				this.playedAcc = 0;
				this.providers?.onPlayed(chunk);
			}
		}
		if (this.mode === "youtube" && this.yt) {
			let position = this.snap.position;
			let duration = this.duration;
			try {
				position = this.yt.getCurrentTime() || 0;
				duration = this.yt.getDuration() || this.duration;
			} catch {
				return;
			}
			if (duration > 0 && Math.abs(duration - this.duration) > .35 && this.snap.trackId) {
				this.duration = duration;
				this.providers?.onDuration(this.snap.trackId, duration);
			}
			if (!this.tookYtTitle && this.snap.trackId && this.yt.getVideoData) {
				const data = this.yt.getVideoData();
				if (data?.title) {
					this.tookYtTitle = true;
					this.providers?.onMeta(this.snap.trackId, {
						title: data.title,
						artist: data.author || "YouTube"
					});
				}
			}
			const transport = this.providers?.getTransport(position);
			if (this.playing && transport?.repeat === "section" && transport.section && position >= transport.section.end - .08) try {
				this.yt.seekTo(transport.section.start, true);
			} catch {}
			this.snap = {
				...this.snap,
				position,
				duration: duration || this.snap.duration
			};
			if (transport) this.metronome(position, transport);
			this.emit();
			return;
		}
		if (this.mode !== "stems") return;
		const position = this.computePosition();
		const transport = this.providers?.getTransport(position);
		if (this.playing && transport?.repeat === "section" && transport.section && position >= transport.section.end - .03) {
			this.seek(transport.section.start);
			return;
		}
		if (this.playing && this.duration > 0 && position >= this.duration - .04) {
			this.handleNaturalEnd();
			return;
		}
		if (transport) this.metronome(position, transport);
		if (Math.abs(position - this.snap.position) > .02 || this.playing) {
			this.snap = {
				...this.snap,
				position
			};
			this.emit();
		}
	}
	emit() {
		const snap = { ...this.snap };
		this.snap = snap;
		for (const listener of this.listeners) listener(snap);
	}
};
var engine = null;
function getEngine() {
	if (!engine) engine = new Engine();
	return engine;
}
function encodeWav(buffer) {
	const channels = buffer.numberOfChannels;
	const sampleRate = buffer.sampleRate;
	const samples = buffer.length;
	const dataSize = samples * channels * 2;
	const bytes = new ArrayBuffer(44 + dataSize);
	const view = new DataView(bytes);
	const write = (offset, text) => {
		for (let i = 0; i < text.length; i++) view.setUint8(offset + i, text.charCodeAt(i));
	};
	write(0, "RIFF");
	view.setUint32(4, 36 + dataSize, true);
	write(8, "WAVE");
	write(12, "fmt ");
	view.setUint32(16, 16, true);
	view.setUint16(20, 1, true);
	view.setUint16(22, channels, true);
	view.setUint32(24, sampleRate, true);
	view.setUint32(28, sampleRate * channels * 2, true);
	view.setUint16(32, channels * 2, true);
	view.setUint16(34, 16, true);
	write(36, "data");
	view.setUint32(40, dataSize, true);
	const data = Array.from({ length: channels }, (_, index) => buffer.getChannelData(index));
	let offset = 44;
	for (let i = 0; i < samples; i++) for (let channel = 0; channel < channels; channel++) {
		const sample = Math.max(-1, Math.min(1, data[channel]?.[i] ?? 0));
		view.setInt16(offset, sample < 0 ? sample * 32768 : sample * 32767, true);
		offset += 2;
	}
	return new Blob([bytes], { type: "audio/wav" });
}
function studioTracks(now = Date.now()) {
	return SONGS.map((song, index) => ({
		id: `studio-${song.id}`,
		title: song.title,
		artist: song.artist,
		source: "studio",
		studioId: song.id,
		addedAt: now - index * 6e4,
		duration: songSeconds(song),
		bpm: song.bpm,
		musicalKey: song.key,
		lyrics: song.lyrics.join("\n"),
		sections: song.sections.map((section) => ({
			id: `${song.id}-section-${section.bar}`,
			time: section.bar * barSeconds(song.bpm),
			label: section.label
		})),
		chords: Array.from({ length: song.bars }, (_, bar) => {
			const chord = song.progression[bar % song.progression.length];
			return {
				id: `${song.id}-chord-${bar}`,
				time: bar * barSeconds(song.bpm),
				name: chord?.name ?? ""
			};
		}),
		cover: song.cover
	}));
}
var toastTimer = 0;
var initialSettings = {
	name: "Listener",
	metronome: false
};
var useHalve = create()(persist((set, get) => ({
	hydrated: false,
	seeded: false,
	tracks: [],
	setlists: [],
	mixes: {},
	practice: {},
	secondsPlayed: 0,
	activeTrackId: null,
	queue: [],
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
				queue: tracks.map((track) => track.id)
			});
			return;
		}
		if (state.activeTrackId && !state.tracks.some((track) => track.id === state.activeTrackId)) set({ activeTrackId: state.tracks[0]?.id ?? null });
	},
	showToast: (message) => {
		set({ toast: message });
		window.clearTimeout(toastTimer);
		toastTimer = window.setTimeout(() => set({ toast: null }), 2800);
	},
	addTrack: (track) => set((state) => ({ tracks: [track, ...state.tracks] })),
	patchTrack: (id, patch) => set((state) => ({ tracks: state.tracks.map((track) => track.id === id ? {
		...track,
		...patch
	} : track) })),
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
				trackIds: list.trackIds.filter((trackId) => trackId !== id)
			})),
			queue: state.queue.filter((trackId) => trackId !== id),
			activeTrackId: state.activeTrackId === id ? tracks[0]?.id ?? null : state.activeTrackId,
			sheet: null,
			menuTrackId: null
		});
	},
	setDuration: (id, duration) => set((state) => ({ tracks: state.tracks.map((track) => {
		if (track.id !== id || !Number.isFinite(duration) || duration <= 0) return track;
		if (Math.abs(track.duration - duration) < .25 && track.sections.length) return track;
		const first = track.duration <= 0 && track.sections.length === 0;
		return {
			...track,
			duration,
			sections: first ? defaultSections(duration) : track.sections
		};
	}) })),
	adoptMeta: (id, meta) => set((state) => ({ tracks: state.tracks.map((track) => {
		if (track.id !== id) return track;
		return {
			...track,
			title: track.title === "YouTube video" && meta.title ? meta.title.slice(0, 140) : track.title,
			artist: track.artist === "YouTube" && meta.artist ? meta.artist.slice(0, 80) : track.artist
		};
	}) })),
	addPlayed: (seconds) => set((state) => ({ secondsPlayed: state.secondsPlayed + seconds })),
	setVol: (id, stem, value) => set((state) => {
		const track = state.tracks.find((item) => item.id === id);
		const prev = state.mixes[id] ?? {
			vols: defaultVols(track?.source ?? "upload"),
			muted: []
		};
		return { mixes: {
			...state.mixes,
			[id]: {
				...prev,
				vols: {
					...prev.vols,
					[stem]: value
				}
			}
		} };
	}),
	toggleMute: (id, stem) => set((state) => {
		const track = state.tracks.find((item) => item.id === id);
		const prev = state.mixes[id] ?? {
			vols: defaultVols(track?.source ?? "upload"),
			muted: []
		};
		const muted = prev.muted.includes(stem) ? prev.muted.filter((item) => item !== stem) : [...prev.muted, stem];
		return { mixes: {
			...state.mixes,
			[id]: {
				...prev,
				muted
			}
		} };
	}),
	toggleSolo: (stem) => set((state) => ({ solos: state.solos.includes(stem) ? state.solos.filter((item) => item !== stem) : [...state.solos, stem] })),
	resetMix: (id) => set((state) => {
		const mixes = { ...state.mixes };
		delete mixes[id];
		return {
			mixes,
			solos: []
		};
	}),
	setPractice: (id, patch) => set((state) => {
		const prev = state.practice[id] ?? {
			speed: 1,
			semitones: 0
		};
		return { practice: {
			...state.practice,
			[id]: {
				...prev,
				...patch
			}
		} };
	}),
	patchSettings: (patch) => set((state) => ({ settings: {
		...state.settings,
		...patch
	} })),
	createSetlist: (name) => {
		const id = crypto.randomUUID();
		const item = {
			id,
			name: name.trim() || "New setlist",
			trackIds: [],
			createdAt: Date.now()
		};
		set((state) => ({ setlists: [item, ...state.setlists] }));
		return id;
	},
	toggleInSetlist: (setlistId, trackId) => set((state) => ({ setlists: state.setlists.map((list) => {
		if (list.id !== setlistId) return list;
		const has = list.trackIds.includes(trackId);
		return {
			...list,
			trackIds: has ? list.trackIds.filter((id) => id !== trackId) : [...list.trackIds, trackId]
		};
	}) })),
	moveInSetlist: (setlistId, trackId, direction) => set((state) => ({ setlists: state.setlists.map((list) => {
		if (list.id !== setlistId) return list;
		const index = list.trackIds.indexOf(trackId);
		const next = index + direction;
		if (index < 0 || next < 0 || next >= list.trackIds.length) return list;
		const trackIds = [...list.trackIds];
		const [item] = trackIds.splice(index, 1);
		if (!item) return list;
		trackIds.splice(next, 0, item);
		return {
			...list,
			trackIds
		};
	}) })),
	deleteSetlist: (id) => set((state) => ({
		setlists: state.setlists.filter((list) => list.id !== id),
		setlistOpenId: state.setlistOpenId === id ? null : state.setlistOpenId
	})),
	restoreStudio: () => set((state) => {
		const have = new Set(state.tracks.filter((track) => track.source === "studio").map((track) => track.id));
		return { tracks: [...studioTracks().filter((track) => !have.has(track.id)), ...state.tracks] };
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
			menuTrackId: null
		});
	}
}), {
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
		settings: state.settings
	})
}));
function engineMix(track, state) {
	const stored = state.mixes[track.id];
	return {
		vols: stored?.vols ?? defaultVols(track.source),
		muted: stored?.muted ?? [],
		solos: state.solos
	};
}
async function startEngine(track) {
	const practice = useHalve.getState().practice[track.id] ?? {
		speed: 1,
		semitones: 0
	};
	const engine = getEngine();
	engine.setSpeed(practice.speed);
	engine.setSemitones(track.source === "youtube" ? 0 : practice.semitones);
	engine.setMix(engineMix(track, useHalve.getState()));
	await engine.load(track);
}
function bindEngine() {
	const engine = getEngine();
	engine.setProviders({
		getTransport: (position) => {
			const state = useHalve.getState();
			const track = state.tracks.find((item) => item.id === state.activeTrackId);
			const sections = [...track?.sections ?? []].sort((a, b) => a.time - b.time);
			let section = null;
			if (state.repeat === "section" && sections.length) {
				let index = 0;
				for (let i = 0; i < sections.length; i++) if ((sections[i]?.time ?? 0) <= position + .02) index = i;
				const current = sections[index];
				if (current) {
					const end = sections[index + 1]?.time ?? track?.duration ?? current.time + 1;
					section = {
						start: current.time,
						end: Math.max(end, current.time + .25)
					};
				}
			}
			return {
				repeat: state.repeat === "section" && !section ? "one" : state.repeat,
				section,
				metro: state.settings.metronome,
				bpm: track?.bpm || 96
			};
		},
		onEnded: () => playNextFromEnd(),
		onDuration: (id, duration) => useHalve.getState().setDuration(id, duration),
		onPlayed: (seconds) => useHalve.getState().addPlayed(seconds),
		onMeta: (id, meta) => useHalve.getState().adoptMeta(id, meta)
	});
	const push = () => {
		const state = useHalve.getState();
		const track = state.tracks.find((item) => item.id === state.activeTrackId);
		if (track) engine.setMix(engineMix(track, state));
	};
	push();
	return useHalve.subscribe(push);
}
async function playTrackById(id, queue) {
	getEngine().arm();
	const state = useHalve.getState();
	const track = state.tracks.find((item) => item.id === id);
	if (!track) return;
	useHalve.setState({
		activeTrackId: id,
		playerOpen: true,
		queue: queue ?? visibleTracks(state).map((item) => item.id),
		solos: []
	});
	await startEngine(track);
}
async function playQueueIndex(id) {
	getEngine().arm();
	const track = useHalve.getState().tracks.find((item) => item.id === id);
	if (!track) return;
	useHalve.setState({
		activeTrackId: id,
		solos: []
	});
	await startEngine(track);
}
function togglePlayback() {
	const engine = getEngine();
	engine.arm();
	const state = useHalve.getState();
	const snap = engine.getSnap();
	if (!state.activeTrackId) return;
	if (snap.trackId !== state.activeTrackId || snap.status === "idle" || snap.status === "error") {
		playQueueIndex(state.activeTrackId);
		return;
	}
	engine.toggle();
}
function playNext() {
	const state = useHalve.getState();
	const queue = state.queue.length ? state.queue : state.tracks.map((track) => track.id);
	const next = queue[queue.indexOf(state.activeTrackId ?? "") + 1] ?? queue[0];
	if (next) playQueueIndex(next);
}
function playNextFromEnd() {
	const state = useHalve.getState();
	if (state.repeat === "one" || state.repeat === "section") return;
	const queue = state.queue.length ? state.queue : state.tracks.map((track) => track.id);
	const next = queue[queue.indexOf(state.activeTrackId ?? "") + 1];
	if (next) playQueueIndex(next);
}
function playPrev() {
	const engine = getEngine();
	if (engine.position() > 2) {
		engine.seek(0);
		return;
	}
	const state = useHalve.getState();
	const queue = state.queue.length ? state.queue : state.tracks.map((track) => track.id);
	const prev = queue[queue.indexOf(state.activeTrackId ?? "") - 1];
	if (prev) playQueueIndex(prev);
	else engine.seek(0);
}
function setActiveSpeed(speed) {
	const id = useHalve.getState().activeTrackId;
	if (!id) return;
	useHalve.getState().setPractice(id, { speed });
	getEngine().setSpeed(speed);
}
function setActivePitch(semitones) {
	const state = useHalve.getState();
	if (!state.activeTrackId) return;
	state.setPractice(state.activeTrackId, { semitones });
	const track = state.tracks.find((item) => item.id === state.activeTrackId);
	getEngine().setSemitones(track?.source === "youtube" ? 0 : semitones);
}
var STEM_ICON = {
	vocals: Mic,
	drums: Drum,
	bass: Guitar,
	other: Music2
};
var TOOLS = [
	{
		id: "mix",
		label: "Mixer",
		icon: SlidersHorizontal
	},
	{
		id: "lyrics",
		label: "Lyrics",
		icon: Captions
	},
	{
		id: "sections",
		label: "Sections",
		icon: LayoutGrid
	},
	{
		id: "chords",
		label: "Chords",
		icon: Piano
	}
];
function Slider({ value, min = 0, max = 1, step = .01, tone = "brand", label, onChange }) {
	const pct = max === min ? 0 : (value - min) / (max - min) * 100;
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
		className: "relative flex h-11 w-full items-center",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
				className: "sr-only",
				children: label
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
				className: "pointer-events-none absolute inset-x-0 h-1 rounded-full",
				style: { background: `linear-gradient(90deg, ${tone === "brand" ? "var(--color-brand)" : "var(--color-ink)"} ${pct}%, var(--color-track) ${pct}%)` }
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
				className: "fader relative z-10 w-full",
				type: "range",
				min,
				max,
				step,
				value: Number.isFinite(value) ? value : min,
				"aria-label": label,
				onChange: (event) => onChange(Number(event.target.value))
			})
		]
	});
}
function marksFor(track) {
	if (track.chords.length) {
		const sorted = [...track.chords].sort((a, b) => a.time - b.time);
		const end = track.duration || (sorted[sorted.length - 1]?.time ?? 0) + 2;
		return sorted.map((chord, index) => ({
			id: chord.id,
			time: chord.time,
			dur: Math.max(.4, (sorted[index + 1]?.time ?? end) - chord.time),
			name: chord.name
		}));
	}
	if (track.sections.length) {
		const sorted = [...track.sections].sort((a, b) => a.time - b.time);
		const end = track.duration || (sorted[sorted.length - 1]?.time ?? 0) + 4;
		return sorted.map((section, index) => ({
			id: section.id,
			time: section.time,
			dur: Math.max(.4, (sorted[index + 1]?.time ?? end) - section.time),
			name: section.label
		}));
	}
	return [{
		id: "all",
		time: 0,
		dur: track.duration || 30,
		name: ""
	}];
}
function ChordStrip({ track, position }) {
	const scroller = (0, import_react.useRef)(null);
	const hold = (0, import_react.useRef)(false);
	const marks = (0, import_react.useMemo)(() => marksFor(track), [track]);
	let active = 0;
	for (let i = 0; i < marks.length; i++) if ((marks[i]?.time ?? 0) <= position + .05) active = i;
	(0, import_react.useEffect)(() => {
		const node = scroller.current;
		const current = node?.querySelector(`[data-i="${active}"]`);
		if (!node || !current || hold.current) return;
		const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
		const left = current.offsetLeft - node.clientWidth / 2 + current.clientWidth / 2;
		node.scrollTo({
			left,
			behavior: reduce ? "auto" : "smooth"
		});
	}, [active]);
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
		ref: scroller,
		className: "no-scroll flex h-16 items-stretch gap-1 overflow-x-auto px-4",
		onPointerDown: () => {
			hold.current = true;
		},
		onPointerUp: () => {
			window.setTimeout(() => {
				hold.current = false;
			}, 900);
		},
		children: marks.map((mark, index) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
			type: "button",
			"data-i": index,
			onClick: () => getEngine().seek(mark.time),
			style: { width: Math.max(64, mark.dur * 34) },
			className: cn("press relative h-full shrink-0 rounded-md", index === active ? "bg-ink text-canvas" : "bg-chip text-soft"),
			children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
				className: "absolute bottom-1.5 left-2 text-sm font-semibold",
				children: mark.name
			})
		}, mark.id))
	});
}
function Mixer({ track }) {
	const mixes = useHalve((state) => state.mixes);
	const solos = useHalve((state) => state.solos);
	const setVol = useHalve((state) => state.setVol);
	const toggleMute = useHalve((state) => state.toggleMute);
	const toggleSolo = useHalve((state) => state.toggleSolo);
	const resetMix = useHalve((state) => state.resetMix);
	const stored = mixes[track.id];
	const vols = stored?.vols ?? {
		vocals: track.source === "studio" ? .86 : 1,
		drums: track.source === "studio" ? .62 : 1,
		bass: track.source === "studio" ? .78 : 1,
		other: track.source === "studio" ? .54 : 1
	};
	const muted = stored?.muted ?? [];
	if (track.source === "youtube") return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "px-5 py-6",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
				className: "text-sm font-semibold",
				children: "Full video mix"
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
				className: "mt-2 text-sm leading-relaxed text-soft",
				children: "This YouTube video plays as recorded. Speed, loop, metronome, lyrics, and sections still work. Stem faders isolate studio songs, uploads, and recordings."
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
				type: "button",
				className: "press mt-5 h-11 rounded-full bg-chip px-4 text-sm font-semibold",
				onClick: () => {
					const studio = useHalve.getState().tracks.find((item) => item.source === "studio");
					if (!studio) return;
					playTrackById(studio.id);
				},
				children: "Try an isolated studio song"
			})
		]
	});
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "px-4 py-2",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
				className: "px-1 pb-3 text-xs font-semibold tracking-wide text-dim uppercase",
				children: track.source === "studio" ? "Isolated stems" : "Band split · full up is the original"
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "space-y-3",
				children: [
					"vocals",
					"drums",
					"bass",
					"other"
				].map((id) => {
					const Icon = STEM_ICON[id];
					const isMuted = muted.includes(id);
					return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: cn("flex items-center gap-2", isMuted && "opacity-45"),
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Icon, {
								className: "size-6 shrink-0",
								"aria-hidden": true
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Slider, {
								label: STEM_LABEL[id],
								value: vols[id],
								onChange: (value) => setVol(track.id, id, value)
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								type: "button",
								"aria-label": isMuted ? `Unmute ${STEM_LABEL[id]}` : `Mute ${STEM_LABEL[id]}`,
								"aria-pressed": isMuted,
								className: "press grid size-11 shrink-0 place-items-center text-soft",
								onClick: () => toggleMute(track.id, id),
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(EllipsisVertical, { className: "size-5" })
							})
						]
					}, id);
				})
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "no-scroll mt-5 flex gap-2 overflow-x-auto pb-2",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
					type: "button",
					"aria-label": "Reset mix",
					className: "press grid size-11 shrink-0 place-items-center rounded-full border border-chip-2",
					onClick: () => resetMix(track.id),
					children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Sparkles, { className: "size-5" })
				}), [
					"drums",
					"bass",
					"vocals",
					"other"
				].map((id) => {
					const Icon = STEM_ICON[id];
					const on = solos.includes(id);
					return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
						type: "button",
						"aria-pressed": on,
						onClick: () => toggleSolo(id),
						className: cn("press flex h-11 shrink-0 items-center gap-2 rounded-full border px-4 text-sm font-medium", on ? "border-brand text-ink" : "border-chip-2 text-ink"),
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Icon, { className: "size-4" }), STEM_LABEL[id]]
					}, id);
				})]
			})
		]
	});
}
function LyricsPane({ track, position }) {
	const patchTrack = useHalve((state) => state.patchTrack);
	const [editing, setEditing] = (0, import_react.useState)(false);
	const [text, setText] = (0, import_react.useState)(track.lyrics);
	(0, import_react.useEffect)(() => {
		setText(track.lyrics);
		setEditing(track.lyrics.trim().length === 0);
	}, [track.id, track.lyrics]);
	const lines = lyricLines(text, track.duration);
	let current = -1;
	lines.forEach((line, index) => {
		if (line.time <= position + .05) current = index;
	});
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "flex h-full flex-col px-5 py-2",
		children: [editing ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("textarea", {
			value: text,
			onChange: (event) => setText(event.target.value),
			onBlur: () => patchTrack(track.id, { lyrics: text }),
			placeholder: "Write lyrics\nStart a line with 0:15 to lock it to the playhead",
			className: "min-h-40 w-full flex-1 resize-none rounded-2xl bg-chip p-4 text-base leading-relaxed text-ink outline-none placeholder:text-dim"
		}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
			className: "min-h-0 flex-1 space-y-3 overflow-y-auto py-2",
			children: lines.map((line, index) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
				type: "button",
				onClick: () => getEngine().seek(line.time),
				className: cn("block w-full text-left text-lg leading-snug", index === current ? "font-semibold text-ink" : "text-dim"),
				children: line.text
			}, `${line.time}-${index}`))
		}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
			type: "button",
			className: "press mt-3 h-11 self-start rounded-full bg-chip px-4 text-sm font-semibold",
			onClick: () => {
				if (editing) patchTrack(track.id, { lyrics: text });
				setEditing((value) => !value);
			},
			children: editing ? "Done" : "Edit lyrics"
		})]
	});
}
function SectionsPane({ track, position }) {
	const patchTrack = useHalve((state) => state.patchTrack);
	const repeat = useHalve((state) => state.repeat);
	const sorted = [...track.sections].sort((a, b) => a.time - b.time);
	function save(next) {
		patchTrack(track.id, { sections: next });
	}
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "space-y-2 px-5 py-2",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
				type: "button",
				className: "press h-11 rounded-full bg-brand px-4 text-sm font-semibold text-onbrand",
				onClick: () => {
					const time = getEngine().position();
					save([...track.sections, {
						id: crypto.randomUUID(),
						time,
						label: "Section"
					}]);
				},
				children: "Mark section here"
			}),
			sorted.length === 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
				className: "py-6 text-sm text-soft",
				children: "No sections yet. Mark the playhead to jump back later."
			}),
			sorted.map((section) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "flex items-center gap-2 rounded-2xl bg-chip px-3 py-2",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
						type: "button",
						className: "w-14 shrink-0 text-left text-sm text-soft",
						onClick: () => getEngine().seek(section.time),
						children: formatTime(section.time)
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
						value: section.label,
						"aria-label": "Section name",
						onChange: (event) => save(track.sections.map((item) => item.id === section.id ? {
							...item,
							label: event.target.value
						} : item)),
						className: "min-w-0 flex-1 bg-transparent text-base text-ink outline-none"
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
						type: "button",
						className: cn("text-sm font-semibold", repeat === "section" && position >= section.time ? "text-brand" : "text-soft"),
						onClick: () => {
							useHalve.setState({ repeat: "section" });
							getEngine().seek(section.time);
						},
						children: "Loop"
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
						type: "button",
						"aria-label": `Remove ${section.label}`,
						className: "grid size-10 place-items-center text-dim",
						onClick: () => save(track.sections.filter((item) => item.id !== section.id)),
						children: "×"
					})
				]
			}, section.id))
		]
	});
}
function ChordsPane({ track, position }) {
	const patchTrack = useHalve((state) => state.patchTrack);
	const [name, setName] = (0, import_react.useState)("D");
	const sorted = [...track.chords].sort((a, b) => a.time - b.time);
	let current;
	for (const chord of sorted) if (chord.time <= position + .05) current = chord;
	function save(next) {
		patchTrack(track.id, { chords: next });
	}
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "px-5 py-2",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
				className: "text-center text-6xl font-semibold tracking-tight",
				children: current?.name || "—"
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
				className: "mt-1 text-center text-sm text-soft",
				children: current ? formatTime(current.time) : "No chord at the playhead"
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("form", {
				className: "mt-5 flex gap-2",
				onSubmit: (event) => {
					event.preventDefault();
					const chord = name.trim();
					if (!chord) return;
					save([...track.chords, {
						id: crypto.randomUUID(),
						time: getEngine().position(),
						name: chord.slice(0, 8)
					}]);
				},
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
					value: name,
					onChange: (event) => setName(event.target.value),
					"aria-label": "Chord name",
					className: "h-12 min-w-0 flex-1 rounded-2xl bg-chip px-4 text-base outline-none"
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
					type: "submit",
					className: "press h-12 rounded-full bg-brand px-4 font-semibold text-onbrand",
					children: "Mark"
				})]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "mt-4 space-y-2",
				children: sorted.map((chord) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex items-center gap-2",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
							type: "button",
							className: "w-14 text-left text-sm text-soft",
							onClick: () => getEngine().seek(chord.time),
							children: formatTime(chord.time)
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
							value: chord.name,
							"aria-label": "Chord",
							onChange: (event) => save(track.chords.map((item) => item.id === chord.id ? {
								...item,
								name: event.target.value.slice(0, 8)
							} : item)),
							className: "h-11 min-w-0 flex-1 rounded-xl bg-chip px-3 outline-none"
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
							type: "button",
							"aria-label": "Remove chord",
							className: "grid size-11 place-items-center text-dim",
							onClick: () => save(track.chords.filter((item) => item.id !== chord.id)),
							children: "×"
						})
					]
				}, chord.id))
			})
		]
	});
}
function PlayerView({ snap }) {
	const track = useHalve((state) => state.tracks.find((item) => item.id === state.activeTrackId) ?? null);
	const repeat = useHalve((state) => state.repeat);
	const metronome = useHalve((state) => state.settings.metronome);
	const patchSettings = useHalve((state) => state.patchSettings);
	const practice = useHalve((state) => track ? state.practice[track.id] : void 0);
	const [tool, setTool] = (0, import_react.useState)("mix");
	if (!track) return null;
	const duration = snap.trackId === track.id && snap.duration > 0 ? snap.duration : track.duration;
	const position = snap.trackId === track.id ? snap.position : 0;
	const playing = snap.trackId === track.id && snap.status === "playing";
	const speed = practice?.speed ?? 1;
	const loading = snap.trackId === track.id && snap.status === "loading";
	const failed = snap.trackId === track.id && snap.status === "error";
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "absolute inset-0 z-20 flex flex-col bg-canvas",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("header", {
				className: "flex items-center gap-2 px-2 pt-3",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
						type: "button",
						"aria-label": "Close player",
						className: "press grid size-11 place-items-center",
						onClick: () => useHalve.setState({ playerOpen: false }),
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ChevronDown, { className: "size-7" })
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "size-12 shrink-0 overflow-hidden rounded-lg",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Cover, {
							track,
							live: true,
							className: "size-full"
						})
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "min-w-0 flex-1",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "truncate font-semibold",
							children: track.title
						}), speed !== 1 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
							className: "text-xs font-semibold text-brand",
							children: [speed.toFixed(2), "×"]
						})]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
						type: "button",
						"aria-label": repeat === "off" ? "Repeat off" : repeat === "one" ? "Repeat song" : "Loop section",
						className: cn("press grid size-11 place-items-center", repeat !== "off" && "text-brand"),
						onClick: () => {
							const order = [
								"off",
								"one",
								"section"
							];
							const next = order[(order.indexOf(repeat) + 1) % order.length] ?? "off";
							useHalve.setState({ repeat: next });
						},
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Repeat, { className: "size-5" })
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
						type: "button",
						"aria-label": "Song options",
						className: "press grid size-11 place-items-center",
						onClick: () => useHalve.setState({
							sheet: "menu",
							menuTrackId: track.id
						}),
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(EllipsisVertical, { className: "size-5" })
					})
				]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ChordStrip, {
				track,
				position
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "min-h-0 flex-1 overflow-y-auto",
				children: [
					loading && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex items-center gap-3 px-5 py-8 text-soft",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "spinner" }), track.source === "youtube" ? "Opening YouTube…" : track.source === "studio" ? "Preparing stems…" : "Splitting stems…"]
					}),
					failed && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "px-5 py-6",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "text-sm leading-relaxed text-soft",
							children: snap.error
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
							type: "button",
							className: "press mt-4 h-11 rounded-full bg-brand px-4 font-semibold text-onbrand",
							onClick: () => void playTrackById(track.id),
							children: "Try again"
						})]
					}),
					!loading && !failed && tool === "mix" && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Mixer, { track }),
					!loading && !failed && tool === "lyrics" && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(LyricsPane, {
						track,
						position
					}),
					!loading && !failed && tool === "sections" && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(SectionsPane, {
						track,
						position
					}),
					!loading && !failed && tool === "chords" && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ChordsPane, {
						track,
						position
					}),
					track.musicalKey && tool === "mix" && !loading && !failed && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
						className: "px-5 pb-4 text-sm text-dim",
						children: [
							"Key ",
							transposeKey(track.musicalKey, track.source === "youtube" ? 0 : practice?.semitones ?? 0),
							" · ",
							track.bpm,
							" BPM"
						]
					})
				]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "px-5 pt-2",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Slider, {
					tone: "ink",
					min: 0,
					max: duration > 0 ? duration : 1,
					step: .1,
					value: Math.min(position, duration > 0 ? duration : 0),
					label: "Seek",
					onChange: (value) => {
						if (duration > 0) getEngine().seek(value);
					}
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex justify-between text-xs text-soft",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: formatTime(position) }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: ["-", formatTime(Math.max(0, duration - position))] })]
				})]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "flex items-center justify-between px-4 py-1",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
						type: "button",
						"aria-label": "Metronome",
						"aria-pressed": metronome,
						className: cn("press grid size-12 place-items-center", metronome && "text-brand"),
						onClick: () => {
							getEngine().arm();
							patchSettings({ metronome: !metronome });
						},
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Timer, { className: "size-6" })
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
						type: "button",
						"aria-label": "Previous",
						className: "press grid size-12 place-items-center",
						onClick: playPrev,
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(SkipBack, { className: "size-7 fill-current" })
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
						type: "button",
						"aria-label": playing ? "Pause" : "Play",
						className: "press grid size-14 place-items-center",
						onClick: togglePlayback,
						children: playing ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Pause, { className: "size-8 fill-current" }) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Play, { className: "size-8 fill-current" })
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
						type: "button",
						"aria-label": "Next",
						className: "press grid size-12 place-items-center",
						onClick: playNext,
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(SkipForward, { className: "size-7 fill-current" })
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
						type: "button",
						"aria-label": "Speed and pitch",
						className: "press grid size-12 place-items-center",
						onClick: () => useHalve.setState({ sheet: "pitch" }),
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Hash, { className: "size-6" })
					})
				]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "safe-bottom flex items-center gap-3 px-4",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "flex flex-1 items-center justify-between rounded-full bg-card p-1.5",
					children: TOOLS.map((item) => {
						const Icon = item.icon;
						const on = tool === item.id;
						return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
							type: "button",
							"aria-label": item.label,
							"aria-pressed": on,
							onClick: () => setTool(item.id),
							className: cn("press grid size-11 flex-1 place-items-center rounded-full", on && "bg-brand text-onbrand"),
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Icon, { className: "size-5" })
						}, item.id);
					})
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
					type: "button",
					"aria-label": "Share",
					className: "press grid size-12 place-items-center rounded-full bg-card",
					onClick: () => useHalve.setState({ sheet: "share" }),
					children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Share, { className: "size-5" })
				})]
			})
		]
	});
}
function PitchControls() {
	const track = useHalve((state) => state.tracks.find((item) => item.id === state.activeTrackId) ?? null);
	const practice = useHalve((state) => track ? state.practice[track.id] : void 0);
	const patchTrack = useHalve((state) => state.patchTrack);
	if (!track) return null;
	const speed = practice?.speed ?? 1;
	const semis = practice?.semitones ?? 0;
	const stems = track.source !== "youtube";
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "space-y-5",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "mb-1 flex justify-between text-sm",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Speed" }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
						className: "text-brand",
						children: [speed.toFixed(2), "×"]
					})]
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Slider, {
					min: .5,
					max: 1.5,
					step: .05,
					value: speed,
					label: "Speed",
					onChange: setActiveSpeed
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "mt-2 flex gap-2",
					children: [
						.75,
						1,
						1.25
					].map((preset) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
						type: "button",
						className: "press h-10 flex-1 rounded-full bg-chip text-sm font-semibold",
						onClick: () => setActiveSpeed(preset),
						children: preset === 1 ? "Normal" : `${preset}×`
					}, preset))
				})
			] }),
			stems ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "mb-1 flex justify-between text-sm",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Pitch" }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
						className: "text-brand",
						children: [
							semis > 0 ? `+${semis}` : semis,
							" ",
							track.musicalKey ? `· ${transposeKey(track.musicalKey, semis)}` : "st"
						]
					})]
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Slider, {
					min: -6,
					max: 6,
					step: 1,
					value: semis,
					label: "Pitch in semitones",
					onChange: setActivePitch
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
					className: "mt-2 text-sm text-soft",
					children: "Pitch stays put when you change speed."
				})
			] }) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
				className: "text-sm leading-relaxed text-soft",
				children: "On YouTube, speed changes pitch too. Uploads and studio songs can be slowed without dropping the key."
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "mb-1 flex justify-between text-sm",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Metronome" }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: [track.bpm, " BPM"] })]
			}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Slider, {
				min: 40,
				max: 220,
				step: 1,
				value: track.bpm,
				label: "Metronome tempo",
				onChange: (value) => patchTrack(track.id, { bpm: Math.round(value) })
			})] })
		]
	});
}
var initial = {
	state: "idle",
	seconds: 0,
	level: 0,
	error: null
};
var snap = initial;
var recorder = null;
var stream = null;
var chunks = [];
var startedAt = 0;
var raf = 0;
var analyser = null;
var context = null;
var lastEmit = 0;
var stopping = false;
var listeners = /* @__PURE__ */ new Set();
function emit(force = false) {
	const now = performance.now();
	if (!force && now - lastEmit < 120) return;
	lastEmit = now;
	const current = snap;
	for (const listener of listeners) listener(current);
}
function micMessage(error) {
	const name = error instanceof DOMException ? error.name : "";
	if (name === "NotAllowedError" || name === "PermissionDeniedError") return "Microphone permission was blocked. Allow the mic and try again.";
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
	closing?.close().catch(() => void 0);
}
function pump() {
	if (snap.state !== "recording") return;
	const seconds = (performance.now() - startedAt) / 1e3;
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
	snap = {
		...snap,
		seconds,
		level
	};
	emit();
	if (seconds >= 300) {
		stopRecording();
		return;
	}
	raf = requestAnimationFrame(pump);
}
function subscribeRec(listener) {
	listeners.add(listener);
	listener(snap);
	return () => {
		listeners.delete(listener);
	};
}
function useRecorder() {
	const [value, setValue] = (0, import_react.useState)(initial);
	(0, import_react.useEffect)(() => subscribeRec(setValue), []);
	return value;
}
async function startRecording() {
	if (snap.state === "recording" || stopping) return;
	snap = {
		...snap,
		error: null
	};
	emit(true);
	if (!navigator.mediaDevices?.getUserMedia) {
		snap = {
			...snap,
			error: "This browser doesn't support recording."
		};
		emit(true);
		return;
	}
	try {
		stream = await navigator.mediaDevices.getUserMedia({ audio: true });
	} catch (error) {
		snap = {
			...snap,
			error: micMessage(error)
		};
		emit(true);
		return;
	}
	try {
		context = new window.AudioContext();
		const source = context.createMediaStreamSource(stream);
		analyser = context.createAnalyser();
		analyser.fftSize = 256;
		source.connect(analyser);
		const mime = MediaRecorder.isTypeSupported("audio/webm;codecs=opus") ? "audio/webm;codecs=opus" : "";
		recorder = new MediaRecorder(stream, mime ? { mimeType: mime } : void 0);
		chunks = [];
		recorder.ondataavailable = (event) => {
			if (event.data.size) chunks.push(event.data);
		};
		recorder.start();
		startedAt = performance.now();
		snap = {
			state: "recording",
			seconds: 0,
			level: 0,
			error: null
		};
		emit(true);
		pump();
	} catch {
		cleanup();
		snap = {
			...initial,
			error: "Couldn't start recording."
		};
		emit(true);
	}
}
async function stopRecording() {
	if (!recorder || snap.state !== "recording" || stopping) return null;
	stopping = true;
	const active = recorder;
	const blob = await new Promise((resolve) => {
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
	return {
		blob,
		seconds
	};
}
function cancelRecording() {
	if (recorder && snap.state === "recording") try {
		recorder.onstop = null;
		recorder.stop();
	} catch {}
	cleanup();
	stopping = false;
	snap = { ...initial };
	emit(true);
}
var createSsrRpc = (functionId) => {
	const url = "/_serverFn/" + functionId;
	const serverFnMeta = { id: functionId };
	const fn = async (...args) => {
		return (await getServerFnById(functionId, { origin: "server" }))(...args);
	};
	return Object.assign(fn, {
		url,
		serverFnMeta,
		[TSS_SERVER_FUNCTION]: true
	});
};
var fetchVideoMeta = createServerFn({ method: "POST" }).validator((input) => {
	if (!input || typeof input !== "object" || !("url" in input) || typeof input.url !== "string") throw new Error("Missing link");
	const url = input.url.trim();
	if (url.length < 3 || url.length > 600) throw new Error("That link doesn't look right.");
	return { url };
}).handler(createSsrRpc("5f3558705302a3fc663e49bdbee85cd63a7e0e8347e988d2198a7b70254bf0ed"));
var field = "w-full rounded-2xl bg-chip px-4 py-3 text-base text-ink outline-none placeholder:text-dim";
function Splash() {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
		className: "grid flex-1 place-items-center px-6 text-center",
		children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
			className: "text-3xl font-semibold tracking-tight",
			children: "Halve"
		}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
			className: "mt-2 text-soft",
			children: "Your stems, ready when you are."
		})] })
	});
}
function Eq() {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
		className: "flex h-3 w-3 shrink-0 items-end gap-0.5",
		"aria-hidden": true,
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "eq-bar h-full w-0.5 bg-brand" }),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "eq-bar h-full w-0.5 bg-brand" }),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "eq-bar h-full w-0.5 bg-brand" })
		]
	});
}
function Sheet({ title, children, onClose }) {
	(0, import_react.useEffect)(() => {
		const onKey = (event) => {
			if (event.key === "Escape") onClose();
		};
		window.addEventListener("keydown", onKey);
		return () => window.removeEventListener("keydown", onKey);
	}, [onClose]);
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
		className: "absolute inset-0 z-30 flex flex-col justify-end bg-stage/75",
		onClick: onClose,
		role: "presentation",
		children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			role: "dialog",
			"aria-label": title,
			className: "sheet-panel safe-bottom max-h-[85%] overflow-y-auto rounded-t-3xl bg-card px-5 pt-3",
			onClick: (event) => event.stopPropagation(),
			children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "mx-auto mb-4 h-1 w-10 rounded-full bg-chip-2" }),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
					className: "mb-4 text-lg font-semibold",
					children: title
				}),
				children
			]
		})
	});
}
function Library({ snap }) {
	const tracks = useHalve((state) => state.tracks);
	const query = useHalve((state) => state.query);
	const sourceFilter = useHalve((state) => state.sourceFilter);
	const sortKey = useHalve((state) => state.sortKey);
	const sortDir = useHalve((state) => state.sortDir);
	const searchOpen = useHalve((state) => state.searchOpen);
	const activeTrackId = useHalve((state) => state.activeTrackId);
	const list = visibleTracks({
		tracks,
		query,
		sourceFilter,
		sortKey,
		sortDir
	});
	const totalForFilter = visibleTracks({
		tracks,
		query: "",
		sourceFilter,
		sortKey,
		sortDir
	}).length;
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "flex min-h-0 flex-1 flex-col",
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("header", {
			className: "px-5 pt-6",
			children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex items-center justify-between",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h1", {
						className: "text-4xl font-bold tracking-tight",
						children: "Play"
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
						type: "button",
						"aria-label": searchOpen ? "Close search" : "Search",
						className: "press grid size-11 place-items-center",
						onClick: () => useHalve.setState({
							searchOpen: !searchOpen,
							query: searchOpen ? "" : query
						}),
						children: searchOpen ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(X, { className: "size-6" }) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Search, { className: "size-6" })
					})]
				}),
				searchOpen && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
					autoFocus: true,
					value: query,
					onChange: (event) => useHalve.setState({ query: event.target.value }),
					placeholder: "Search songs",
					"aria-label": "Search songs",
					className: `mt-3 ${field}`
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "mt-5 flex gap-3",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
						type: "button",
						className: "press flex h-14 flex-1 items-center justify-center gap-3 rounded-2xl bg-chip text-base font-semibold",
						onClick: () => useHalve.setState({ sheet: "record" }),
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "size-4 rounded-full bg-rec" }), "Record"]
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
						type: "button",
						className: "press flex h-14 flex-1 items-center justify-center gap-3 rounded-2xl bg-chip text-base font-semibold",
						onClick: () => useHalve.setState({ sheet: "add" }),
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Plus, { className: "size-5" }), "Add"]
					})]
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "mt-5 flex items-center justify-between pb-2",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
						type: "button",
						className: "press flex h-11 items-center gap-2 text-sm font-semibold",
						onClick: () => useHalve.setState({ sheet: "filter" }),
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ListFilter, { className: "size-4" }),
							filterLabel(sourceFilter),
							" (",
							query ? list.length : totalForFilter,
							")"
						]
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
						type: "button",
						className: "press flex h-11 items-center gap-1 text-sm text-soft",
						onClick: () => useHalve.setState({ sheet: "sort" }),
						children: [sortLabel(sortKey), sortDir === "desc" ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ArrowDown, { className: "size-4" }) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ArrowUp, { className: "size-4" })]
					})]
				})
			]
		}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "min-h-0 flex-1 overflow-y-auto pb-2",
			children: [list.length === 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "px-5 py-16 text-center",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
					className: "font-semibold",
					children: "Nothing in this list"
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
					className: "mt-2 text-sm text-soft",
					children: "Add a YouTube link or upload a song to split."
				})]
			}), list.map((track) => {
				const current = track.id === activeTrackId;
				const playing = current && snap.status === "playing";
				return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex items-center gap-1 px-3 py-1.5",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
						type: "button",
						className: "press flex min-w-0 flex-1 items-center gap-3 rounded-xl px-2 py-1 text-left",
						onClick: () => void playTrackById(track.id),
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
							className: "size-12 shrink-0 overflow-hidden rounded-lg",
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Cover, {
								track,
								className: "size-full"
							})
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
							className: "min-w-0",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
								className: cn("flex min-w-0 items-center gap-2 font-semibold", current && "text-brand"),
								children: [playing && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Eq, {}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "truncate",
									children: track.title
								})]
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "block truncate text-sm text-soft",
								children: track.artist
							})]
						})]
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
						type: "button",
						"aria-label": `Options for ${track.title}`,
						className: "press grid size-11 shrink-0 place-items-center text-soft",
						onClick: () => useHalve.setState({
							sheet: "menu",
							menuTrackId: track.id
						}),
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(EllipsisVertical, { className: "size-5" })
					})]
				}, track.id);
			})]
		})]
	});
}
function Setlists() {
	const setlists = useHalve((state) => state.setlists);
	const tracks = useHalve((state) => state.tracks);
	const openId = useHalve((state) => state.setlistOpenId);
	const [name, setName] = (0, import_react.useState)("");
	const open = setlists.find((list) => list.id === openId) ?? null;
	if (open) {
		const songs = open.trackIds.map((id) => tracks.find((track) => track.id === id)).filter((track) => Boolean(track));
		return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "flex min-h-0 flex-1 flex-col",
			children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("header", {
					className: "flex items-center gap-1 px-2 pt-4",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
						type: "button",
						"aria-label": "Back",
						className: "press grid size-11 place-items-center",
						onClick: () => useHalve.setState({ setlistOpenId: null }),
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ChevronLeft, { className: "size-6" })
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("h1", {
						className: "min-w-0 flex-1 truncate text-2xl font-bold",
						children: open.name
					})]
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex gap-2 px-5 py-3",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
						type: "button",
						disabled: songs.length === 0,
						className: "press h-11 flex-1 rounded-full bg-brand font-semibold text-onbrand disabled:opacity-40",
						onClick: () => {
							const first = songs[0];
							if (first) playTrackById(first.id, songs.map((song) => song.id));
						},
						children: "Play"
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
						type: "button",
						className: "press h-11 flex-1 rounded-full bg-chip font-semibold",
						onClick: () => useHalve.setState({ sheet: "fill-setlist" }),
						children: "Add songs"
					})]
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "min-h-0 flex-1 overflow-y-auto px-3 pb-4",
					children: [
						songs.length === 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "px-2 py-8 text-sm text-soft",
							children: "This setlist is empty."
						}),
						songs.map((track, index) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex items-center gap-2 px-2 py-2",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
									type: "button",
									className: "min-w-0 flex-1 truncate text-left font-medium",
									onClick: () => void playTrackById(track.id, songs.map((song) => song.id)),
									children: track.title
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
									type: "button",
									"aria-label": "Move up",
									className: "grid size-10 place-items-center text-soft",
									onClick: () => useHalve.getState().moveInSetlist(open.id, track.id, -1),
									disabled: index === 0,
									children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ArrowUp, { className: "size-4" })
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
									type: "button",
									"aria-label": "Move down",
									className: "grid size-10 place-items-center text-soft",
									onClick: () => useHalve.getState().moveInSetlist(open.id, track.id, 1),
									disabled: index === songs.length - 1,
									children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ArrowDown, { className: "size-4" })
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
									type: "button",
									"aria-label": `Remove ${track.title}`,
									className: "grid size-10 place-items-center text-dim",
									onClick: () => useHalve.getState().toggleInSetlist(open.id, track.id),
									children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(X, { className: "size-4" })
								})
							]
						}, track.id)),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
							type: "button",
							className: "press mt-4 px-2 text-sm text-rec",
							onClick: () => useHalve.getState().deleteSetlist(open.id),
							children: "Delete setlist"
						})
					]
				})
			]
		});
	}
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "flex min-h-0 flex-1 flex-col",
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("header", {
			className: "px-5 pt-6",
			children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h1", {
				className: "text-4xl font-bold tracking-tight",
				children: "Setlists"
			}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("form", {
				className: "mt-5 flex gap-2",
				onSubmit: (event) => {
					event.preventDefault();
					const id = useHalve.getState().createSetlist(name);
					setName("");
					useHalve.setState({ setlistOpenId: id });
				},
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
					value: name,
					onChange: (event) => setName(event.target.value),
					placeholder: "New setlist",
					"aria-label": "New setlist name",
					className: field
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
					type: "submit",
					"aria-label": "Create setlist",
					className: "press grid size-12 shrink-0 place-items-center rounded-full bg-brand text-onbrand",
					children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Plus, { className: "size-5" })
				})]
			})]
		}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "min-h-0 flex-1 overflow-y-auto px-5 py-4",
			children: [setlists.length === 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
				className: "py-10 text-sm text-soft",
				children: "Group songs for a service, a practice, or a set."
			}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "space-y-3",
				children: setlists.map((list) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
					type: "button",
					className: "press flex w-full items-center justify-between rounded-2xl bg-chip px-4 py-4 text-left",
					onClick: () => useHalve.setState({ setlistOpenId: list.id }),
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
						className: "block font-semibold",
						children: list.name
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
						className: "text-sm text-soft",
						children: [list.trackIds.length, " songs"]
					})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ListMusic, { className: "size-5 text-soft" })]
				}, list.id))
			})]
		})]
	});
}
function Profile() {
	const settings = useHalve((state) => state.settings);
	const tracks = useHalve((state) => state.tracks);
	const setlists = useHalve((state) => state.setlists);
	const seconds = useHalve((state) => state.secondsPlayed);
	const patchSettings = useHalve((state) => state.patchSettings);
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "min-h-0 flex-1 overflow-y-auto px-5 pt-6 pb-6",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h1", {
				className: "text-4xl font-bold tracking-tight",
				children: "Profile"
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "mt-6 flex items-center gap-4",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "grid size-16 place-items-center rounded-full bg-brand text-2xl font-semibold text-onbrand",
					children: (settings.name.trim() || "L").slice(0, 1).toUpperCase()
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "min-w-0 flex-1",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
						className: "text-xs font-semibold tracking-wide text-dim uppercase",
						htmlFor: "display-name",
						children: "Display name"
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
						id: "display-name",
						value: settings.name,
						maxLength: 32,
						onChange: (event) => patchSettings({ name: event.target.value }),
						onBlur: () => {
							if (!settings.name.trim()) patchSettings({ name: "Listener" });
						},
						className: "mt-1 w-full bg-transparent text-xl font-semibold outline-none"
					})]
				})]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("dl", {
				className: "mt-8 grid grid-cols-3 gap-2 text-center",
				children: [
					[String(tracks.length), "Songs"],
					[String(setlists.length), "Setlists"],
					[formatPractice(seconds), "Played"]
				].map(([value, label]) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "rounded-2xl bg-chip px-2 py-4",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("dt", {
						className: "text-xs text-soft",
						children: label
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("dd", {
						className: "mt-1 text-sm font-semibold",
						children: value
					})]
				}, label))
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "mt-8 space-y-3 text-sm leading-relaxed text-soft",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "font-semibold text-ink",
						children: "How Halve splits a song"
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", { children: "Studio songs are real separate vocals, drums, bass, and other. Move a fader and that part follows." }),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", { children: "Uploads and recordings are split into bands. With every fader up, you hear the original." }),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", { children: "YouTube plays the real video. Use speed, loop, the metronome, lyrics, and sections while you practice." })
				]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "mt-8 flex flex-col gap-3",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
					type: "button",
					className: "press h-12 rounded-full bg-chip font-semibold",
					onClick: () => useHalve.getState().restoreStudio(),
					children: "Restore studio songs"
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
					type: "button",
					className: "press h-12 rounded-full bg-chip font-semibold text-rec",
					onClick: () => useHalve.setState({ sheet: "reset" }),
					children: "Reset library"
				})]
			})
		]
	});
}
function AddSheet() {
	const [url, setUrl] = (0, import_react.useState)("");
	const [error, setError] = (0, import_react.useState)("");
	const [busy, setBusy] = (0, import_react.useState)(false);
	const fileRef = (0, import_react.useRef)(null);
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
			playTrackById(existing.id);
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
			cover: "a"
		});
		useHalve.setState({ sheet: null });
		showToast("Added to your library");
		playTrackById(trackId);
		try {
			const meta = await fetchVideoMeta({ data: { url } });
			if (meta.ok) useHalve.getState().patchTrack(trackId, {
				title: meta.title,
				artist: meta.author,
				thumbnail: meta.thumbnail
			});
		} catch {}
	}
	async function onFile(file) {
		if (!file) return;
		if (file.size > 47185920) {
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
				cover: "b"
			});
			useHalve.setState({ sheet: null });
			showToast("Added to your library");
			playTrackById(id);
		} catch (caught) {
			setError(errorText(caught, "Couldn't save that file on this device."));
		} finally {
			setBusy(false);
		}
	}
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "space-y-4 pb-2",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("form", {
				className: "space-y-3",
				onSubmit: (event) => {
					event.preventDefault();
					addYouTube();
				},
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
						className: "block text-sm text-soft",
						htmlFor: "yt-url",
						children: "YouTube link"
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
						id: "yt-url",
						value: url,
						onChange: (event) => {
							setUrl(event.target.value);
							setError("");
						},
						inputMode: "url",
						autoCapitalize: "off",
						autoCorrect: "off",
						spellCheck: false,
						placeholder: "https://youtu.be/…",
						className: field
					}),
					error && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						role: "alert",
						className: "text-sm text-rec",
						children: error
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex gap-2",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
							type: "button",
							className: "press grid size-12 place-items-center rounded-full bg-chip",
							"aria-label": "Paste link",
							onClick: () => {
								navigator.clipboard.readText().then((text) => {
									setUrl(text);
									setError("");
								}).catch(() => setError("Clipboard is blocked. Long-press the field and paste."));
							},
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Link2, { className: "size-5" })
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
							type: "submit",
							className: "press h-12 flex-1 rounded-full bg-brand font-semibold text-onbrand",
							children: "Add link"
						})]
					})
				]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "flex items-center gap-3 text-xs tracking-wide text-dim uppercase",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "h-px flex-1 bg-line" }),
					"or",
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "h-px flex-1 bg-line" })
				]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
				type: "button",
				disabled: busy,
				className: "press flex h-12 w-full items-center justify-center gap-2 rounded-full bg-chip font-semibold disabled:opacity-50",
				onClick: () => fileRef.current?.click(),
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Upload, { className: "size-5" }), busy ? "Saving…" : "Upload audio"]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
				ref: fileRef,
				type: "file",
				accept: "audio/*,.mp3,.wav,.m4a,.aac,.ogg,.flac,.webm",
				className: "hidden",
				onChange: (event) => {
					const file = event.target.files?.[0];
					event.target.value = "";
					onFile(file);
				}
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
				className: "text-sm leading-relaxed text-dim",
				children: "A valid YouTube link is added right away and plays in Halve. Uploads get stem faders."
			})
		]
	});
}
function RecordSheet() {
	const rec = useRecorder();
	const active = useHalve((state) => state.tracks.find((track) => track.id === state.activeTrackId) ?? null);
	const showToast = useHalve((state) => state.showToast);
	const [playAlong, setPlayAlong] = (0, import_react.useState)(Boolean(active));
	const [busy, setBusy] = (0, import_react.useState)(false);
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
					title: `Take ${(/* @__PURE__ */ new Date()).toLocaleTimeString([], {
						hour: "numeric",
						minute: "2-digit"
					})}`,
					artist: useHalve.getState().settings.name || "Recording",
					source: "recording",
					addedAt: Date.now(),
					duration: take.seconds,
					bpm: active?.bpm ?? 100,
					musicalKey: "",
					lyrics: "",
					sections: [],
					chords: [],
					cover: "c"
				});
				useHalve.setState({ sheet: null });
				showToast("Recording saved");
				playTrackById(id);
			} catch (caught) {
				showToast(errorText(caught, "Couldn't save the recording."));
			} finally {
				setBusy(false);
			}
			return;
		}
		if (playAlong && active) {
			const snap = getEngine().getSnap();
			if (snap.trackId !== active.id || snap.status !== "playing") playQueueIndex(active.id);
		}
		await startRecording();
	}
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "pb-2",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
				className: "text-sm leading-relaxed text-soft",
				children: "Use headphones so the backing track doesn't leak into the take."
			}),
			active && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
				type: "button",
				"aria-pressed": playAlong,
				onClick: () => setPlayAlong((value) => !value),
				className: cn("press mt-4 flex h-12 w-full items-center justify-between rounded-2xl bg-chip px-4", playAlong && "ring-2 ring-brand"),
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
					className: "truncate text-sm",
					children: ["Play along with ", active.title]
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
					className: cn("grid size-6 place-items-center rounded-full", playAlong ? "bg-brand text-onbrand" : "bg-chip-2"),
					children: playAlong && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Check, { className: "size-4" })
				})]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "mt-6 h-2 overflow-hidden rounded-full bg-chip-2",
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "h-full bg-brand",
					style: { width: `${Math.round(rec.level * 100)}%` }
				})
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
				className: "mt-3 text-center text-sm text-soft",
				children: rec.state === "recording" ? formatTime(rec.seconds) : "Ready"
			}),
			rec.error && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
				role: "alert",
				className: "mt-3 text-center text-sm text-rec",
				children: rec.error
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "mt-5 flex justify-center",
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
					type: "button",
					disabled: busy,
					"aria-label": rec.state === "recording" ? "Stop recording" : "Start recording",
					className: cn("press grid size-24 place-items-center rounded-full", rec.state === "recording" ? "bg-rec" : "bg-chip"),
					onClick: () => void toggle(),
					children: rec.state === "recording" ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "size-7 rounded-md bg-ink" }) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "size-8 rounded-full bg-rec" })
				})
			})
		]
	});
}
function ShareSheet() {
	const track = useHalve((state) => state.tracks.find((item) => item.id === state.activeTrackId) ?? null);
	const showToast = useHalve((state) => state.showToast);
	const [busy, setBusy] = (0, import_react.useState)(false);
	if (!track) return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
		className: "pb-4 text-sm text-soft",
		children: "Nothing is selected."
	});
	async function copy(text) {
		try {
			await navigator.clipboard.writeText(text);
			showToast("Copied");
		} catch {
			showToast("Couldn't copy from this browser.");
		}
	}
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "space-y-3 pb-2",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
				type: "button",
				className: "press h-12 w-full rounded-full bg-chip font-semibold",
				onClick: () => void copy(`${track.title} — ${track.artist}`),
				children: "Copy title"
			}),
			track.youtubeId && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
				type: "button",
				className: "press h-12 w-full rounded-full bg-chip font-semibold",
				onClick: () => void copy(`https://youtu.be/${track.youtubeId}`),
				children: "Copy YouTube link"
			}),
			track.source !== "youtube" && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
				type: "button",
				disabled: busy,
				className: "press h-12 w-full rounded-full bg-brand font-semibold text-onbrand disabled:opacity-50",
				onClick: () => {
					setBusy(true);
					getEngine().exportWav().then((blob) => {
						const link = document.createElement("a");
						const safe = track.title.replace(/[^\w\s-]+/g, "").trim() || "mix";
						link.href = URL.createObjectURL(blob);
						link.download = `${safe}.wav`;
						link.click();
						URL.revokeObjectURL(link.href);
						showToast("Mix downloaded");
					}).catch((caught) => showToast(errorText(caught, "Couldn't export that mix."))).finally(() => setBusy(false));
				},
				children: busy ? "Rendering mix…" : "Download stem mix"
			}),
			"share" in navigator && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
				type: "button",
				className: "press h-12 w-full rounded-full bg-chip font-semibold",
				onClick: () => {
					const url = track.youtubeId ? `https://youtu.be/${track.youtubeId}` : void 0;
					navigator.share({
						title: track.title,
						text: `${track.title} — ${track.artist}`,
						url
					}).catch(() => void 0);
				},
				children: "Share…"
			})
		]
	});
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
	if (sheet === "add") return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Sheet, {
		title: "Add",
		onClose: close,
		children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(AddSheet, {})
	});
	if (sheet === "record") return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Sheet, {
		title: "Record",
		onClose: close,
		children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(RecordSheet, {})
	});
	if (sheet === "filter") return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Sheet, {
		title: "Show",
		onClose: close,
		children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
			className: "space-y-2 pb-2",
			children: [
				"all",
				"studio",
				"youtube",
				"upload",
				"recording"
			].map((filter) => {
				const count = filter === "all" ? tracks.length : tracks.filter((track) => track.source === filter).length;
				return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
					type: "button",
					className: cn("press flex h-12 w-full items-center justify-between rounded-2xl px-4", sourceFilter === filter ? "bg-brand text-onbrand" : "bg-chip"),
					onClick: () => useHalve.setState({
						sourceFilter: filter,
						sheet: null
					}),
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: filterLabel(filter) }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: count })]
				}, filter);
			})
		})
	});
	if (sheet === "sort") return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Sheet, {
		title: "Sort",
		onClose: close,
		children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
			className: "space-y-2 pb-2",
			children: [
				"added",
				"title",
				"artist"
			].map((key) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
				type: "button",
				className: cn("press flex h-12 w-full items-center justify-between rounded-2xl px-4", sortKey === key ? "bg-brand text-onbrand" : "bg-chip"),
				onClick: () => {
					const state = useHalve.getState();
					if (state.sortKey === key) useHalve.setState({
						sortDir: state.sortDir === "asc" ? "desc" : "asc",
						sheet: null
					});
					else useHalve.setState({
						sortKey: key,
						sortDir: key === "added" ? "desc" : "asc",
						sheet: null
					});
				},
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: sortLabel(key) }), sortKey === key && (useHalve.getState().sortDir === "desc" ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ArrowDown, { className: "size-4" }) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ArrowUp, { className: "size-4" }))]
			}, key))
		})
	});
	if (sheet === "menu" && menuTrack) return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Sheet, {
		title: menuTrack.title,
		onClose: close,
		children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "space-y-2 pb-2",
			children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
					type: "button",
					className: "press h-12 w-full rounded-full bg-brand font-semibold text-onbrand",
					onClick: () => void playTrackById(menuTrack.id),
					children: "Play"
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
					type: "button",
					className: "press h-12 w-full rounded-full bg-chip font-semibold",
					onClick: () => useHalve.setState({ sheet: "setlist-pick" }),
					children: "Add to setlist"
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
					type: "button",
					className: "press h-12 w-full rounded-full bg-chip font-semibold",
					onClick: () => useHalve.setState({ sheet: "rename" }),
					children: "Rename"
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
					type: "button",
					className: "press h-12 w-full rounded-full bg-chip font-semibold text-rec",
					onClick: () => useHalve.setState({ sheet: "delete" }),
					children: "Remove"
				})
			]
		})
	});
	if (sheet === "rename" && menuTrack) return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Sheet, {
		title: "Rename",
		onClose: close,
		children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(RenameForm, {
			track: menuTrack,
			onDone: close
		})
	});
	if (sheet === "delete" && menuTrack) return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Sheet, {
		title: "Remove song",
		onClose: close,
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
			className: "text-sm leading-relaxed text-soft",
			children: [
				"Remove ",
				menuTrack.title,
				" from this device?",
				menuTrack.source === "studio" ? " You can restore studio songs from Profile." : ""
			]
		}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
			type: "button",
			className: "press mt-4 flex h-12 w-full items-center justify-center gap-2 rounded-full bg-rec font-semibold",
			onClick: () => {
				if (getEngine().getSnap().trackId === menuTrack.id) getEngine().stop();
				useHalve.getState().deleteTrack(menuTrack.id);
				if (menuTrack.source === "upload" || menuTrack.source === "recording") idbDel(menuTrack.id);
				useHalve.getState().showToast("Removed");
			},
			children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Trash2, { className: "size-4" }), "Remove"]
		})]
	});
	if (sheet === "setlist-pick" && menuTrack) return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Sheet, {
		title: "Setlists",
		onClose: close,
		children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "space-y-2 pb-2",
			children: [setlists.length === 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
				className: "text-sm text-soft",
				children: "Create a setlist first."
			}), setlists.map((list) => {
				const on = list.trackIds.includes(menuTrack.id);
				return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
					type: "button",
					className: "press flex h-12 w-full items-center justify-between rounded-2xl bg-chip px-4",
					onClick: () => useHalve.getState().toggleInSetlist(list.id, menuTrack.id),
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
						className: "truncate",
						children: list.name
					}), on && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Check, { className: "size-4 text-brand" })]
				}, list.id);
			})]
		})
	});
	if (sheet === "fill-setlist" && setlistOpenId) return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Sheet, {
		title: "Add songs",
		onClose: close,
		children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
			className: "space-y-2 pb-2",
			children: tracks.map((track) => {
				const on = setlists.find((item) => item.id === setlistOpenId)?.trackIds.includes(track.id);
				return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
					type: "button",
					className: "press flex h-12 w-full items-center justify-between rounded-2xl bg-chip px-4 text-left",
					onClick: () => useHalve.getState().toggleInSetlist(setlistOpenId, track.id),
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
						className: "truncate",
						children: track.title
					}), on && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Check, { className: "size-4 text-brand" })]
				}, track.id);
			})
		})
	});
	if (sheet === "pitch") return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Sheet, {
		title: "Practice",
		onClose: close,
		children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
			className: "pb-4",
			children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(PitchControls, {})
		})
	});
	if (sheet === "share") return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Sheet, {
		title: "Share",
		onClose: close,
		children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ShareSheet, {})
	});
	if (sheet === "reset") return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Sheet, {
		title: "Reset library",
		onClose: close,
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
			className: "text-sm leading-relaxed text-soft",
			children: "This clears YouTube songs, uploads, recordings, and setlists on this device. Studio songs come back."
		}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
			type: "button",
			className: "press mt-4 h-12 w-full rounded-full bg-rec font-semibold",
			onClick: () => {
				getEngine().stop();
				idbClear().catch(() => void 0);
				useHalve.getState().resetToSeed();
				useHalve.getState().showToast("Library reset");
			},
			children: "Reset"
		})]
	});
	return null;
}
function RenameForm({ track, onDone }) {
	const [title, setTitle] = (0, import_react.useState)(track.title);
	const [artist, setArtist] = (0, import_react.useState)(track.artist);
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("form", {
		className: "space-y-3 pb-2",
		onSubmit: (event) => {
			event.preventDefault();
			useHalve.getState().patchTrack(track.id, {
				title: title.trim() || track.title,
				artist: artist.trim() || track.artist
			});
			onDone();
		},
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
				value: title,
				onChange: (event) => setTitle(event.target.value),
				"aria-label": "Title",
				className: field
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
				value: artist,
				onChange: (event) => setArtist(event.target.value),
				"aria-label": "Artist",
				className: field
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
				type: "submit",
				className: "press h-12 w-full rounded-full bg-brand font-semibold text-onbrand",
				children: "Save"
			})
		]
	});
}
function MiniPlayer({ snap }) {
	const track = useHalve((state) => state.tracks.find((item) => item.id === state.activeTrackId) ?? null);
	if (!track) return null;
	const playing = snap.trackId === track.id && snap.status === "playing";
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
		className: "px-3 pb-2",
		children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "flex items-center gap-2 rounded-3xl bg-chip py-2 pr-2 pl-2",
			children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
					type: "button",
					className: "flex min-w-0 flex-1 items-center gap-3 text-left",
					onClick: () => useHalve.setState({ playerOpen: true }),
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
						className: "size-11 shrink-0 overflow-hidden rounded-lg",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Cover, {
							track,
							live: true,
							className: "size-full"
						})
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
						className: "min-w-0",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
							className: "block truncate text-sm font-semibold",
							children: track.title
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
							className: "block truncate text-xs text-soft",
							children: track.artist
						})]
					})]
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
					type: "button",
					"aria-label": playing ? "Pause" : "Play",
					className: "press grid size-11 place-items-center",
					onClick: togglePlayback,
					children: playing ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Pause, { className: "size-5 fill-current" }) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Play, { className: "size-5 fill-current" })
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
					type: "button",
					"aria-label": "Next",
					className: "press grid size-11 place-items-center",
					onClick: playNext,
					children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(SkipForward, { className: "size-5 fill-current" })
				})
			]
		})
	});
}
function BottomNav() {
	const tab = useHalve((state) => state.tab);
	const seen = useHalve((state) => state.seenProfile);
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
		className: "safe-bottom px-3",
		children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("nav", {
			className: "flex rounded-full bg-card p-1.5",
			"aria-label": "Primary",
			children: [
				{
					id: "play",
					label: "Play",
					icon: AudioLines
				},
				{
					id: "setlists",
					label: "Setlists",
					icon: ListMusic
				},
				{
					id: "profile",
					label: "Profile",
					icon: UserRound
				}
			].map((item) => {
				const Icon = item.icon;
				const on = tab === item.id;
				return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
					type: "button",
					"aria-current": on ? "page" : void 0,
					className: cn("press relative flex flex-1 flex-col items-center gap-1 rounded-full py-2 text-xs", on ? "bg-chip-2 text-ink" : "text-soft"),
					onClick: () => useHalve.setState({
						tab: item.id,
						seenProfile: item.id === "profile" ? true : seen,
						playerOpen: false
					}),
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Icon, { className: "size-5" }),
						item.label,
						item.id === "profile" && !seen && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "absolute top-2 right-[30%] size-2 rounded-full bg-brand" })
					]
				}, item.id);
			})
		})
	});
}
function Shell() {
	const tab = useHalve((state) => state.tab);
	const playerOpen = useHalve((state) => state.playerOpen);
	const sheet = useHalve((state) => state.sheet);
	const toast = useHalve((state) => state.toast);
	const [snap, setSnap] = (0, import_react.useState)(EMPTY_SNAP);
	const rec = useRecorder();
	(0, import_react.useEffect)(() => {
		const engine = getEngine();
		const unbind = bindEngine();
		const unsub = engine.subscribe(setSnap);
		const onKey = (event) => {
			const tag = event.target?.tagName;
			if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return;
			if (event.key === "Escape") {
				const state = useHalve.getState();
				if (state.sheet) useHalve.setState({ sheet: null });
				else if (state.playerOpen) useHalve.setState({ playerOpen: false });
			} else if (event.key === " " && tag !== "BUTTON" && tag !== "A") {
				event.preventDefault();
				togglePlayback();
			} else if (event.key === "ArrowRight" && tag !== "BUTTON") getEngine().seek(getEngine().position() + 5);
			else if (event.key === "ArrowLeft" && tag !== "BUTTON") getEngine().seek(Math.max(0, getEngine().position() - 5));
		};
		window.addEventListener("keydown", onKey);
		return () => {
			unbind();
			unsub();
			window.removeEventListener("keydown", onKey);
			cancelRecording();
		};
	}, []);
	(0, import_react.useEffect)(() => {
		if (!("mediaSession" in navigator)) return;
		const track = useHalve.getState().tracks.find((item) => item.id === useHalve.getState().activeTrackId);
		if (!track) return;
		try {
			navigator.mediaSession.metadata = new MediaMetadata({
				title: track.title,
				artist: track.artist,
				album: "Halve",
				artwork: track.thumbnail ? [{
					src: track.thumbnail,
					sizes: "480x360",
					type: "image/jpeg"
				}] : []
			});
			navigator.mediaSession.playbackState = snap.status === "playing" ? "playing" : "paused";
		} catch {}
	}, [snap.status, snap.trackId]);
	(0, import_react.useEffect)(() => {
		if (!("mediaSession" in navigator)) return;
		const set = (action, handler) => {
			try {
				navigator.mediaSession.setActionHandler(action, handler);
			} catch {}
		};
		set("play", () => togglePlayback());
		set("pause", () => getEngine().pause());
		set("nexttrack", () => playNext());
		set("previoustrack", () => playPrev());
	}, []);
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [
		tab === "play" && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Library, { snap }),
		tab === "setlists" && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Setlists, {}),
		tab === "profile" && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Profile, {}),
		rec.state === "recording" && sheet !== "record" && !playerOpen && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
			type: "button",
			className: "mx-5 mb-2 rounded-full bg-rec px-4 py-2 text-sm font-semibold",
			onClick: () => useHalve.setState({ sheet: "record" }),
			children: [
				"Recording ",
				formatTime(rec.seconds),
				" — tap to open"
			]
		}),
		!playerOpen && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(MiniPlayer, { snap }),
		!playerOpen && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(BottomNav, {}),
		playerOpen && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(PlayerView, { snap }),
		/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Sheets, {}),
		toast && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
			className: "pointer-events-none absolute inset-x-0 top-4 z-40 flex justify-center px-6",
			children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
				className: "rounded-full bg-ink px-4 py-2 text-sm font-medium text-canvas",
				children: toast
			})
		})
	] });
}
function HalveApp() {
	const hydrated = useHalve((state) => state.hydrated);
	(0, import_react.useEffect)(() => {
		let cancel = false;
		const run = async () => {
			try {
				await Promise.race([useHalve.persist.rehydrate(), new Promise((resolve) => window.setTimeout(resolve, 1200))]);
			} catch {}
			if (cancel) return;
			useHalve.getState().ensureSeed();
			useHalve.setState({ hydrated: true });
		};
		run();
		return () => {
			cancel = true;
		};
	}, []);
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
		className: "h-dvh bg-stage text-ink",
		children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
			className: "relative mx-auto flex h-full w-full max-w-md flex-col overflow-hidden bg-canvas md:border-x md:border-line",
			children: hydrated ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Shell, {}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Splash, {})
		})
	});
}
function Home() {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(HalveApp, {});
}
export { Home as component };
