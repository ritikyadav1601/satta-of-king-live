import { MAIN_RESULT_GAMES } from "./game-config";
import { resultGameKey } from "./result-catalog";
import type { FastGame } from "./fast-results-parser";
import type { ResultRecord } from "./shared-results";

function scheduledMinutes(time: string) {
  const match = time.match(/^(\d{1,2}):(\d{2})\s*(AM|PM)$/i);
  if (!match) return 1440;
  return (Number(match[1]) % 12 + (match[3].toUpperCase() === "PM" ? 12 : 0)) * 60 + Number(match[2]);
}

export function mergeLiveBoardGames(extraGames: readonly FastGame[], mainRecords: readonly ResultRecord[], today: string): FastGame[] {
  const yesterday = new Date(Date.parse(`${today}T00:00:00Z`) - 86_400_000).toISOString().slice(0, 10);
  const games = new Map<string, FastGame>();
  for (const game of extraGames) {
    const name = game.name.replace(/\b(?:desawar|desawer|disawer)\b/gi, "Disawar");
    const key = resultGameKey(name);
    games.set(key, { ...game, key, name });
  }
  const values = new Map(mainRecords.map(record => [`${record.game}|${record.date}`, record.resultNumber]));
  // Main markets use the same authoritative records as the homepage. Replace
  // matching extra rows even when today's main result has not been declared.
  for (const game of MAIN_RESULT_GAMES) {
    games.set(game.key, {
      ...game,
      yesterday: values.get(`${game.key}|${yesterday}`) ?? null,
      today: values.get(`${game.key}|${today}`) ?? null,
    });
  }
  const mainOrder = new Map<string, number>(MAIN_RESULT_GAMES.map((game, index) => [game.key, index]));
  return Array.from(games.values()).sort((a, b) =>
    (mainOrder.get(a.key) ?? MAIN_RESULT_GAMES.length) - (mainOrder.get(b.key) ?? MAIN_RESULT_GAMES.length)
    || scheduledMinutes(a.time) - scheduledMinutes(b.time)
    || a.name.localeCompare(b.name),
  );
}
