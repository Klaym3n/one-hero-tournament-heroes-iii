import type { Metadata } from "next";
import { connection } from "next/server";
import { Frame, Empty, PageTitle } from "@/components/ui/Frame";
import { MatchRow } from "@/components/game/MatchRow";
import { LiveRefresh } from "@/components/LiveRefresh";
import { getTournament } from "@/lib/tournament/current";
import { matchBoard, type MatchView } from "@/server/queries";

export const metadata: Metadata = { title: "Mecze" };

/**
 * Zwijana sekcja (natywne <details>, bez JS). Trwające (`live`) z plakietką „Na żywo” pod „vs” przy transmisji obu graczy;
 * zakończone (z `vodIds`) bez ikon transmisji. Stan zwinięcia przetrwa odświeżenie przez LiveRefresh,
 * bo React nie nadpisuje atrybutu `open`, dopóki jego wartość w kodzie się nie zmienia.
 */
function Section({ title, matches, empty, live = false, vodIds }: { title: string; matches: MatchView[]; empty: string; live?: boolean; vodIds?: Set<string> }) {
  return (
    <details open className="group frame-sm panel">
      <summary className="frame-header flex cursor-pointer list-none items-center justify-between gap-2 px-3 py-2.5 select-none sm:px-4 [&::-webkit-details-marker]:hidden">
        <h2 className="font-display text-base font-bold text-gold-light sm:text-lg">
          {title} <span className="text-sm font-normal text-cream-dim">({matches.length})</span>
        </h2>
        <span className="text-gold-light transition-transform group-open:rotate-180" aria-hidden>
          ▾
        </span>
      </summary>
      <div className="p-2 sm:p-3">
        {matches.length === 0 ? (
          <Empty>{empty}</Empty>
        ) : (
          <div className="grid gap-2 md:grid-cols-2">
            {matches.map((m) => (
              <MatchRow key={m.id} m={m} live={live} livePosition="vs" vod={vodIds?.has(m.id)} streamIcons={!vodIds} showStatus={false} large />
            ))}
          </div>
        )}
      </div>
    </details>
  );
}

/**
 * Lista meczów: trwające (do 6 h od planowanego startu, bez zgłoszonego wyniku), zaplanowane i zakończone.
 * Mecze ze zgłoszonym, niepotwierdzonym wynikiem oraz zaległe (start ponad 6 h temu) nie są tu pokazywane.
 */
export default async function MatchesPage() {
  await connection();
  const t = await getTournament();
  if (t.phase === "DRAFT" || t.phase === "REGISTRATION_OPEN" || t.phase === "REGISTRATION_CLOSED") {
    return (
      <div>
        <LiveRefresh topics={["matches"]} />
        <PageTitle>Mecze</PageTitle>
        <Frame className="mx-auto max-w-xl">
          <Empty>Mecze pojawią się po rozlosowaniu grup.</Empty>
        </Frame>
      </div>
    );
  }
  const { live, scheduled, finished, vodIds } = await matchBoard(t.id);
  return (
    <div className="space-y-8">
      <LiveRefresh topics={["matches", "players"]} />
      <PageTitle>Mecze</PageTitle>
      <Section title="Trwające" matches={live} empty="Żaden mecz teraz nie trwa." live />
      <Section title="Zaplanowane" matches={scheduled} empty="Brak zaplanowanych meczów." />
      <Section title="Zakończone" matches={finished} empty="Jeszcze nikt nie zagrał." vodIds={vodIds} />
    </div>
  );
}
