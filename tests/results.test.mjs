import test from "node:test";
import assert from "node:assert/strict";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import LiveResultCards from "../components/live-result-cards.tsx";
import WaitingClock from "../components/waiting-clock.tsx";
import { mergeLuckyResults, normalizeDatedResults, readLuckyResults, readExtraResults, mergeResultSources } from "../lib/shared-results.ts";
import { MAIN_RESULT_GAMES, RESULT_GAMES } from "../lib/game-config.ts";
import { resultGameKey } from "../lib/result-catalog.ts";
import { mergeLiveBoardGames } from "../lib/live-board-games.ts";
import { getHeroGames } from "../lib/result-highlights.ts";
import { parseFastResults, gamesForDate } from "../lib/fast-results-parser.ts";
import { resolveLiveCopy } from "../lib/site-copy.ts";
import { getDefaultHomePageData } from "../lib/default-data.ts";
import { getInformationPage } from "../lib/information-pages.ts";
import { createChartSchema, createHomepageSchema, createPageMetadata, createPageSchema, serializeSchema, siteSchema, SITE_URL } from "../lib/seo.ts";
import { chartPageSeo, getChartPageFaqs } from "../content/chart-page.ts";
import { buildSitemap } from "../lib/sitemap.ts";
import { parseYearlyChartSlug } from "../lib/yearly-chart.ts";
import { MAIN_GAME_PAGES, mainGamePage, marketChartHref, parseMainGamePage } from "../lib/main-game-pages.ts";
import { getChartMonthTabs } from "../lib/monthly-chart.ts";
import { readExtraGamesBoard } from "../lib/extra-game-results.ts";
import { NOINDEX_CHART_PATHS, yearlyChartRobots } from "../content/chart-indexing.ts";

test("hero server HTML includes published numbers and upcoming IST timings before effects run", () => {
  const data = getDefaultHomePageData(new Date("2026-12-29T06:00:00+05:30"));
  data.games.find(game => game.name === "Disawar").today = "00";
  const html = renderToStaticMarkup(createElement(LiveResultCards, { data }));
  assert.match(html, /<h2[^>]*>Disawar<\/h2>/);
  assert.match(html, /<p[^>]*>00<\/p>/);
  assert.match(html, /Today \| 05:00 AM IST/);
  assert.match(html, /<h3[^>]*>Sadar Bazar<\/h3>/);
  assert.match(html, /01:40 PM IST/);
  assert.match(html, /<h3[^>]*>Gwalior<\/h3>/);
  assert.match(html, /02:40 PM IST/);
  assert.doesNotMatch(html, /Loading results|Loading upcoming|waiting-clock\.(gif|png)|<img/);
  assert.equal(renderToStaticMarkup(createElement(LiveResultCards, { data })), html);
});

test("hero server HTML retains yesterday labels and handles empty results without loading placeholders", () => {
  const data = getDefaultHomePageData(new Date("2026-12-29T06:00:00+05:30"));
  data.games.find(game => game.name === "Gali").yesterday = "42";
  const html = renderToStaticMarkup(createElement(LiveResultCards, { data }));
  assert.match(html, /<h2[^>]*>Gali<\/h2>/);
  assert.match(html, /<p[^>]*>42<\/p>/);
  assert.match(html, /Yesterday \| 11:30 PM IST/);
  data.games = [];
  const empty = renderToStaticMarkup(createElement(LiveResultCards, { data }));
  assert.match(empty, /No main market results available/);
  assert.match(empty, /No upcoming games scheduled/);
  assert.doesNotMatch(empty, /Loading/);
});

test("waiting indicator is an accessible inline SVG with no image requests and reduced-motion support", () => {
  const html = renderToStaticMarkup(createElement(WaitingClock, { className: "size-8" }));
  assert.match(html, /role="img" aria-label="Waiting for result"/);
  assert.match(html, /size-8/);
  assert.match(html, /<svg/);
  assert.match(html, /motion-safe:animate-spin/);
  assert.doesNotMatch(html, /<img|src=|waiting-clock\.(gif|png)/);
});

test("chart month tabs stay anchored to the live month across year boundaries", () => {
  const december = getChartMonthTabs("2026-12");
  assert.deepEqual(december.map(tab => tab.key), ["2026-11", "2026-12", "2027-01"]);
  assert.deepEqual(december.map(tab => tab.label), ["November 2026", "December 2026", "January 2027"]);
  assert.deepEqual(december.map(tab => [tab.year, tab.month, tab.upcoming]), [[2026, 10, false], [2026, 11, false], [2027, 0, true]]);
  assert.deepEqual(getChartMonthTabs("2027-01").map(tab => tab.key), ["2026-12", "2027-01", "2027-02"]);
  assert.deepEqual(getChartMonthTabs("2028-03").map(tab => tab.key), ["2028-02", "2028-03", "2028-04"]);
});

test("all twelve main games have unique chart routes and validate game/code pairs", () => {
  assert.equal(MAIN_GAME_PAGES.length, 12);
  assert.equal(new Set(MAIN_GAME_PAGES.map(game => game.href)).size, 12);
  assert.equal(mainGamePage("Delhi Bazar").href, "/delhi-bazar/satta-result-chart/db");
  assert.equal(mainGamePage("gaziyabad").slug, "ghaziabad");
  assert.equal(mainGamePage("disawer").slug, "disawar");
  for (const game of MAIN_GAME_PAGES) {
    assert.equal(parseMainGamePage(game.slug, game.code), game);
    assert.equal(parseMainGamePage(game.key, game.code), game);
    assert.equal(parseMainGamePage(game.slug, "wrong-code"), null);
  }
  assert.equal(parseMainGamePage("unknown", "db"), null);
});

test("market chart links use individual pages for all main games and preserve archive filters", () => {
  for (const game of MAIN_GAME_PAGES) {
    for (const name of [game.key, game.slug, game.name]) {
      assert.equal(marketChartHref(name), game.href);
      assert.equal(marketChartHref(name, { year: 2024, month: 2 }), `${game.href}?year=2024&month=2`);
      assert.equal(marketChartHref(name, { year: "2014" }), `${game.href}?year=2014`);
    }
  }
  assert.equal(marketChartHref("alwar"), "/alwar/satta-result-chart/al");
  assert.equal(marketChartHref("gaziabad"), "/ghaziabad/satta-result-chart/gz");
  assert.equal(marketChartHref("desawar"), "/disawar/satta-result-chart/ds");
  assert.equal(marketChartHref("all", { year: 2024, month: 2 }), "/chart?year=2024&month=2&market=all");
  assert.equal(marketChartHref("main"), "/chart?market=main");
  assert.equal(marketChartHref("Shirdi Dham"), "/chart?market=shirdi-dham");
});

test("sitemap contains public pages and unique canonical yearly charts, excluding internal and future URLs", () => {
  const sitemap = buildSitemap(RESULT_GAMES, new Date("2026-12-31T18:29:59Z"));
  const urls = sitemap.map(entry => new URL(entry.url));
  assert.equal(urls.length, 7 + MAIN_GAME_PAGES.length + RESULT_GAMES.length * 13 - NOINDEX_CHART_PATHS.size);
  for (const game of MAIN_GAME_PAGES) assert.ok(urls.some(url => url.pathname === game.href));
  assert.equal(new Set(urls.map(url => url.href)).size, urls.length);
  for (const url of urls) {
    assert.equal(url.origin, "https://www.sattaofking.com");
    assert.equal(url.search, "");
    assert.ok(!/^\/(admin|api|search|cgi-bin)(\/|$)/.test(url.pathname));
    if (url.pathname.startsWith("/chart/")) {
      const chart = parseYearlyChartSlug(url.pathname.slice("/chart/".length), "2026-12-31");
      assert.ok(chart);
      assert.equal(chart.href, url.pathname);
    }
  }
  for (const path of ["/", "/live-results", "/chart", "/about-us", "/contact-us", "/privacy-policy", "/disclaimer"]) {
    assert.ok(urls.some(url => url.pathname === path));
  }
});

test("only the 51 specified yearly charts are noindex, follow and excluded from the sitemap", () => {
  assert.equal(NOINDEX_CHART_PATHS.size, 51);
  const sitemap = new Set(buildSitemap(RESULT_GAMES, new Date("2026-12-29T12:00:00+05:30")).map(entry => new URL(entry.url).pathname));
  for (const path of NOINDEX_CHART_PATHS) {
    const chart = parseYearlyChartSlug(path.slice("/chart/".length), "2026-12-29");
    assert.equal(chart?.href, path, path);
    assert.deepEqual(yearlyChartRobots(path), { index: false, follow: true });
    assert.ok(!sitemap.has(path), path);
  }
  for (const path of ["/", "/chart", "/live-results", "/chart/disawar-2017", "/chart/gali-2019", "/chart/faridabad-2016", "/chart/ghaziabad-2014", "/chart/sadar-bazar-2016", "/chart/agra-2021", "/chart/gwalior-2023", "/chart/mathura-2017", ...MAIN_GAME_PAGES.map(game => game.href)]) {
    assert.deepEqual(yearlyChartRobots(path), { index: true, follow: true });
    assert.ok(sitemap.has(path), path);
  }
});

test("sitemap adds the new year's archives at IST midnight and validates custom market routes", () => {
  const sitemap = buildSitemap(RESULT_GAMES, new Date("2026-12-31T18:30:00Z"));
  assert.equal(sitemap.length, 7 + MAIN_GAME_PAGES.length + RESULT_GAMES.length * 14 - NOINDEX_CHART_PATHS.size);
  assert.ok(sitemap.some(entry => entry.url.endsWith("/chart/disawar-2027")));
  const custom = buildSitemap([
    ...RESULT_GAMES,
    { key: "custom-bazar", name: "Custom Bazar", time: "01:00 PM" },
    { key: "invalid-123", name: "Invalid 123", time: "02:00 PM" },
  ], new Date("2026-12-22T00:00:00+05:30"));
  assert.ok(custom.some(entry => entry.url.endsWith("/chart/custom-bazar-2026")));
  assert.ok(!custom.some(entry => entry.url.includes("invalid-123")));
});

test("result titles and SEO roll over at IST midnight, including New Year", () => {
  const before = getDefaultHomePageData(new Date("2026-12-31T18:29:59Z"));
  const after = getDefaultHomePageData(new Date("2026-12-31T18:30:00Z"));
  assert.match(before.hero.title, /31 December 2026/);
  assert.match(after.hero.title, /01 January 2027/);
  assert.equal(after.seo.title, after.hero.title);
  assert.match(after.seo.description, /01 January 2027/);
  assert.match(after.seo.description, /2014 to 2027/);
});

test("previously saved dated result titles refresh without rewriting historical years", () => {
  const now = new Date("2027-01-01T00:00:00+05:30");
  assert.equal(resolveLiveCopy("Satta King Result Today – 21 December 2026 (Gali Disawar & Shri Ganesh Live)", now),
    "Satta King Result Today – 01 January 2027 (Gali Disawar & Shri Ganesh Live)");
  assert.equal(resolveLiveCopy("Gali Chart 2020; Public Gambling Act, 1867", now),
    "Gali Chart 2020; Public Gambling Act, 1867");
});

test("saved homepage descriptions refresh daily in IST across search, sharing and schema", () => {
  const content = {
    title: "Satta King Result Today – 27 December 2026 (Gali Disawar & Shri Ganesh Live)",
    description: "Check declared Satta King results for 27 December 2026, IST market timings, and historical charts from 2014 to 2026 for Disawar, Gali, Shri Ganesh, Faridabad and Ghaziabad.",
    path: "/",
  };
  for (const [instant, expectedDate, expectedYear] of [
    ["2026-12-28T18:29:59Z", "28 December 2026", "2026"],
    ["2026-12-28T18:30:00Z", "29 December 2026", "2026"],
    ["2026-12-31T18:30:00Z", "01 January 2027", "2027"],
  ]) {
    const now = new Date(instant);
    const expected = content.description.replace("27 December 2026", expectedDate).replace("2014 to 2026", `2014 to ${expectedYear}`);
    const metadata = createPageMetadata(content, now);
    assert.equal(metadata.description, expected);
    assert.equal(metadata.openGraph.description, expected);
    assert.equal(metadata.twitter.description, expected);
    assert.equal(createPageSchema(content, "WebPage", now).description, expected);
    assert.equal(resolveLiveCopy(content.description, now), expected);
  }
});

test("current month and archive year tokens roll over at IST midnight", () => {
  const content = {
    title: "Sadar Bazar Satta Result Chart (2014–{{year}}) | Satta Of King",
    description: "Check the Sadar Bazar Satta result chart for {{monthYear}} and old records from 2014 to {{year}}.",
  };
  for (const [instant, monthYear, year] of [
    ["2026-12-31T18:29:59Z", "December 2026", "2026"],
    ["2026-12-31T18:30:00Z", "January 2027", "2027"],
    ["2027-01-31T18:30:00Z", "February 2027", "2027"],
  ]) {
    const now = new Date(instant);
    const metadata = createPageMetadata(content, now);
    assert.equal(metadata.title, `Sadar Bazar Satta Result Chart (2014–${year}) | Satta Of King`);
    assert.equal(metadata.description, `Check the Sadar Bazar Satta result chart for ${monthYear} and old records from 2014 to ${year}.`);
    assert.equal(metadata.openGraph.description, metadata.description);
    assert.equal(metadata.twitter.description, metadata.description);
    assert.equal(createPageSchema(content, "CollectionPage", now).description, metadata.description);
    assert.equal(resolveLiveCopy("Disawar Chart 2020; January 2014; Last Updated: December 22, 2026", now),
      "Disawar Chart 2020; January 2014; Last Updated: December 22, 2026");
  }
});

test("information copy and metadata advance archive years without changing policy revision dates", () => {
  const now = new Date("2026-12-31T18:30:00Z");
  const about = getInformationPage("about-us", now);
  assert.match(about.description, /2014–2027/);
  assert.match(about.blocks[0].text, /2014 to 2027/);
  assert.ok(about.blocks.some(block => block.type === "list" && block.items.some(item => item.includes("2014 to 2027"))));
  assert.match(getInformationPage("disclaimer", now).blocks.at(-1).text, /2014–2027/);
  assert.equal(getInformationPage("privacy-policy", now).blocks[0].text, "Last Updated: December 22, 2026");
  assert.ok(!JSON.stringify(about).includes("{{"));
});

test("canonical metadata and page schema use the same page URL and escape script content", () => {
  for (const path of ["/", "/live-results", "/about-us", "/chart/disawar-2026", ...MAIN_GAME_PAGES.map(game => game.href)]) {
    const content = { title: "Records {{year}}", description: "Published results", path };
    const now = new Date("2026-12-31T18:30:00Z");
    const metadata = createPageMetadata(content, now);
    const schema = createPageSchema(content, "CollectionPage", now);
    assert.equal(metadata.alternates.canonical, `${SITE_URL}${path}`);
    assert.equal(metadata.openGraph.url, schema.url);
    assert.equal(metadata.title, schema.name);
    assert.equal(schema.publisher["@id"], `${SITE_URL}/#organization`);
  }
  const payload = { name: "</script><script>alert(1)</script>" };
  const serialized = serializeSchema(payload);
  assert.ok(!serialized.includes("<"));
  assert.deepEqual(JSON.parse(serialized), payload);
});

test("homepage schema links distinct site, organization, page and FAQ entities to visible FAQs", () => {
  const now = new Date("2026-12-31T18:30:00Z");
  const data = getDefaultHomePageData(now);
  const schema = createHomepageSchema(data.seo, data.faqs, now);
  const nodes = [...siteSchema["@graph"], ...schema["@graph"]];
  assert.equal(new Set(nodes.map(node => node["@id"])).size, nodes.length);
  const website = nodes.find(node => node["@type"] === "WebSite");
  const organization = nodes.find(node => node["@type"] === "Organization");
  const page = nodes.find(node => node["@type"] === "WebPage");
  const faq = nodes.find(node => node["@type"] === "FAQPage");
  assert.equal(website.name, "SattaOfKing");
  assert.deepEqual(website.inLanguage, ["hi-Latn", "hi", "en"]);
  assert.equal(website.publisher["@id"], organization["@id"]);
  assert.equal(page.isPartOf["@id"], website["@id"]);
  assert.equal(page.hasPart["@id"], faq["@id"]);
  assert.equal(faq.isPartOf["@id"], page["@id"]);
  assert.equal(faq.mainEntity.length, 8);
  assert.deepEqual(faq.mainEntity.map(entry => ({ question: entry.name, answer: entry.acceptedAnswer.text })), data.faqs);
  const custom = [{ question: "Charts {{year}}?", answer: "Records 2014 to {{year}}. </script>" }];
  const encoded = serializeSchema(createHomepageSchema(data.seo, custom, now));
  assert.ok(encoded.includes("2014 to 2027"));
  assert.ok(!encoded.includes("</script>"));
  assert.equal(JSON.parse(encoded)["@graph"][1].mainEntity[0].acceptedAnswer.text, "Records 2014 to 2027. </script>");
});

test("chart metadata and Hinglish schema use dynamic years and the exact visible FAQs", () => {
  const now = new Date("2026-12-31T18:30:00Z");
  const props = { firstYear: 2014, currentYear: 2027, monthLabel: "November 2024" };
  const faqs = getChartPageFaqs(props);
  const metadata = createPageMetadata(chartPageSeo, now);
  assert.equal(metadata.title, "Satta King Record Chart 2014–2027 | Monthly & Yearly Archive");
  assert.match(metadata.description, /^2014 se 2027 tak/);
  const schema = createChartSchema(chartPageSeo, faqs, now);
  const [page, faq] = schema["@graph"];
  assert.equal(page["@type"], "CollectionPage");
  assert.deepEqual(page.inLanguage, ["hi-Latn", "en"]);
  assert.equal(page.url, metadata.alternates.canonical);
  assert.equal(page.hasPart["@id"], faq["@id"]);
  assert.equal(faq.isPartOf["@id"], page["@id"]);
  assert.equal(faq.mainEntity.length, 4);
  assert.match(faq.mainEntity[0].acceptedAnswer.text, /14 saalon/);
  assert.match(faq.mainEntity[1].acceptedAnswer.text, /November 2024/);
  assert.deepEqual(faq.mainEntity.map(entry => ({ question: entry.name, answer: entry.acceptedAnswer.text })), faqs);
});

test("page metadata resolves the same IST date across search and social previews", () => {
  const metadata = createPageMetadata({ title: "Results {{date}}", description: "Records 2014–{{year}}" },
    new Date("2026-12-31T18:30:00Z"));
  assert.equal(metadata.title, "Results 01 January 2027");
  assert.equal(metadata.description, "Records 2014–2027");
  assert.equal(metadata.openGraph.title, metadata.title);
  assert.equal(metadata.twitter.description, metadata.description);
});

const fastRow = (id, name, today, yesterday = "7") => `<tr class='game-result highlight' id='${id}'>
  <td class="game-details"><h3 class="game-name">${name}</h3><h3 class="game-time"> at 02:30 PM</h3></td>
  <td class="yesterday-number"><h3>${yesterday}</h3></td><td class="today-number"><h3>${today}</h3></td>
</tr>`;
const fastPage = rows => `<time datetime="2026-12-21T14:31:05+05:30">Updated</time><table>${rows}</table>`;

test("Fast importer discovers every result row, preserves zero and excludes ad rows", () => {
  const html = fastPage(fastRow("KB", "KALKA &amp; BAZAR", "00") + fastRow("SV", "SAVERA", "XX") + `<tr class="game-result" id="GL"><td><h3 class="game-name">SHOW YOUR GAME HERE</h3></td></tr>`);
  const snapshot = parseFastResults(html, new Date("2026-12-21T09:02:00Z"));
  assert.equal(snapshot.date, "2026-12-21");
  assert.equal(snapshot.yesterdayDate, "2026-12-20");
  assert.equal(snapshot.sourceUpdatedAt, "2026-12-21T09:01:05.000Z");
  assert.equal(snapshot.games.length, 2);
  assert.deepEqual(snapshot.games[0], { key: "kb", name: "KALKA & BAZAR", time: "02:30 PM", yesterday: "07", today: "00" });
  assert.equal(snapshot.games[1].today, null);
});

test("Fast importer rejects missing dates, changed markup, malformed numbers and conflicting duplicates", () => {
  assert.throws(() => parseFastResults(fastRow("KB", "KALKA", "05")), /date/);
  assert.throws(() => parseFastResults(fastPage("<p>Maintenance</p>")), /No result rows/);
  assert.throws(() => parseFastResults(fastPage(fastRow("KB", "KALKA", "123"))), /result value/);
  assert.throws(() => parseFastResults(fastPage(fastRow("KB", "KALKA", "05").replace('class="today-number"', 'class="changed"'))), /Missing result/);
  assert.throws(() => parseFastResults(fastPage(fastRow("KB", "KALKA", "05") + fastRow("KB", "KALKA", "06"))), /duplicate/);
});

test("Fast saved numbers retain their dates across IST midnight and expire from visible columns", () => {
  const snapshot = parseFastResults(fastPage(fastRow("KB", "KALKA", "00", "22")));
  assert.deepEqual(gamesForDate(snapshot, "2026-12-21")[0], snapshot.games[0]);
  const nextDay = gamesForDate(snapshot, "2026-12-22")[0];
  assert.equal(nextDay.yesterday, "00");
  assert.equal(nextDay.today, null);
  const expired = gamesForDate(snapshot, "2026-12-23")[0];
  assert.equal(expired.yesterday, null);
  assert.equal(expired.today, null);
  assert.equal(snapshot.games[0].today, "00");
});

test("hero shows one current result and two upcoming games, excluding secondary feeds", () => {
  const games = RESULT_GAMES.map(game => ({ ...game, yesterday: "22", today: null }));
  games.find(game => game.key === "sadar-bazar").today = "00";
  games.find(game => game.key === "kaliyar").today = "77";
  const hero = getHeroGames(games, new Date("2026-12-21T14:00:00+05:30"));
  assert.equal(hero.current.length, 1);
  assert.equal(hero.current[0].game.name, "Sadar Bazar");
  assert.equal(hero.current[0].result, "00");
  assert.equal(hero.current[0].previousDay, false);
  assert.equal(hero.current.length + hero.upcoming.length, 3);
  assert.deepEqual(hero.upcoming.map(item => item.game.name), ["Gwalior", "Delhi Bazar"]);
  assert.ok(![...hero.current, ...hero.upcoming].some(item => item.game.name === "Kaliyar"));
});

test("hero orders current results newest first and rolls upcoming games to tomorrow", () => {
  const games = RESULT_GAMES.map(game => ({ ...game, yesterday: "22", today: "05" }));
  const hero = getHeroGames(games, new Date("2026-12-21T23:50:00+05:30"));
  assert.deepEqual(hero.current.map(item => item.game.name), ["Gali"]);
  assert.ok(hero.current.every(item => !item.previousDay));
  assert.deepEqual(hero.upcoming.map(item => item.game.name), ["Disawar", "Sadar Bazar"]);
  assert.ok(hero.upcoming.every(item => item.tomorrow));
});

test("hero leaves missing results waiting and handles empty feeds", () => {
  const games = RESULT_GAMES.map(game => ({ ...game, yesterday: "--", today: null }));
  const hero = getHeroGames(games, new Date("2026-12-21T12:00:00+05:30"));
  assert.equal(hero.current.length, 1);
  assert.ok(hero.current.every(item => item.result === null && !item.previousDay));
  assert.deepEqual(getHeroGames([], new Date()), { current: [], upcoming: [] });
});

const keys = new Set(RESULT_GAMES.map(game => game.key));
const from = "2026-12-01", to = "2026-12-11";
const record = (game, resultNumber, updatedAt = "2026-12-11T09:00:00Z", date = to) => ({ game, date, resultNumber, updatedAt });

test("latest dated correction wins regardless of query order; aliases and zero survive", () => {
  const rows = normalizeDatedResults([record("GHAZIABAD", "00", "2026-12-11T10:00:00Z"), record("gaziyabad", "19"), record("DELHI BAZAAR", "4")], keys, from, to);
  assert.equal(rows.find(row => row.game === "gaziyabad").resultNumber, "00");
  assert.equal(rows.find(row => row.game === "delhi-bazar").resultNumber, "04");
});

test("invalid dates, placeholders and out-of-range records are excluded", () => {
  const rows = normalizeDatedResults([
    record("gali", "--"), record("gali", "XX"), record("gali", "999"),
    record("gali", "45", undefined, "2026-02-30"), record("gali", "45", undefined, "2026-12-12"), record("other-game", "45"), record("gali", "0"),
  ], keys, from, to);
  assert.deepEqual(rows.map(row => row.resultNumber), ["00"]);
});

test("six snapshot markets match Lucky's live snapshot; others keep dated records", () => {
  const rows = mergeLuckyResults([record("gwalior", "57"), record("delhi-bazar", "04")], [
    { name: "GWALIOR", fetchedAt: "2026-12-11T09:47:15Z", todayResult: "71", yesterdayResult: "57" },
    { name: "DELHI BAZAR", fetchedAt: "2026-12-11T09:47:15Z", todayResult: "99" },
  ], keys, from, to);
  assert.equal(rows.find(row => row.game === "gwalior" && row.date === to).resultNumber, "71");
  assert.equal(rows.find(row => row.game === "delhi-bazar").resultNumber, "04");
});

test("snapshot dates use fetchedAt in IST, including midnight and month boundaries", () => {
  const rows = mergeLuckyResults([], [
    { name: "AGRA", fetchedAt: "2026-11-30T18:40:00Z", todayResult: "00", yesterdayResult: "7" },
    { name: "ALWAR", fetchedAt: "not-a-date", todayResult: "10" }, { name: "DWARKA", todayResult: "10" },
  ], keys, "2026-11-01", to);
  assert.deepEqual(rows.map(row => [row.date, row.resultNumber]), [["2026-11-30", "07"], ["2026-12-01", "00"]]);
  assert(!rows.some(row => row.date === to));
});

test("existing imported history remains visible while shared live records override copies", () => {
  const imported = normalizeDatedResults([record("agra", "33", undefined, "2026-12-01"), record("agra", "99", undefined, "2026-12-10")], keys, from, to);
  const live = mergeLuckyResults([], [{ name: "AGRA", fetchedAt: "2026-12-11T09:47:15Z", yesterdayResult: "73", todayResult: "--" }], keys, from, to);
  const result = mergeResultSources(imported, live);
  assert.equal(result.find(row => row.date === "2026-12-01").resultNumber, "33");
  assert.equal(result.find(row => row.date === "2026-12-10").resultNumber, "73");
});

function fakeDatabase(data, calls = []) {
  return { collection(name) { return { find(filter) {
    calls.push({ collection: name, filter });
    const cursor = { sort() { return cursor; }, async toArray() { return data[name] || []; } };
    return cursor;
  } }; } };
}

test("live reads use existing collections and see corrections on the next read", async () => {
  const data = { results: [record("delhi-bazar", "04")], externalgames: [] }, calls = [];
  const db = fakeDatabase(data, calls);
  assert.equal((await readLuckyResults(db, keys, from, to))[0].resultNumber, "04");
  data.results = [record("delhi-bazar", "00")];
  assert.equal((await readLuckyResults(db, keys, from, to))[0].resultNumber, "00");
  assert.deepEqual([...new Set(calls.map(call => call.collection))], ["results", "externalgames"]);
  assert.deepEqual(calls[0].filter, { date: { $gte: from, $lte: to } });
});

test("extra archive links the same ObjectId and string game references", async () => {
  const calls = [], id = { toString: () => "shared-game-id" };
  const rows = await readExtraResults(fakeDatabase({ games: [{ _id: id, name: "SHRI GANESH" }], gameresults: [{ game: "shared-game-id", resultDate: to, result: "05" }] }, calls), keys, from, to);
  assert.equal(rows[0].game, "shri-ganesh");
  assert.equal(rows[0].resultNumber, "05");
  assert.deepEqual(calls[1].filter.game.$in, [id, "shared-game-id"]);
});

test("extra game board reads dated database numbers and timings without fetching snapshots or writing", async () => {
  const calls = [];
  const gameId = { toString: () => "kalka-id" };
  const catalog = [
    { key: "old-kalka-code", name: "KALKA BAZAR", time: "01:00 PM" },
    { key: "sv", name: "SAVERA", time: "02:30 PM" },
    { key: "removed", name: "INACTIVE MARKET", time: "03:00 PM" },
  ];
  const data = {
    games: [{ _id: gameId, name: "KALKA BAZAR", resultTime: "14:30:00" }, { _id: "savera-id", name: "SAVERA", resultTime: "14:30:00" }],
    gameresults: [
      { game: "kalka-id", resultDate: "2026-12-28", result: "38", updatedAt: "2026-12-28T09:49:05Z" },
      { game: gameId, resultDate: "2026-12-29", result: "7", updatedAt: "2026-12-29T09:00:00Z" },
      { game: "kalka-id", resultDate: "2026-12-29", result: "00", updatedAt: "2026-12-29T09:01:00Z" },
      { game: "savera-id", resultDate: "2026-12-28", result: "47" },
      { game: "savera-id", resultDate: "2026-12-29", result: "--" },
      { game: "savera-id", resultDate: "2026-12-30", result: "99" },
    ],
  };
  const db = fakeDatabase(data, calls);
  const board = await readExtraGamesBoard(db, catalog, "2026-12-29");
  assert.deepEqual(board.games, [
    { key: "old-kalka-code", name: "KALKA BAZAR", time: "02:30 PM", yesterday: "38", today: "00" },
    { key: "sv", name: "SAVERA", time: "02:30 PM", yesterday: "47", today: null },
  ]);
  assert.equal(board.sourceUpdatedAt, "2026-12-29T09:01:00.000Z");
  assert.deepEqual(calls.map(call => call.collection), ["games", "gameresults"]);
  assert.deepEqual(calls[0].filter, { isActive: true });
  assert.deepEqual(calls[1].filter.resultDate, { $gte: "2026-12-28", $lte: "2026-12-29" });
  data.gameresults.push({ game: "savera-id", resultDate: "2026-12-29", result: "09" });
  assert.equal((await readExtraGamesBoard(db, catalog, "2026-12-29")).games[1].today, "09");
});

test("extra game board keeps results on their dates across IST New Year", async () => {
  const db = fakeDatabase({
    games: [{ _id: "kalka-id", name: "KALKA BAZAR", resultTime: "14:30:00" }],
    gameresults: [
      { game: "kalka-id", resultDate: "2026-12-30", result: "11" },
      { game: "kalka-id", resultDate: "2026-12-31", result: "22" },
    ],
  });
  const catalog = [{ key: "kb", name: "KALKA BAZAR", time: "02:30 PM" }];
  const today = "2027-01-01";
  const board = await readExtraGamesBoard(db, catalog, today);
  assert.equal(board.yesterday, "2026-12-31");
  assert.equal(board.games[0].yesterday, "22");
  assert.equal(board.games[0].today, null);
});

test("live board includes all twelve main markets once and main records override extra aliases", () => {
  const extras = [
    { key: "ds", name: "DESAWAR", time: "06:00 AM", yesterday: "99", today: "99" },
    { key: "ds-again", name: "Disawer", time: "06:00 AM", yesterday: "88", today: "88" },
    { key: "dw", name: "DWARKA BAZAR", time: "10:00 PM", yesterday: "77", today: "77" },
    { key: "gb", name: "GHAZIABAD", time: "09:00 PM", yesterday: "66", today: "66" },
    { key: "kb", name: "KALKA BAZAR", time: "02:30 PM", yesterday: "38", today: null },
    { key: "sd", name: "DESAWAR SAAM", time: "05:00 PM", yesterday: "12", today: null },
    { key: "sd-again", name: "DISAWAR SAAM", time: "05:00 PM", yesterday: "12", today: null },
  ];
  const today = "2026-12-29";
  const records = [
    { game: "disawer", date: today, resultNumber: "00" },
    { game: "disawer", date: "2026-12-28", resultNumber: "82" },
    { game: "dwarka", date: "2026-12-28", resultNumber: "83" },
  ];
  const games = mergeLiveBoardGames(extras, records, today);
  assert.equal(games.length, 14);
  assert.equal(new Set(games.map(game => game.key)).size, games.length);
  for (const main of MAIN_RESULT_GAMES) {
    const matching = games.filter(game => resultGameKey(game.name) === main.key);
    assert.equal(matching.length, 1, main.name);
    assert.equal(matching[0].name, main.name);
    assert.equal(matching[0].time, main.time);
  }
  assert.deepEqual(games.find(game => game.key === "disawer"), { key: "disawer", name: "Disawar", time: "05:00 AM", yesterday: "82", today: "00" });
  assert.equal(games.find(game => game.key === "dwarka").today, null);
  assert.equal(games.find(game => game.name === "KALKA BAZAR").yesterday, "38");
  assert.equal(games.filter(game => game.name.toLowerCase() === "disawar saam").length, 1);
  assert.ok(games.every(game => !/desawar|desawer|disawer/i.test(game.name)));
  assert.deepEqual(games.slice(0, 12).map(game => game.name), MAIN_RESULT_GAMES.map(game => game.name));
  assert.equal(games[12].name, "KALKA BAZAR");
  assert.equal(mergeLiveBoardGames([], [], today).length, 12);
  assert.equal(mergeLiveBoardGames(extras, [{ game: "disawer", date: "2026-12-31", resultNumber: "42" }], "2027-01-01").find(game => game.key === "disawer").yesterday, "42");
});

test("feed routes five markets to the main database, retains older archives and isolates source failures", async () => {
  process.env.MONGODB_URI = "mongodb://127.0.0.1/test-content";
  process.env.LUCKY_MONGODB_URI = "mongodb://127.0.0.1/test-lucky";
  process.env.EXTRA_GAMES_MONGODB_URI = "mongodb://127.0.0.1/test-extra";
  process.env.MAIN_GAMES_MONGODB_URI = "mongodb://127.0.0.1/test-main";
  const { default: mongoose } = await import("mongoose");
  const { SiteContent } = await import("../lib/models/site-content.ts");
  const calls = [];
  const extra = fakeDatabase({ games: [{ _id: "extra-id", name: "DELHI BAZAR" }], gameresults: [{ game: "extra-id", resultDate: to, result: "99" }] }, calls);
  const lucky = fakeDatabase({ results: [record("delhi-bazar", "04")], externalgames: [] }, calls);
  const mainKeys = new Set(["gwalior", "delhi-matka", "agra", "alwar", "dwarka"]);
  const mainData = {
    games: Array.from(mainKeys, key => ({ _id: `${key}-id`, name: key })),
    gameresults: Array.from(mainKeys, key => ({ game: `${key}-id`, resultDate: to, result: "71" })),
  };
  const mainCalls = [];
  const main = fakeDatabase(mainData, mainCalls);
  let mainUnavailable = false;
  const mainConnection = { collection(name) { if (mainUnavailable) throw new Error("Main feed unavailable"); return main.collection(name); } };
  const connected = [];
  const content = fakeDatabase({ lucky_website_results: [record("agra", "33", undefined, "2026-12-01"), record("agra", "99")] }, calls);
  const original = { connect: mongoose.connect, createConnection: mongoose.createConnection, findOne: SiteContent.findOne };
  mongoose.connect = async () => ({ connection: content });
  mongoose.createConnection = uri => {
    connected.push(uri);
    return { asPromise: async () => uri.includes("test-main") ? mainConnection : uri.includes("test-lucky") ? lucky : extra };
  };
  SiteContent.findOne = () => ({ select() { return this; }, lean: async () => null });
  try {
    const { getResultFeed, getResultRecords, resultSource } = await import("../lib/results.ts");
    for (const game of RESULT_GAMES) assert.equal(resultSource(game.key), mainKeys.has(game.key) ? "main" : "lucky", game.key);
    assert.equal(resultSource("Gwalior Bazar"), "main");
    assert.equal(resultSource("Dwarka Bazar"), "main");
    assert.equal(resultSource("custom-market"), "manual");
    const feed = await getResultFeed(from, to);
    assert.equal(feed.records.find(row => row.game === "delhi-bazar").resultNumber, "04");
    assert.equal(feed.records.find(row => row.game === "agra").resultNumber, "33");
    for (const key of mainKeys) assert.equal(feed.records.find(row => row.game === key && row.date === to).resultNumber, "71", key);
    assert.ok(connected.includes(process.env.MAIN_GAMES_MONGODB_URI));
    assert.deepEqual(mainCalls.map(call => call.collection), ["games", "gameresults"]);
    assert.deepEqual(mainCalls[1].filter.resultDate, { $gte: from, $lte: to });
    assert.deepEqual(feed.unavailableMarkets, []);
    mainData.gameresults.push({ game: "agra-id", resultDate: to, result: "00", updatedAt: "2026-12-11T10:00:00Z" });
    assert.equal((await getResultRecords(from, to, "agra")).find(row => row.date === to).resultNumber, "00");
    mainUnavailable = true;
    const partial = await getResultFeed(from, to);
    assert.deepEqual(new Set(partial.unavailableMarkets), new Set(["Gwalior", "Delhi Matka", "Agra", "Alwar", "Dwarka"]));
    assert.equal(partial.records.find(row => row.game === "delhi-bazar").resultNumber, "04");
    await assert.rejects(getResultRecords(from, to, "alwar"), /temporarily unavailable/);
  } finally {
    Object.assign(mongoose, { connect: original.connect, createConnection: original.createConnection }); SiteContent.findOne = original.findOne;
  }
});
