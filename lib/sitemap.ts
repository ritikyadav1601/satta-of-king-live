import type { MetadataRoute } from "next";
import type { MarketDefinition } from "./types";
import { istDateKey } from "./result-dates";
import { MAIN_GAME_PAGES } from "./main-game-pages";
import { FIRST_CHART_YEAR, parseYearlyChartSlug, yearlyChartHref } from "./yearly-chart";
import { SITE_URL } from "./seo";
import { NOINDEX_CHART_PATHS } from "@/content/chart-indexing";

const PUBLIC_PATHS = ["/", "/live-results", "/chart", "/about-us", "/contact-us", "/privacy-policy", "/disclaimer"];

export function buildSitemap(
  markets: readonly Pick<MarketDefinition, "key" | "name" | "time">[],
  now = new Date(),
): MetadataRoute.Sitemap {
  const today = istDateKey(now);
  const currentYear = Number(today.slice(0, 4));
  const paths = new Set(PUBLIC_PATHS);
  for (const game of MAIN_GAME_PAGES) paths.add(game.href);

  for (const market of markets) {
    for (let year = FIRST_CHART_YEAR; year <= currentYear; year++) {
      const href = yearlyChartHref(market.name, year);
      const chart = parseYearlyChartSlug(href.slice("/chart/".length), today, markets);
      // Match the route's validation and omit aliases that would redirect.
      if (chart?.href === href && !NOINDEX_CHART_PATHS.has(href)) paths.add(href);
    }
  }

  return Array.from(paths, path => ({
    url: new URL(path, SITE_URL).toString(),
    changeFrequency: path === "/" || path === "/live-results" ? "hourly" : path.includes("chart") ? "daily" : "monthly",
    priority: path === "/" ? 1 : path === "/live-results" || path === "/chart" ? 0.9 : 0.7,
  }));
}
