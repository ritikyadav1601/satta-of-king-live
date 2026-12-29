import { MAIN_RESULT_GAMES } from "./game-config";
import { resultGameKey } from "./result-catalog";

const codes = ["sb", "gw", "db", "dm", "sg", "ag", "fb", "al", "gz", "dw", "gl", "ds"] as const;

export const MAIN_GAME_PAGES = MAIN_RESULT_GAMES.map((game, index) => ({
  ...game,
  slug: game.name.toLowerCase().replace(/\s+/g, "-"),
  code: codes[index],
  href: `/${game.name.toLowerCase().replace(/\s+/g, "-")}/satta-result-chart/${codes[index]}`,
}));

export function mainGamePage(name: string) {
  return MAIN_GAME_PAGES.find(game => game.key === resultGameKey(name));
}

export function marketChartHref(market: string, filters: { year?: string | number; month?: string | number } = {}) {
  const game = mainGamePage(market);
  const query = new URLSearchParams();
  if (filters.year !== undefined) query.set("year", String(filters.year));
  if (filters.month !== undefined) query.set("month", String(filters.month));
  if (!game) query.set("market", resultGameKey(market));
  return `${game?.href ?? "/chart"}${query.size ? `?${query}` : ""}`;
}

export function parseMainGamePage(slug: string, code: string) {
  const game = mainGamePage(slug);
  return game?.code === code ? game : null;
}
