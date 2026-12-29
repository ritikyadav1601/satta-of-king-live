import { createPageMetadata, createPageSchema, serializeSchema } from "@/lib/seo";
import LiveResultsBoard from "@/components/live-results-board";
import FloatingWhatsApp from "@/components/floating-whatsapp";
import { getSiteContent } from "@/lib/site-content";
import { getDefaultHomePageData } from "@/lib/default-data";
import { LiveResultsGuide, LiveResultsIntro } from "@/components/live-results-content";
import { connectToResultsDatabase } from "@/lib/mongodb";
import { readExtraGamesBoard } from "@/lib/extra-game-results";
import { mergeLiveBoardGames } from "@/lib/live-board-games";
import { getResultFeed, type ResultRecord } from "@/lib/results";
import { mainGamePage } from "@/lib/main-game-pages";
import type { FastGame } from "@/lib/fast-results-parser";
import catalog from "@/lib/fast-games.json";
import { istDateKey } from "@/lib/result-dates";

export const dynamic = "force-dynamic";
export const revalidate = 0;
const pageSeo = {
    path: "/live-results",
    title: "Satta King All Markets Live Result Today | Superfast Board",
    description: "Check Satta King all markets live result today with instant search. View yesterday & today declared numbers and IST result timings for 123+ games.",
  };

export function generateMetadata() {
  return createPageMetadata(pageSeo);
}

export default async function LiveResultsPage() {
  const today = istDateKey();
  const yesterday = istDateKey(
    new Date(new Date(`${today}T00:00:00+05:30`).getTime() - 86400000),
  );
  let extraGames: FastGame[] = catalog.map(game => ({ ...game, today: null, yesterday: null }));
  let mainRecords: ResultRecord[] = [];
  let unavailable = false;
  let sourceUpdatedAt: string | null = null;
  let fetchedAt: string | null = null;
  const [extraResult, mainResult, contactResult] = await Promise.allSettled([
    connectToResultsDatabase("extra").then(connection => readExtraGamesBoard(connection, catalog, today)),
    getResultFeed(yesterday, today),
    getSiteContent().then(content => content.contact.whatsappNumber),
  ]);
  if (extraResult.status === "fulfilled") {
    extraGames = extraResult.value.games;
    sourceUpdatedAt = extraResult.value.sourceUpdatedAt;
  } else {
    unavailable = true;
  }
  if (mainResult.status === "fulfilled") {
    mainRecords = mainResult.value.records;
    unavailable ||= mainResult.value.unavailableMarkets.some(name => mainGamePage(name));
    for (const record of mainRecords) {
      if (!mainGamePage(record.game) || !record.updatedAt || Number.isNaN(record.updatedAt.getTime())) continue;
      const updatedAt = record.updatedAt.toISOString();
      if (!sourceUpdatedAt || updatedAt > sourceUpdatedAt) sourceUpdatedAt = updatedAt;
    }
  } else {
    unavailable = true;
  }
  if (extraResult.status === "fulfilled" || mainResult.status === "fulfilled") fetchedAt = new Date().toISOString();
  const games = mergeLiveBoardGames(extraGames, mainRecords, today);
  const whatsappNumber = contactResult.status === "fulfilled" ? contactResult.value : getDefaultHomePageData().contact.whatsappNumber;
  const pageSchema = {
    ...createPageSchema({ ...pageSeo, title: "All Markets Live Board" }, "CollectionPage"),
    inLanguage: ["hi-Latn", "en"],
  };
  return (
    <main className="bg-paper pb-[calc(100px+env(safe-area-inset-bottom))] text-ink">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: serializeSchema(pageSchema) }} />
      <div className="page-shell py-5 sm:py-7">
        <LiveResultsIntro />
        <section aria-labelledby="live-board-title" className="mt-7 border-t border-slate-200 pt-6 sm:mt-9">
          <h2 id="live-board-title" className="mx-auto max-w-5xl font-display text-lg font-extrabold leading-snug text-brand-950 sm:text-xl">
            Timewise Superfast Satta King Live Results (Yesterday &amp; Today)
          </h2>
          <LiveResultsBoard
            games={games}
            today={today}
            yesterday={yesterday}
            fetchedAt={fetchedAt}
            sourceUpdatedAt={sourceUpdatedAt}
            stale={false}
            unavailable={unavailable}
          />
        </section>
        <LiveResultsGuide today={today} />
      </div>
      <FloatingWhatsApp phoneNumber={whatsappNumber} />
    </main>
  );
}
