import { FactionIcon } from "@/components/game/FactionIcon";
import { HeroPortrait } from "@/components/game/HeroPortrait";
import { FACTION_BY_SLUG, type FactionSlug } from "@/data/factions";
import { indexToCode } from "@/lib/mwd";
import { fmtDateTime } from "@/lib/labels";
import type { AssetManifest } from "@/lib/assets";
import { PlayerFlag } from "@/components/game/PlayerFlag";

export type ReportGameView = {
  gameNo: number;
  winnerId: string;
  templateName: string | null;
  factionA: string;
  factionB: string;
  heroA: string;
  heroB: string;
  colorA: string | null;
  colorB: string | null;
  endDay: number;
  notes: string | null;
};

export type ReportViewData = {
  id: string;
  status: string;
  byStaff: boolean;
  submittedBy: string;
  createdAt: Date;
  scoreA: number;
  scoreB: number;
  summary: string | null;
  vodUrl: string | null;
  games: ReportGameView[];
};

const REPORT_STATUS: Record<string, [string, string]> = {
  SUBMITTED: ["Oczekuje", "badge badge-blue"],
  ACCEPTED: ["Obowiązujący", "badge badge-green"],
  REJECTED: ["Odrzucony", "badge badge-red"],
  SUPERSEDED: ["Zastąpiony", "badge"],
};

/**
 * Strona gry w raporcie: duży nick z flagą koloru (bliżej środka), herb miasta i portret bohatera z podpisami pod spodem.
 * Zwycięzca gry podświetlony złotą otoczką. Na telefonie ikony nad nickiem, od sm – obok siebie (lustrzanie dla prawej strony).
 */
function Side({ nick, color, faction, hero, heroName, assets, winner, align }: { nick: string; color: string | null; faction: string; hero: string; heroName: string; assets: AssetManifest; winner: boolean; align: "left" | "right" }) {
  const right = align === "right";
  const factionName = FACTION_BY_SLUG[faction as FactionSlug]?.name ?? faction;
  return (
    <div
      className={`flex min-w-0 flex-col gap-2 rounded-sm p-2 sm:items-center sm:gap-4 ${right ? "items-end sm:flex-row-reverse" : "items-start sm:flex-row"} ${
        winner ? "bg-gold/10 shadow-[0_0_0_1px_var(--gold-dark),0_0_14px_rgba(241,215,122,0.25)]" : ""
      }`}
    >
      <div className={`flex shrink-0 items-start gap-2 ${right ? "flex-row-reverse" : ""}`}>
        <figure className="flex w-16 flex-col items-center gap-1">
          <FactionIcon slug={faction} hasImage={assets.factions.includes(`${faction}.png`)} size={44} />
          <figcaption className="text-center text-[11px] leading-tight text-cream-dim">{factionName}</figcaption>
        </figure>
        <figure className="flex w-16 flex-col items-center gap-1">
          <HeroPortrait slug={hero} name={heroName} faction={faction} hasImage={assets.heroes.includes(`${hero}.png`)} size={48} />
          <figcaption className="text-center text-xs leading-tight">{heroName}</figcaption>
        </figure>
      </div>
      <div className={`flex min-w-0 flex-1 items-center gap-2 ${right ? "flex-row-reverse text-right sm:justify-end sm:text-left" : "sm:justify-end sm:text-right"}`}>
        <PlayerFlag color={color} flags={assets.flags} size={28} />
        <p className={`min-w-0 font-display text-lg font-bold leading-tight [overflow-wrap:anywhere] sm:text-3xl ${winner ? "text-gold-light" : "text-cream"}`}>{nick}</p>
      </div>
    </div>
  );
}

export function ReportView({
  report,
  playerAId,
  nickA,
  nickB,
  heroNames,
  assets,
  simple = false,
}: {
  report: ReportViewData;
  playerAId: string | null;
  nickA: string;
  nickB: string;
  heroNames: Record<string, string>;
  assets: AssetManifest;
  /** publiczna strona meczu: bez wyniku, autora, plakietek „Obowiązujący”/„Moderator” – zostaje data (i status innych niż obowiązujący raportów) */
  simple?: boolean;
}) {
  const [label, cls] = REPORT_STATUS[report.status] ?? [report.status, "badge"];
  return (
    <article className="frame-xs bg-black/30">
      {simple ? (
        <header className="flex flex-wrap items-center justify-between gap-2 border-b border-gold/15 px-3 py-2">
          {report.status !== "ACCEPTED" ? <span className={cls}>{label}</span> : <span />}
          <span className="text-xs text-cream-dim">{fmtDateTime(report.createdAt)}</span>
        </header>
      ) : (
        <header className="flex flex-wrap items-center justify-between gap-2 border-b border-gold/15 px-3 py-2">
          <div className="flex items-center gap-2">
            <span className={cls}>{label}</span>
            {report.byStaff && <span className="badge badge-gold">Moderator</span>}
            <span className="font-display text-lg font-bold text-gold-light">
              {report.scoreA} : {report.scoreB}
            </span>
          </div>
          <span className="text-xs text-cream-dim">
            {report.submittedBy} · {fmtDateTime(report.createdAt)}
          </span>
        </header>
      )}

      <ol className="divide-y divide-gold/10">
        {report.games.map((g) => {
          const aWon = g.winnerId === playerAId;
          return (
            <li key={g.gameNo} className="px-3 py-2.5">
              <div className="mb-2 flex flex-wrap items-center justify-between gap-2 text-xs text-cream-dim">
                <span className="font-display font-bold text-cream">Gra {g.gameNo}</span>
                <span>
                  {g.templateName ?? "—"} · koniec: dzień {indexToCode(g.endDay)}
                </span>
                <span className="badge badge-gold">Wygrywa {aWon ? nickA : nickB}</span>
              </div>
              <div className="grid grid-cols-[1fr_auto_1fr] max-sm:grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-center gap-2">
                <Side nick={nickA} color={g.colorA} faction={g.factionA} hero={g.heroA} heroName={heroNames[g.heroA] ?? g.heroA} assets={assets} winner={aWon} align="left" />
                <span className="font-display text-xs text-cream-dim">vs</span>
                <Side nick={nickB} color={g.colorB} faction={g.factionB} hero={g.heroB} heroName={heroNames[g.heroB] ?? g.heroB} assets={assets} winner={!aWon} align="right" />
              </div>
              {g.notes && <p className="mt-2 text-sm text-cream-dim italic">„{g.notes}”</p>}
            </li>
          );
        })}
      </ol>
      {(report.summary || report.vodUrl) && (
        <footer className="space-y-2 border-t border-gold/15 px-3 py-2.5 text-sm">
          {report.summary && <p className="whitespace-pre-line">{report.summary}</p>}
          {report.vodUrl && (
            <a href={report.vodUrl} target="_blank" rel="noopener noreferrer nofollow" className="btn btn-sm">
              ▶ Nagranie
            </a>
          )}
        </footer>
      )}
    </article>
  );
}
