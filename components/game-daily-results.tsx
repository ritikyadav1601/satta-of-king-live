import { getResultRecords, type ResultRecord } from "@/lib/results";
import ResultsRefresh from "./results-refresh";
import WaitingClock from "./waiting-clock";
import styles from "./game-daily-results.module.css";

type Props = {
  game: { key: string; name: string; time: string };
  today: string;
};

export default async function GameDailyResults({ game, today }: Props) {
  const yesterday = new Date(Date.parse(`${today}T00:00:00Z`) - 86_400_000).toISOString().slice(0, 10);
  let records: ResultRecord[] = [];
  let unavailable = false;
  try {
    records = await getResultRecords(yesterday, today, game.key);
  } catch {
    unavailable = true;
  }
  const values = new Map(records.map(record => [record.date, record.resultNumber]));

  return <section className={styles.box} aria-label={`${game.name} today and yesterday results`}>
    <ResultsRefresh enabled />
    <p className={styles.name}>{game.name}</p>
    <dl className={styles.results} aria-live="polite" aria-atomic="true">
      {[{ label: "Today", date: today }, { label: "Yesterday", date: yesterday }].map(({ label, date }) => {
        const result = values.get(date);
        return <div key={label} className={styles.result}>
          <dt className={styles.label}>{label}</dt>
          <dd className={styles.number}>{result ?? (label === "Today" && !unavailable ? <WaitingClock /> : "--")}</dd>
          <dd className={styles.date}><time dateTime={date}>{new Intl.DateTimeFormat("en-GB", { day: "2-digit", month: "short", year: "numeric", timeZone: "UTC" }).format(new Date(`${date}T00:00:00Z`))}</time></dd>
        </div>;
      })}
    </dl>
    <p className={styles.meta}>Result time: {game.time} IST</p>
    {unavailable && <p role="status" className={styles.status}>Results are temporarily unavailable. Retrying shortly.</p>}
  </section>;
}
