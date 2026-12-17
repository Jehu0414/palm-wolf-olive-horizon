import { n as TSS_SERVER_FUNCTION, t as createServerFn } from "./ssr.mjs";
import { t as parseYouTubeId } from "./youtube-BqyvYZw6.mjs";
// node_modules/.nitro/vite/services/ssr/assets/youtube-meta-D_mhoKV2.js
var createServerRpc = (serverFnMeta, splitImportFn) => {
	const url = "/_serverFn/" + serverFnMeta.id;
	return Object.assign(splitImportFn, {
		url,
		serverFnMeta,
		[TSS_SERVER_FUNCTION]: true
	});
};
function clip(value, max, fallback) {
	const text = typeof value === "string" ? value.replace(/\s+/g, " ").trim() : "";
	if (!text) return fallback;
	return text.slice(0, max);
}
async function readOEmbed(endpoint) {
	const response = await fetch(endpoint, {
		signal: AbortSignal.timeout(5e3),
		headers: { Accept: "application/json" }
	});
	if (!response.ok) return null;
	return await response.json();
}
var fetchVideoMeta_createServerFn_handler = createServerRpc({
	id: "5f3558705302a3fc663e49bdbee85cd63a7e0e8347e988d2198a7b70254bf0ed",
	name: "fetchVideoMeta",
	filename: "src/lib/youtube-meta.ts"
}, (opts) => fetchVideoMeta.__executeServer(opts));
var fetchVideoMeta = createServerFn({ method: "POST" }).validator((input) => {
	if (!input || typeof input !== "object" || !("url" in input) || typeof input.url !== "string") throw new Error("Missing link");
	const url = input.url.trim();
	if (url.length < 3 || url.length > 600) throw new Error("That link doesn't look right.");
	return { url };
}).handler(fetchVideoMeta_createServerFn_handler, async ({ data }) => {
	const id = parseYouTubeId(data.url);
	if (!id) return {
		ok: false,
		error: "Paste a YouTube link, like youtube.com/watch?v=… or youtu.be/…"
	};
	const watch = `https://www.youtube.com/watch?v=${id}`;
	const thumbnail = `https://i.ytimg.com/vi/${id}/hqdefault.jpg`;
	let title = "YouTube video";
	let author = "YouTube";
	try {
		const extra = await readOEmbed(`https://www.youtube.com/oembed?format=json&url=${encodeURIComponent(watch)}`) ?? await readOEmbed(`https://noembed.com/embed?url=${encodeURIComponent(watch)}`);
		if (extra) {
			title = clip(extra.title, 140, title);
			author = clip(extra.author_name, 80, author);
			const thumb = clip(extra.thumbnail_url, 300, "");
			return {
				ok: true,
				id,
				title,
				author,
				thumbnail: thumb.startsWith("https://") ? thumb : thumbnail
			};
		}
	} catch {}
	return {
		ok: true,
		id,
		title,
		author,
		thumbnail
	};
});
export { fetchVideoMeta_createServerFn_handler };
