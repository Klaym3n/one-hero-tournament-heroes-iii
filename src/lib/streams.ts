export type StreamKind = "youtube" | "twitch" | "kick";

type StreamLinks = { youtubeUrl?: string | null; twitchUrl?: string | null; kickUrl?: string | null };

export type Stream = { kind: StreamKind; label: string; url: string };

/** Wszystkie kanały transmisji gracza w kolejności priorytetu: YouTube, Twitch, Kick. */
export function allStreams(p: StreamLinks | null | undefined): Stream[] {
  if (!p) return [];
  const list: (Stream | null)[] = [
    p.youtubeUrl ? { kind: "youtube", label: "YouTube", url: p.youtubeUrl } : null,
    p.twitchUrl ? { kind: "twitch", label: "Twitch", url: p.twitchUrl } : null,
    p.kickUrl ? { kind: "kick", label: "Kick", url: p.kickUrl } : null,
  ];
  return list.filter((s): s is Stream => s !== null);
}

/** Główny kanał transmisji gracza – przy kilku: YouTube, potem Twitch, potem Kick. */
export function mainStream(p: StreamLinks | null | undefined): Stream | null {
  return allStreams(p)[0] ?? null;
}
