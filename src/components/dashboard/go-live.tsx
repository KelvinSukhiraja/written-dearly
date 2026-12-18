"use client";
import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { goLive } from "@/app/dashboard/live-actions";
import { ArrowIcon } from "@/components/arrow-icon";
import { CheckinOptions } from "./checkin-choice";
import s from "./go-live.module.css";

export type LiveReadiness = {
  /** Both names entered. */
  names: boolean;
  date: boolean;
  checkin: "qr" | "none" | "";
};

/**
 * Shown the first time a couple sends. There is no separate publish step:
 * this one confirmation makes the invitation live, then sending carries on.
 */
export function GoLive({
  ready,
  onLive,
  previewOnly = false,
}: {
  ready: LiveReadiness;
  onLive: () => void;
  /** Design review: nothing is saved. */
  previewOnly?: boolean;
}) {
  const router = useRouter();
  const [checkin, setCheckin] = useState(ready.checkin);
  const [error, setError] = useState("");
  const [pending, start] = useTransition();
  const details = ready.names && ready.date;
  const canGo = details && !!checkin;

  function go() {
    setError("");
    if (previewOnly) return onLive();
    start(async () => {
      const result = await goLive(checkin || undefined).catch(() => ({
        ok: false as const,
        error: "Your invitation could not go live. Please try again.",
      }));
      if (!result.ok) return setError(result.error);
      onLive();
      router.refresh();
    });
  }

  return (
    <section className={s.panel} aria-labelledby="go-live-title">
      <h3 id="go-live-title" className={s.title}>
        Your first send makes your invitation live
      </h3>
      <p className={s.text}>
        Right now only you can see it. Once it’s live, each guest opens it with
        their own link. You can keep editing afterwards.
      </p>
      <ul className={s.checks} aria-label="Before it goes live">
        <li data-done={ready.names || undefined}>Both names</li>
        <li data-done={ready.date || undefined}>Wedding date</li>
        <li data-done={!!checkin || undefined}>How guests arrive</li>
      </ul>
      {!details && (
        <p className={s.fix}>
          Add {!ready.names && !ready.date ? "both names and the wedding date" : !ready.names ? "both names" : "the wedding date"}{" "}
          on your invitation’s cover first.{" "}
          <a className="underline" href="/dashboard/invitation">
            Open the cover <ArrowIcon />
          </a>
        </p>
      )}
      {details && !ready.checkin && (
        <div className={s.arrival}>
          <p id="go-live-arrival" className={s.label}>
            Will guests check in with a QR pass at the door?
          </p>
          <CheckinOptions
            value={checkin}
            onChange={setCheckin}
            labelledBy="go-live-arrival"
            disabled={pending}
          />
        </div>
      )}
      {error && (
        <p className="notice notice-error" role="alert">
          {error}
        </p>
      )}
      <div className={s.actions}>
        <button
          type="button"
          className="btn btn-primary"
          disabled={!canGo || pending}
          onClick={go}
        >
          {pending ? "Going live…" : "Go live"}
        </button>
        <a
          className="btn btn-secondary"
          href={previewOnly ? "/dev/coastal-options" : "/dashboard/preview"}
          target="_blank"
          rel="noreferrer"
        >
          Preview first <ArrowIcon direction="up-right" />
        </a>
      </div>
      {!canGo && details && (
        <p className={s.hint}>Choose an answer above to continue.</p>
      )}
    </section>
  );
}
