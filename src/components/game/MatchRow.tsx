import Link from "next/link";
import type { MatchView } from "@/server/queries";
import { MATCH_STATUS_LABELS, fmtDateTime } from "@/lib/labels";
import { Avatar } from "@/components/ui/Avatar";
import { FitText } from "@/components/ui/FitText";
import { getAssetManifest } from "@/lib/assets";
import { StreamIcon } from "@/components/ui/icons";
import { mainStream } from "@/lib/streams";
import { GameFlags } from "./PlayerFlag";

const STATUS_BADGE: Record<string, string> = {
  PENDING: "badge",
  WAITING: "badge",
  REPORTED: "badge badge-blue",
  DISPUTED: "badge badge-red",
  CONFIRMED: "badge badge-green",
  WALKOVER: "badge badge-green",
};

/** Plakietka statusu meczu; `live` – trwający mecz bez wyniku dostaje „Trwa” zamiast „Do rozegrania”. */
export function StatusBadge({ status, live = false }: { status: MatchView["status"]; live?: boolean }) {
  if (live && status === "PENDING") return <span className="badge">Trwa</span>;
  return <span className={STATUS_BADGE[status]}>{MATCH_STATUS_LABELS[status]}</span>;
}

function Side({ p, winner, align, colors, flags, compact, showFlags, large, showStream }: { p: MatchView["a"]; winner: boolean; align: "left" | "right"; colors: string[] | null; flags: string[]; compact: boolean; showFlags: boolean; large: boolean; showStream: boolean }) {
  if (!p) return <span className={`flex-1 truncate text-cream-dim italic ${align === "right" ? "text-right" : ""}`}>TBD</span>;
  const nickClass = `${large ? "text-[15px] font-bold" : ""} ${winner ? "font-bold text-gold-light" : ""} ${p.status !== "ACTIVE" ? "line-through opacity-60" : ""}`;
  const stream = showStream ? mainStream(p) : null;
  return (
    <span className={`flex min-w-0 flex-1 items-center gap-2 ${align === "right" ? "flex-row-reverse text-right" : ""}`}>
      <Avatar src={p.avatarUrl} name={p.nick} size={large ? 36 : 24} />
      {stream && (
        <span className="shrink-0 text-gold-light" title={`Transmisja: ${stream.label}`}>
          <StreamIcon kind={stream.kind} size={14} />
        </span>
      )}
      {/* compact/large: pełny nick w jednej linii – czcionka zmniejszana tylko o tyle, ile trzeba (pomiar w przeglądarce) */}
      {compact || large ? <FitText className={nickClass}>{p.nick}</FitText> : <span className={`truncate ${nickClass}`}>{p.nick}</span>}
      {showFlags && <GameFlags colors={colors} flags={flags} />}
    </span>
  );
}

/**
 * Wiersz meczu: gracze (z małymi flagami kolorów z kolejnych gier – po wprowadzeniu wyniku), wynik, status i termin.
 * `compact` (wąskie kolumny, np. strona główna): bez flag i statusu, nicki w całości – liczą się awatar, nick i wynik.
 * `showFlags` / `showStatus` ukrywają flagi i plakietkę statusu niezależnie (np. lista meczów grupy).
 */
export async function MatchRow({
  m,
  showLabel = true,
  perspective,
  compact = false,
  showFlags = !compact,
  showStatus = !compact,
  live = false,
  livePosition = "corner",
  streamIcons = false,
  vod = false,
  large = false,
}: {
  m: MatchView;
  showLabel?: boolean;
  perspective?: string;
  compact?: boolean;
  showFlags?: boolean;
  showStatus?: boolean;
  /** mecz trwa – plakietka „Na żywo”, gdy obaj gracze transmitują; w rogu (`livePosition="corner"`) w pozostałych „Trwa” */
  live?: boolean;
  /** „corner” – prawy dolny róg (Trwa / Na żywo); „vs” – pod „vs”, tylko „Na żywo” */
  livePosition?: "corner" | "vs";
  /** ikonka serwisu transmisji przy nicku każdego streamującego gracza i podświetlone tło, gdy transmitują obaj */
  streamIcons?: boolean;
  /** zatwierdzony raport ma link do nagrania – plakietka „Powtórka” */
  vod?: boolean;
  /** szerokie listy (np. /mecze): większe awatary i pogrubione, większe nicki */
  large?: boolean;
}) {
  const done = m.status === "CONFIRMED" || m.status === "WALKOVER";
  const flags = showFlags ? (await getAssetManifest()).flags : [];
  const resultClass =
    perspective && done && m.winnerId ? (m.winnerId === perspective ? "text-emerald-light" : "text-crimson-light") : "text-gold-light";
  const onAir = live && m.streamed;
  // podświetlone tło (bez ramki), gdy obaj gracze transmitują
  const glow = streamIcons && m.streamed;
  return (
    <Link href={`/mecze/${m.id}`} className={`group frame-xs block px-3 py-2.5 hover:brightness-125 ${glow ? "bg-gold/10" : "bg-black/30"}`}>
      <div className="flex items-center gap-2 text-sm">
        <Side p={m.a} winner={done && m.winnerId === m.playerAId} align="left" colors={done ? m.colorsA : null} flags={flags} compact={compact} showFlags={showFlags} large={large} showStream={streamIcons} />
        {/* plakietka pod „vs” pozycjonowana absolutnie – „vs” zostaje na wysokości nicków */}
        <span className={`relative shrink-0 px-2 font-display text-base font-bold tabular-nums ${resultClass}`}>
          {done ? (m.status === "WALKOVER" && !m.winnerId ? "—" : `${m.scoreA} : ${m.scoreB}`) : "vs"}
          {onAir && livePosition === "vs" && (
            <span className="badge badge-red absolute top-full left-1/2 mt-1 -translate-x-1/2 font-sans">● Na żywo</span>
          )}
        </span>
        <Side p={m.b} winner={done && m.winnerId === m.playerBId} align="right" colors={done ? m.colorsB : null} flags={flags} compact={compact} showFlags={showFlags} large={large} showStream={streamIcons} />
      </div>
      <div className="mt-1.5 flex flex-wrap items-center justify-between gap-2 text-xs text-cream-dim">
        <span>
          {showLabel && m.label} {m.bestOf ? <span className="opacity-70">· Bo{m.bestOf}</span> : null}
        </span>
        <span className="flex items-center gap-2">
          {vod && <span className="badge badge-blue" title="Do meczu dołączono nagranie">▶ Powtórka</span>}
          {m.scheduledAt && !done && <span>📅 {fmtDateTime(m.scheduledAt)}</span>}
          {done && m.completedAt && <span>{fmtDateTime(m.completedAt)}</span>}
          {showStatus && <StatusBadge status={m.status} />}
        </span>
        {/* trwający mecz: plakietka w prawym dolnym rogu (po zawinięciu stopki – w linii z terminem) */}
        {live && livePosition === "corner" && (onAir ? <span className="badge badge-red ml-auto">● Na żywo</span> : <span className="badge ml-auto">Trwa</span>)}
      </div>
    </Link>
  );
}
