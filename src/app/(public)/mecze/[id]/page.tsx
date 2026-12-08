import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { Frame, Empty } from "@/components/ui/Frame";
import { Avatar } from "@/components/ui/Avatar";
import { StatusBadge } from "@/components/game/MatchRow";
import { PlayerColorMark } from "@/components/game/PlayerColorMark";
import { ReportView } from "@/components/match/ReportView";
import { ConfirmReport, ProposalButton, ScheduleForm } from "@/components/match/MatchControls";
import { LiveRefresh } from "@/components/LiveRefresh";
import { getMatchDetail, isLiveMatch } from "@/server/queries";
import { getSessionUser } from "@/lib/auth/session";
import { hasRole } from "@/lib/authz";
import { getHeroes } from "@/lib/tournament/current";
import { getAssetManifest } from "@/lib/assets";
import { fmtDateTime, fmtTime, STAGE_LABELS } from "@/lib/labels";
import { toWarsawLocal } from "@/lib/time";
import { allStreams } from "@/lib/streams";
import { StreamIcon } from "@/components/ui/icons";

const UUID = /^[0-9a-f-]{36}$/i;
const REVISION_LABELS: Record<string, string> = {
  REPORT_SUBMITTED: "Złożono raport",
  REPORT_ACCEPTED: "Raport zaakceptowany przez przeciwnika",
  COUNTER_REPORT: "Złożono kontr-raport",
  DISPUTE_OPENED: "Zgłoszono spór",
  STAFF_ACCEPT: "Moderator zatwierdził raport",
  STAFF_EDIT: "Moderator skorygował wynik",
  WALKOVER: "Walkower",
  RESET: "Mecz zresetowany",
  SCHEDULE: "Zmiana terminu",
};

export const metadata: Metadata = { title: "Mecz" };

export default async function MatchPage({ params }: { params: Promise<{ id: string }> }) {
  await connection();
  const { id } = await params;
  if (!UUID.test(id)) notFound();
  const data = await getMatchDetail(id);
  if (!data) notFound();
  const { match: m } = data;
  const [user, heroes, assets] = await Promise.all([getSessionUser(), getHeroes(false), getAssetManifest()]);
  const heroNames = Object.fromEntries(heroes.map((h) => [h.slug, h.name]));

  const mySide = user ? (user.id === data.userA ? "A" : user.id === data.userB ? "B" : null) : null;
  const isStaff = hasRole(user, "MODERATOR");
  const done = m.status === "CONFIRMED" || m.status === "WALKOVER";
  const ready = Boolean(m.playerAId && m.playerBId) && m.status !== "WAITING";
  const pending = data.reports.find((r) => r.status === "SUBMITTED");
  const official = data.reports.find((r) => r.status === "ACCEPTED");
  // raport przeciwnika czekający na moją akceptację
  const toConfirm = pending && mySide && m.status !== "DISPUTED" && pending.submittedById !== user!.id ? pending : null;
  // raport do akceptacji jest już pokazany w całości wyżej
  const canSeeAll = Boolean(mySide) || isStaff;
  const visibleReports = (canSeeAll ? data.reports : official ? [official] : []).filter((r) => r !== toConfirm);
  const nickA = m.a?.nick ?? "TBD";
  const nickB = m.b?.nick ?? "TBD";
  // „Zatwierdzony” niczego nie wnosi przy podanym wyniku – plakietka tylko dla innych stanów (spór, zgłoszony, walkower…)
  const showStatus = m.status !== "CONFIRMED";
  const live = isLiveMatch(m);

  return (
    <div className="space-y-8">
      <LiveRefresh topics={[`match:${m.id}`]} />

      <Frame bodyClassName="p-3 sm:p-8">
        <p className="mb-4 text-center text-sm text-cream-dim">
          {STAGE_LABELS[m.stage]} · {m.label} · Bo{m.bestOf}
        </p>
        <div className="grid grid-cols-[1fr_auto_1fr] max-sm:grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-start gap-2 sm:gap-6">
          {[m.a, m.b].map((p, i) => {
            const isWinner = done && m.winnerId && m.winnerId === p?.id;
            // przyciski do wszystkich kanałów gracza (YouTube, Twitch, Kick)
            const streams = allStreams(p);
            const block = (
              <div key={i} className={`flex flex-col items-center max-sm:min-w-0 gap-2 text-center ${i === 0 ? "sm:items-end sm:text-right" : "sm:items-start sm:text-left"}`}>
                <PlayerColorMark colors={done ? (i === 0 ? m.colorsA : m.colorsB) : null} className="h-1 w-16" horizontal />
                <Avatar src={p?.avatarUrl} name={p?.nick ?? "?"} size={64} />
                {p ? (
                  <>
                    <Link href={`/gracze/${p.id}`} className={`font-display text-lg font-bold leading-tight max-sm:max-w-full max-sm:[overflow-wrap:anywhere] hover:underline sm:text-4xl ${isWinner ? "text-gold-light" : ""}`}>
                      {p.nick}
                    </Link>
                    {streams.length > 0 && (
                      <div className={`flex flex-wrap justify-center gap-2 ${i === 0 ? "sm:justify-end" : "sm:justify-start"}`}>
                        {streams.map((s) => (
                          <a key={s.kind} href={s.url} target="_blank" rel="noopener noreferrer" className="btn btn-sm" title={`Oglądaj ${p.nick} na ${s.label}`}>
                            <StreamIcon kind={s.kind} size={14} /> {s.label}
                          </a>
                        ))}
                      </div>
                    )}
                  </>
                ) : (
                  <span className="text-cream-dim italic">oczekuje na zwycięzcę</span>
                )}
              </div>
            );
            return i === 0 ? (
              block
            ) : (
              <div key="pair" className="contents">
                <div className="self-center pt-6 text-center">
                  <p className="title-gold text-4xl font-black tabular-nums sm:text-6xl">{done ? `${m.scoreA}:${m.scoreB}` : "VS"}</p>
                  {showStatus && (
                    <div className="mt-2 max-sm:hidden">
                      <StatusBadge status={m.status} live={live} />
                    </div>
                  )}
                </div>
                {block}
              </div>
            );
          })}
        </div>
        {/* telefon: status pod graczami, żeby środkowa kolumna nie zabierała miejsca na nicki */}
        {showStatus && (
          <div className="mt-4 text-center sm:hidden">
            <StatusBadge status={m.status} live={live} />
          </div>
        )}
        <p className="mt-6 text-center text-sm max-sm:mt-3">
          {m.scheduledAt ? (
            <>
              📅 Planowany start: <strong>{fmtDateTime(m.scheduledAt)}</strong> <span className="text-cream-dim">(czas polski)</span>
            </>
          ) : (
            !done && <span className="text-cream-dim">Termin nie został jeszcze ustalony.</span>
          )}
        </p>
      </Frame>

      {(mySide || isStaff) && ready && !done && (
        <div className="grid gap-8 max-sm:grid-cols-1 md:grid-cols-2">
          {/* do akceptacji: pełny podgląd raportu przeciwnika, więc ramka na całą szerokość */}
          <Frame title={toConfirm ? "Raport przeciwnika do akceptacji" : "Wynik meczu"} className={toConfirm ? "md:col-span-2" : ""}>
            {m.status === "DISPUTED" ? (
              <p className="text-sm">
                Mecz czeka na decyzję moderatora.{" "}
                {mySide && (
                  <Link className="text-gold-light underline" href={`/konto/mecze/${m.id}/raport`}>
                    Złóż własny raport
                  </Link>
                )}
              </p>
            ) : toConfirm ? (
              <ConfirmReport reportId={toConfirm.id} score={`${toConfirm.scoreA}:${toConfirm.scoreB}`}>
                <ReportView report={toConfirm} playerAId={m.playerAId} nickA={nickA} nickB={nickB} heroNames={heroNames} assets={assets} simple />
              </ConfirmReport>
            ) : pending && mySide ? (
              <div className="space-y-3 text-sm">
                <p>Twój raport czeka na potwierdzenie przez przeciwnika.</p>
                <Link href={`/konto/mecze/${m.id}/raport`} className="btn btn-sm btn-ghost">
                  Popraw raport
                </Link>
              </div>
            ) : mySide ? (
              <div className="space-y-3">
                <p className="text-sm text-cream-dim">Po rozegraniu meczu jeden z graczy wypełnia raport, a drugi go potwierdza.</p>
                <Link href={`/konto/mecze/${m.id}/raport`} className="btn btn-primary">
                  Zgłoś wynik
                </Link>
              </div>
            ) : null}
            {isStaff && (
              <Link href={`/admin/raporty/${m.id}`} className="btn btn-sm btn-ghost mt-4">
                Moderuj mecz
              </Link>
            )}
          </Frame>
          <Frame title="Termin">
            <div className="space-y-5">
              <ScheduleForm matchId={m.id} current={m.scheduledAt ? toWarsawLocal(m.scheduledAt) : null} />
              <div>
                <h3 className="label">Wspólna dostępność</h3>
                {data.proposals.length === 0 ? (
                  <p className="text-sm text-cream-dim">
                    Brak wspólnych terminów.{" "}
                    {mySide && (
                      <Link href="/konto/dostepnosc" className="text-gold-light underline">
                        Uzupełnij swoją dostępność
                      </Link>
                    )}
                  </p>
                ) : (
                  <ul className="space-y-2">
                    {data.proposals.map((p) => {
                      const label = `${fmtDateTime(p.startsAt)}–${fmtTime(p.endsAt)}`;
                      return (
                        <li key={p.id} className="flex flex-wrap items-center justify-between gap-2 rounded-sm bg-black/25 px-3 py-2 text-sm">
                          <span>{label}</span>
                          {mySide && <ProposalButton matchId={m.id} startsAt={p.startsAt.toISOString()} label={label} />}
                        </li>
                      );
                    })}
                  </ul>
                )}
              </div>
            </div>
          </Frame>
        </div>
      )}

      <Frame title={canSeeAll ? "Raporty" : "Raport meczu"}>
        {visibleReports.length === 0 ? (
          <Empty>{done && m.status === "WALKOVER" ? "Mecz rozstrzygnięty walkowerem." : "Brak raportu."}</Empty>
        ) : (
          <div className="space-y-4">
            {visibleReports.map((r) => (
              <ReportView key={r.id} report={r} playerAId={m.playerAId} nickA={nickA} nickB={nickB} heroNames={heroNames} assets={assets} simple />
            ))}
          </div>
        )}
      </Frame>

      {canSeeAll && (data.disputes.length > 0 || data.revisions.length > 0) && (
        <Frame title="Historia zmian">
          <ul className="space-y-2 text-sm">
            {data.disputes.map((d) => (
              <li key={d.id} className="rounded-sm border border-crimson/40 bg-crimson/10 px-3 py-2">
                <span className="badge badge-red mr-2">{d.status === "OPEN" ? "Spór otwarty" : "Spór zamknięty"}</span>
                {d.openedBy}: „{d.reason}”{d.resolution && <span className="block text-cream-dim">Decyzja: {d.resolution}</span>}
              </li>
            ))}
            {data.revisions.map((r) => (
              <li key={r.id} className="flex flex-wrap justify-between gap-2 border-b border-gold/10 pb-2">
                <span>
                  {REVISION_LABELS[r.action] ?? r.action}
                  {r.reason && <span className="text-cream-dim"> – {r.reason}</span>}
                </span>
                <span className="text-xs text-cream-dim">
                  {r.editor ?? "system"} · {fmtDateTime(r.createdAt)}
                </span>
              </li>
            ))}
          </ul>
        </Frame>
      )}
    </div>
  );
}
