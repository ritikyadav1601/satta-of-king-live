"use client";

import { useEffect, useState } from "react";
import type { HomePageData } from "@/lib/types";
import { getHeroGames } from "@/lib/result-highlights";
import styles from "./live-result-cards.module.css";
import WaitingClock from "./waiting-clock";

export default function LiveResultCards({ data }: { data: HomePageData }) {
  const [featuredGames, setFeaturedGames] = useState(
    data.featuredGames ?? data.games,
  );
  const [now, setNow] = useState(() => new Date(data.renderedAt));
  const [refreshFailed, setRefreshFailed] = useState(
    Boolean(data.resultsUnavailable),
  );
  useEffect(() => {
    setFeaturedGames(data.featuredGames ?? data.games);
    setNow(new Date(data.renderedAt));
    setRefreshFailed(Boolean(data.resultsUnavailable));
  }, [data.games, data.featuredGames, data.renderedAt, data.resultsUnavailable]);
  useEffect(() => {
    const controller = new AbortController();
    let inFlight = false;
    const refresh = async () => {
      if (document.hidden || inFlight) return;
      inFlight = true;
      try {
        const response = await fetch("/api/content", {
          cache: "no-store",
          signal: controller.signal,
        });
        if (response.ok) {
          const next: HomePageData = await response.json();
          if (!controller.signal.aborted) {
            setFeaturedGames(next.featuredGames ?? next.games);
            setNow(new Date(next.renderedAt));
            setRefreshFailed(Boolean(next.resultsUnavailable));
            window.dispatchEvent(
              new CustomEvent("results-refreshed", { detail: next }),
            );
          }
        } else {
          setRefreshFailed(true);
        }
      } catch {
        if (!controller.signal.aborted) setRefreshFailed(true);
        /* Retain the last available result if a refresh fails. */
      } finally {
        inFlight = false;
      }
    };
    void refresh();
    const timer = setInterval(refresh, 10000);
    const onVisible = () => {
      if (!document.hidden) void refresh();
    };
    window.addEventListener("focus", refresh);
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      clearInterval(timer);
      controller.abort();
      window.removeEventListener("focus", refresh);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, []);
  const highlights = getHeroGames(featuredGames, now);

  return (
    <section aria-label="Main market highlights" className={styles.results}>
      <div className={styles.rows}>
        <section aria-label="Current result" aria-live="polite" aria-atomic="true">
          {highlights.current.map(({ game, result, previousDay }) => (
            <article key={game.name} className={styles.row}>
              <h2 className={styles.name}>{game.name}</h2>
              {result ? <p className={styles.number}>{result}</p> : <div className={styles.waiting}><WaitingClock /></div>}
              <p className={styles.meta}>{previousDay ? "Yesterday" : result ? "Today" : "Result awaited"} | {game.time} IST</p>
            </article>
          ))}
          {!highlights.current.length && <p className={styles.status}>No main market results available.</p>}
        </section>
        <section id="upcoming" aria-label="Next two upcoming games" className={styles.upcoming}>
          {highlights.upcoming.map(({ game, tomorrow }) => (
            <article key={game.name} className={styles.row}>
              <h3 className={styles.name}>{game.name}</h3>
              <div className={styles.waiting}><WaitingClock /></div>
              <p className={styles.meta}>{tomorrow ? "Tomorrow | " : ""}{game.time} IST</p>
            </article>
          ))}
          {!highlights.upcoming.length && <p className={styles.status}>No upcoming games scheduled.</p>}
        </section>
      </div>
      {refreshFailed && (
        <p role="status" className={styles.status}>
          Results temporarily unavailable. Showing the last loaded results while reconnecting...
        </p>
      )}
    </section>
  );
}
