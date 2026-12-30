import PageSchema from "@/components/page-schema";
import GameDailyResults from "@/components/game-daily-results";
import MarketTimingChart from "@/components/market-timing-chart";
import { marketChartDescriptions } from "@/content/market-charts";
import { createPageMetadata } from "@/lib/seo";
import Link from "next/link";
import { notFound, permanentRedirect } from "next/navigation";
import type { Metadata } from "next";
import { MAIN_GAME_PAGES, parseMainGamePage } from "@/lib/main-game-pages";
import { getResultRecords, type ResultRecord } from "@/lib/results";
import { istDateKey, visibleChartDays } from "@/lib/result-dates";
import { CHART_MONTHS, FIRST_CHART_YEAR, yearlyChartHref } from "@/lib/yearly-chart";
import styles from "../../../chart/chart.module.css";

export const dynamic = "force-dynamic";

type Props = {
  params: Promise<{ game: string; code: string }>;
  searchParams: Promise<{ year?: string; month?: string }>;
};

function chartPageSeo(game: (typeof MAIN_GAME_PAGES)[number]) {
  const description = marketChartDescriptions[game.key];
  if (description) {
    return {
      title: `${game.name} Satta Result Chart – Today & Old Records | Satta Of King`,
      description,
      path: game.href,
    };
  }
  return {
    title: game.key === "sadar-bazar"
      ? "Sadar Bazar Satta Result Chart (2014–{{year}}) | Satta Of King"
      : `${game.name} Satta Result Chart | Satta Of King`,
    description: game.key === "sadar-bazar"
      ? "Check the Sadar Bazar Satta result chart for {{monthYear}} and old records from 2014 to {{year}}. Updated daily at 01:40 PM IST with verified date-wise numbers."
      : `Check ${game.name} results, ${game.time} IST market timing, monthly result charts and yearly records from ${FIRST_CHART_YEAR}.`,
    path: game.href,
  };
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { game: slug, code } = await params;
  const game = parseMainGamePage(slug, code);
  if (!game) notFound();
  return createPageMetadata(chartPageSeo(game));
}

export default async function MainGameChartPage({ params, searchParams }: Props) {
  const { game: slug, code } = await params;
  const game = parseMainGamePage(slug, code);
  if (!game) notFound();
  const isSadarBazar = game.key === "sadar-bazar";
  const query = await searchParams;
  if (slug !== game.slug) {
    const preserved = new URLSearchParams();
    if (query.year) preserved.set("year", query.year);
    if (query.month) preserved.set("month", query.month);
    permanentRedirect(`${game.href}${preserved.size ? `?${preserved}` : ""}`);
  }
  const today = istDateKey();
  const currentYear = Number(today.slice(0, 4));
  const currentMonth = Number(today.slice(5, 7));
  const currentMonthLabel = `${CHART_MONTHS[currentMonth - 1]} ${currentYear}`;
  const requestedYear = Number(query.year ?? currentYear);
  const year = Number.isInteger(requestedYear) && requestedYear >= FIRST_CHART_YEAR && requestedYear <= currentYear ? requestedYear : currentYear;
  const requestedMonth = Number(query.month ?? currentMonth);
  const month = Number.isInteger(requestedMonth) && requestedMonth >= 1 && requestedMonth <= 12 ? Math.min(requestedMonth, year === currentYear ? currentMonth : 12) : currentMonth;
  const monthKey = `${year}-${String(month).padStart(2, "0")}`;
  const years = Array.from({ length: currentYear - FIRST_CHART_YEAR + 1 }, (_, index) => currentYear - index);
  let records: ResultRecord[] = [];
  let unavailable = false;
  try {
    const lastDay = new Date(Date.UTC(year, month, 0)).getUTCDate();
    records = await getResultRecords(`${monthKey}-01`, monthKey === today.slice(0, 7) ? today : `${monthKey}-${lastDay}`, game.key);
  } catch {
    unavailable = true;
  }
  const values = new Map(records.map(record => [record.date, record.resultNumber]));
  const chartLink = (targetYear: number, targetMonth: number) => `${game.href}?year=${targetYear}&month=${targetMonth}#record-chart`;
  const previous = month === 1 ? { year: year - 1, month: 12 } : { year, month: month - 1 };
  const next = month === 12 ? { year: year + 1, month: 1 } : { year, month: month + 1 };

  return <main className="bg-paper text-ink">
    <PageSchema content={chartPageSeo(game)} type="CollectionPage" />
    <div className="page-shell py-6 sm:py-10">
      <nav aria-label="Breadcrumb" className="mb-5 flex flex-wrap gap-3 text-sm font-bold text-slate-600">
        <Link href="/" className="underline underline-offset-4">Home</Link>
        <Link href="/chart" className="underline underline-offset-4">Record charts</Link>
        <span aria-current="page">{game.name}</span>
      </nav>
      <GameDailyResults key={game.key} game={game} today={today} />
      {game.key === "shri-ganesh" && <MarketTimingChart />}
      <header className="border border-orange-300 bg-gradient-to-b from-orange-600 to-orange-400 p-5 text-center text-black">
        <h1 className="font-display text-2xl font-extrabold sm:text-3xl">{game.name} Satta Result Chart</h1>
        <p className="mt-2 font-bold">{isSadarBazar ? `Daily Result Time: 01:40 PM IST | Archive Coverage: ${FIRST_CHART_YEAR} – ${currentYear} | Status: Updated Daily` : `Result time: ${game.time} IST`}</p>
      </header>
      {isSadarBazar ? <p className="my-5 text-sm leading-7 text-slate-600">View verified, date-wise Sadar Bazar Satta result records for {currentMonthLabel} and past years. Use the quick filter below to check any month from January {FIRST_CHART_YEAR} to {currentMonthLabel}, or open a full yearly chart to view all twelve months on one screen. Pending or undeclared dates are marked as (--).</p> : <p className="my-5 text-sm leading-7 text-slate-600">View published {game.name} results by date. Select a month and year below, or open a yearly chart to see January through December together. Missing results appear as <strong>--</strong>.</p>}


      <section className={styles.chartFilterPanel} aria-labelledby="filter-title">
        <h2 id="filter-title" className="text-lg font-extrabold">Select {game.name} record chart</h2>
        <form action={`${game.href}#record-chart`} method="get" className={styles.chartFilterForm}>
          <label>Year<select name="year" defaultValue={year}>{years.map(value => <option key={value}>{value}</option>)}</select></label>
          <label>Month<select name="month" defaultValue={month}>{CHART_MONTHS.map((name, index) => <option key={name} value={index + 1}>{name}</option>)}</select></label>
          <button type="submit" className={styles.warmButton}>Get record chart</button>
        </form>
      </section>

      <section id="record-chart" className={styles.chartRecordPanel} aria-labelledby="record-title">
        <div className={styles.chartRecordHeading}><h2 id="record-title" className="text-lg font-extrabold">{game.name} Chart — {CHART_MONTHS[month - 1]} {year}</h2></div>
        {unavailable ? <p role="status" className="p-5 text-sm text-red-800">Records are temporarily unavailable. Please try again shortly.</p> : <>
          {!values.size && <p role="status" className="border-b border-amber-200 bg-amber-50 p-4 text-sm text-amber-950">No published {game.name} records were found for this month.</p>}
          <table className={styles.chartRecordTable}>
            <caption className="sr-only">{game.name} date-wise results for {CHART_MONTHS[month - 1]} {year}</caption>
            <thead><tr><th scope="col">Date</th><th scope="col">{game.name} result</th></tr></thead>
            <tbody>{Array.from({ length: visibleChartDays(monthKey) }, (_, index) => {
              const day = String(index + 1).padStart(2, "0");
              return <tr key={day}><th scope="row">{day} {CHART_MONTHS[month - 1].slice(0, 3)}</th><td>{values.get(`${monthKey}-${day}`) ?? "--"}</td></tr>;
            })}</tbody>
          </table>
        </>}
      </section>
      <nav aria-label="Chart month navigation" className={styles.chartPageMonthNav}>
        {previous.year >= FIRST_CHART_YEAR ? <Link href={chartLink(previous.year, previous.month)} className={styles.warmOutlineButton}>{CHART_MONTHS[previous.month - 1]} {previous.year}</Link> : <span />}
        <Link href={game.href} className={styles.warmOutlineButton}>Latest chart</Link>
        {next.year < currentYear || (next.year === currentYear && next.month <= currentMonth) ? <Link href={chartLink(next.year, next.month)} className={styles.warmOutlineButton}>{CHART_MONTHS[next.month - 1]} {next.year}</Link> : <span />}
      </nav>

      <section className="mt-6" aria-labelledby="yearly-title">
        <h2 id="yearly-title" className="mb-3 text-lg font-extrabold">{game.name} yearly record charts</h2>
        <nav aria-label={`${game.name} yearly charts`} className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-5">{years.map(value => <Link key={value} href={yearlyChartHref(game.name, value)} className={styles.warmOutlineButton}>{game.name} {value}</Link>)}</nav>
      </section>
      {isSadarBazar && <>
        <section className="mt-6" aria-labelledby="about-sadar-bazar-title">
          <h2 id="about-sadar-bazar-title" className="mb-3 text-lg font-extrabold">About the Sadar Bazar Record Chart</h2>
          <p className="text-sm leading-7 text-slate-600">The Sadar Bazar market is the opening afternoon game in the daily schedule, with official results declared every day at <strong>01:40 PM IST</strong>. Satta Of King maintains a clean, ad-light historical ledger so users can verify past Jodi records, track monthly patterns, and cross-check previous year charts from 2014 onward without page lag.</p>
        </section>
        <section className="mt-6" aria-labelledby="sadar-bazar-faq-title">
          <h2 id="sadar-bazar-faq-title" className="mb-3 text-lg font-extrabold">Frequently Asked Questions</h2>
          <div className="space-y-4 text-sm leading-7 text-slate-600">
            <div>
              <h3 className="font-bold text-slate-900">What time is the Sadar Bazar Satta result declared?</h3>
              <p>The Sadar Bazar Satta result is declared daily at 01:40 PM IST. The {CHART_MONTHS[month - 1]} {year} chart on this page updates immediately after the official number is published.</p>
            </div>
            <div>
              <h3 className="font-bold text-slate-900">Where can I check old Sadar Bazar record charts?</h3>
              <p>You can view complete Sadar Bazar old charts from {FIRST_CHART_YEAR} to {currentYear} using the year and month selector at the top of this page or by clicking any yearly archive link above.</p>
            </div>
            <div>
              <h3 className="font-bold text-slate-900">What does (--) mean in the Sadar Bazar chart?</h3>
              <p>A double dash (--) indicates that the result for that specific date has not been declared yet or that the market was closed on that day.</p>
            </div>
          </div>
        </section>
      </>}
      <section className="mt-6" aria-labelledby="main-games-title">
        <h2 id="main-games-title" className="mb-3 text-lg font-extrabold">All main game charts</h2>
        <nav aria-label="Main game charts" className="grid border border-orange-300 sm:grid-cols-2 lg:grid-cols-3">{MAIN_GAME_PAGES.map(other => <Link key={other.key} href={other.href} aria-current={game.key === other.key ? "page" : undefined} className="flex min-h-[60px] flex-col items-center justify-center border border-orange-200 bg-gradient-to-b from-orange-600 to-orange-400 px-2 py-2 text-center font-bold text-black hover:from-orange-500 focus-visible:outline focus-visible:outline-2 focus-visible:outline-blue-800"><span className="uppercase">{other.name}</span><span className="text-sm">{other.time}</span></Link>)}</nav>
      </section>
    </div>
  </main>;
}
