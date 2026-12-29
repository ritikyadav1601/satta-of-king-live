import type { Connection } from "mongoose";
import type { FastGame } from "./fast-results-parser";
import { formatResultTime, resultGameKey } from "./result-catalog";
import { istDateKey } from "./result-dates";
import { readExtraResults } from "./shared-results";

export async function readExtraGamesBoard(
  connection: Connection,
  catalog: readonly { key: string; name: string; time: string }[],
  today = istDateKey(),
) {
  const yesterday = new Date(Date.parse(`${today}T00:00:00Z`) - 86_400_000).toISOString().slice(0, 10);
  const activeGames = await connection.collection("games").find(
    { isActive: true },
    { projection: { name: 1, resultTime: 1 } },
  ).toArray();
  // Keep the existing board's game list; match database IDs by market name,
  // since display codes can differ between the old snapshot and the database.
  const gamesByName = new Map(activeGames.map(game => [resultGameKey(String(game.name)), game]));
  const keys = new Set(catalog.map(game => resultGameKey(game.name)));
  const records = await readExtraResults(connection, keys, yesterday, today, activeGames);
  const values = new Map(records.map(record => [`${record.game}|${record.date}`, record.resultNumber]));
  const games: FastGame[] = catalog.flatMap(game => {
    const key = resultGameKey(game.name);
    const stored = gamesByName.get(key);
    if (!stored) return [];
    return [{
      ...game,
      time: stored.resultTime ? formatResultTime(stored.resultTime) : game.time,
      yesterday: values.get(`${key}|${yesterday}`) ?? null,
      today: values.get(`${key}|${today}`) ?? null,
    }];
  });
  const latestUpdate = records.reduce<Date | null>((latest, record) => {
    const date = record.updatedAt;
    return date && !Number.isNaN(date.getTime()) && (!latest || date > latest) ? date : latest;
  }, null);
  return { games, today, yesterday, sourceUpdatedAt: latestUpdate?.toISOString() ?? null };
}
