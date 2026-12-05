import Link from "next/link";
import type { MatchView } from "@/server/queries";
import { MATCH_STATUS_LABELS, fmtDateTime } from "@/lib/labels";
import { Avatar } from "@/components/ui/Avatar";
import { FitText } from "@/components/ui/FitText";
import { getAssetManifest } from "@/lib/assets";
import { GameFlags } from "./PlayerFlag";

const STATUS_BADGE: Record<string, string> = {
  PENDING: "badge",
  WAITING: "badge",
  REPORTED: "badge badge-blue",
  DISPUTED: "badge badge-red",
  CONFIRMED: "badge badge-green",
  WALKOVER: "badge badge-green",
};

export function StatusBadge({ status }: { status: MatchView["status"] }) {
  return <span className={STATUS_BADGE[status]}>{MATCH_STATUS_LABELS[status]}</span>;
}

function Side({ p, winner, align, colors, flags, compact, showFlags }: { p: MatchView["a"]; winner: boolean; align: "left" | "right"; colors: string[] | null; flags: string[]; compact: boolean; showFlags: boolean }) {
  if (!p) return <span className={`flex-1 truncate text-cream-dim italic ${align === "right" ? "text-right" : ""}`}>TBD</span>;
  const nickClass = `${winner ? "font-bold text-gold-light" : ""} ${p.status !== "ACTIVE" ? "line-through opacity-60" : ""}`;
  return (
    <span className={`flex min-w-0 flex-1 items-center gap-2 ${align === "right" ? "flex-row-reverse text-right" : ""}`}>
      <Avatar src={p.avatarUrl} name={p.nick} size={24} />
      {/* compact: pełny nick w jednej linii – czcionka zmniejszana tylko o tyle, ile trzeba (pomiar w przeglądarce) */}
      {compact ? <FitText className={nickClass}>{p.nick}</FitText> : <span className={`truncate ${nickClass}`}>{p.nick}</span>}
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
}: {
  m: MatchView;
  showLabel?: boolean;
  perspective?: string;
  compact?: boolean;
  showFlags?: boolean;
  showStatus?: boolean;
}) {
  const done = m.status === "CONFIRMED" || m.status === "WALKOVER";
  const flags = showFlags ? (await getAssetManifest()).flags : [];
  const resultClass =
    perspective && done && m.winnerId ? (m.winnerId === perspective ? "text-emerald-light" : "text-crimson-light") : "text-gold-light";
  return (
    <Link
      href={`/mecze/${m.id}`}
      className="group frame-xs block bg-black/30 px-3 py-2.5 hover:brightness-125"
    >
      <div className="flex items-center gap-2 text-sm">
        <Side p={m.a} winner={done && m.winnerId === m.playerAId} align="left" colors={done ? m.colorsA : null} flags={flags} compact={compact} showFlags={showFlags} />
        <span className={`shrink-0 px-2 font-display text-base font-bold tabular-nums ${resultClass}`}>
          {done ? (m.status === "WALKOVER" && !m.winnerId ? "—" : `${m.scoreA} : ${m.scoreB}`) : "vs"}
        </span>
        <Side p={m.b} winner={done && m.winnerId === m.playerBId} align="right" colors={done ? m.colorsB : null} flags={flags} compact={compact} showFlags={showFlags} />
      </div>
      <div className="mt-1.5 flex flex-wrap items-center justify-between gap-2 text-xs text-cream-dim">
        <span>
          {showLabel && m.label} {m.bestOf ? <span className="opacity-70">· Bo{m.bestOf}</span> : null}
        </span>
        <span className="flex items-center gap-2">
          {m.scheduledAt && !done && <span>📅 {fmtDateTime(m.scheduledAt)}</span>}
          {done && m.completedAt && <span>{fmtDateTime(m.completedAt)}</span>}
          {showStatus && <StatusBadge status={m.status} />}
        </span>
      </div>
    </Link>
  );
}
