import { createServerFn } from "@tanstack/react-start";
import { parseYouTubeId } from "@/lib/youtube";

export type VideoMeta = {
  ok: true;
  id: string;
  title: string;
  author: string;
  thumbnail: string;
};

function clip(value: unknown, max: number, fallback: string) {
  const text = typeof value === "string" ? value.replace(/\s+/g, " ").trim() : "";
  if (!text) return fallback;
  return text.slice(0, max);
}

async function readOEmbed(endpoint: string) {
  const response = await fetch(endpoint, {
    signal: AbortSignal.timeout(5000),
    headers: { Accept: "application/json" },
  });
  if (!response.ok) return null;
  const data = (await response.json()) as { title?: unknown; author_name?: unknown; thumbnail_url?: unknown };
  return data;
}

export const fetchVideoMeta = createServerFn({ method: "POST" })
  .validator((input: unknown) => {
    if (!input || typeof input !== "object" || !("url" in input) || typeof input.url !== "string") {
      throw new Error("Missing link");
    }
    const url = input.url.trim();
    if (url.length < 3 || url.length > 600) throw new Error("That link doesn't look right.");
    return { url };
  })
  .handler(async ({ data }): Promise<VideoMeta | { ok: false; error: string }> => {
    const id = parseYouTubeId(data.url);
    if (!id) {
      return { ok: false, error: "Paste a YouTube link, like youtube.com/watch?v=… or youtu.be/…" };
    }
    const watch = `https://www.youtube.com/watch?v=${id}`;
    const thumbnail = `https://i.ytimg.com/vi/${id}/hqdefault.jpg`;
    let title = "YouTube video";
    let author = "YouTube";
    try {
      const primary = await readOEmbed(`https://www.youtube.com/oembed?format=json&url=${encodeURIComponent(watch)}`);
      const extra =
        primary ?? (await readOEmbed(`https://noembed.com/embed?url=${encodeURIComponent(watch)}`));
      if (extra) {
        title = clip(extra.title, 140, title);
        author = clip(extra.author_name, 80, author);
        const thumb = clip(extra.thumbnail_url, 300, "");
        return { ok: true, id, title, author, thumbnail: thumb.startsWith("https://") ? thumb : thumbnail };
      }
    } catch {
      /* Title can still arrive from the player. */
    }
    return { ok: true, id, title, author, thumbnail };
  });
