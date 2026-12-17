// node_modules/.nitro/vite/services/ssr/assets/youtube-BqyvYZw6.js
var ID = /^[A-Za-z0-9_-]{11}$/;
function parseYouTubeId(input) {
	const raw = input.trim();
	if (!raw) return null;
	if (ID.test(raw)) return raw;
	let url;
	try {
		url = new URL(raw.includes("://") ? raw : `https://${raw}`);
	} catch {
		return null;
	}
	const host = url.hostname.replace(/^www\./, "").replace(/^m\./, "").toLowerCase();
	if (!(host === "youtu.be" || host === "youtube.com" || host === "music.youtube.com" || host === "youtube-nocookie.com" || host.endsWith(".youtube.com"))) return null;
	if (host === "youtu.be") {
		const id = url.pathname.split("/").filter(Boolean)[0] ?? "";
		return ID.test(id) ? id : null;
	}
	const fromQuery = url.searchParams.get("v");
	if (fromQuery && ID.test(fromQuery)) return fromQuery;
	const parts = url.pathname.split("/").filter(Boolean);
	const marker = parts.findIndex((part) => part === "embed" || part === "shorts" || part === "live" || part === "v");
	const id = marker >= 0 ? parts[marker + 1] ?? "" : "";
	return ID.test(id) ? id : null;
}
export { parseYouTubeId as t };
