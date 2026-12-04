"use client";
import { useSyncExternalStore } from "react";

const DAY = 86_400_000;
const noUpdates = () => () => {};

/** Whole calendar days until the wedding, counted from the couple's own today. */
export function DaysToGo({ date }: { date: string }) {
  const [year, month, day] = date.slice(0, 10).split("-").map(Number);
  const wedding = Date.UTC(year, month - 1, day);
  const days = useSyncExternalStore(
    noUpdates,
    () => {
      const now = new Date();
      return Math.round(
        (wedding - Date.UTC(now.getFullYear(), now.getMonth(), now.getDate())) / DAY,
      );
    },
    () => {
      const now = new Date();
      return Math.round(
        (wedding - Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate())) / DAY,
      );
    },
  );
  const label = new Date(wedding).toLocaleDateString("en-GB", {
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  });
  return (
    <>
      <p className="home-countdown">
        {days > 0 ? (
          <>
            <strong>{days}</strong> {days === 1 ? "day to go" : "days to go"}
          </>
        ) : days === 0 ? (
          <strong className="home-countdown-word">Today</strong>
        ) : (
          <strong className="home-countdown-word">Married</strong>
        )}
      </p>
      <p className="home-date">{label}</p>
    </>
  );
}
