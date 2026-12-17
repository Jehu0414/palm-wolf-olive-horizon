import { useEffect, useRef, useState } from "react";
import { Mic, Music2 } from "lucide-react";
import type { Track } from "@/lib/model";
import { getYouTubeWrap } from "@/lib/yt";

export function Cover({
  track,
  live = false,
  className = "",
}: {
  track: Track;
  live?: boolean;
  className?: string;
}) {
  const host = useRef<HTMLDivElement>(null);
  const [broken, setBroken] = useState(false);

  useEffect(() => {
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
  }, [live, track.id, track.source]);

  if (live && track.source === "youtube") {
    return <div ref={host} className={`yt-host bg-canvas ${className}`} />;
  }

  if (track.thumbnail && !broken) {
    return (
      <img
        src={track.thumbnail}
        alt=""
        referrerPolicy="no-referrer"
        onError={() => setBroken(true)}
        className={`object-cover ${className}`}
      />
    );
  }

  const icon =
    track.source === "recording" ? (
      <Mic className="size-5" />
    ) : track.source === "upload" ? (
      <Music2 className="size-5" />
    ) : null;

  return <div className={`cover-${track.cover} relative grid place-items-center text-ink ${className}`}>{icon}</div>;
}
