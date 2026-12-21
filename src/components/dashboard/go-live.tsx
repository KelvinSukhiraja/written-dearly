"use client";
import { useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { goLive } from "@/app/dashboard/live-actions";
import { ArrowIcon } from "@/components/arrow-icon";
import { CheckinOptions } from "./checkin-choice";
import s from "./go-live.module.css";

export type LiveReadiness = {
  /** Both names entered. */
  names: boolean;
  /** Each name on its own, when known, so only the missing one is asked. */
  bride?: boolean;
  groom?: boolean;
  date: boolean;
  checkin: "qr" | "none" | "";
};

type Need = "bride" | "groom" | "date" | "checkin";

/**
 * Shown the first time a couple sends. There is no separate publish step and
 * no trip back to the editor: anything still missing is asked right here,
 * then sending starts and the invitation opens to guests.
 */
export function GoLive({
  ready,
  onLive,
  previewOnly = false,
  action = "Start sending",
}: {
  ready: LiveReadiness;
  onLive: () => void;
  /** Design review: nothing is saved. */
  previewOnly?: boolean;
  /** The main button's words once nothing is missing. */
  action?: string;
}) {
  const router = useRouter();
  // Fixed when it opens, so a field doesn't vanish while it's being typed in.
  const [needs] = useState<Need[]>(() =>
    [
      !ready.names && ready.bride !== true && ("bride" as const),
      !ready.names && ready.groom !== true && ("groom" as const),
      !ready.date && ("date" as const),
      !ready.checkin && ("checkin" as const),
    ].filter((n): n is Need => !!n),
  );
  const [bride, setBride] = useState("");
  const [groom, setGroom] = useState("");
  const [date, setDate] = useState("");
  const [checkin, setCheckin] = useState(ready.checkin);
  const [tried, setTried] = useState(false);
  const [error, setError] = useState("");
  const [pending, start] = useTransition();
  const root = useRef<HTMLElement>(null);

  const empty: Record<Need, boolean> = {
    bride: !bride.trim(),
    groom: !groom.trim(),
    date: !date,
    checkin: !checkin,
  };
  const missing = needs.filter((n) => empty[n]);
  const asks = needs.length > 0;

  function go() {
    setError("");
    if (missing.length) {
      setTried(true);
      const first = root.current?.querySelector<HTMLElement>(
        missing[0] === "checkin"
          ? '[aria-labelledby="go-live-checkin"] [role=radio]'
          : `#go-live-${missing[0]}`,
      );
      first?.focus();
      return;
    }
    if (previewOnly) return onLive();
    start(async () => {
      const result = await goLive({
        checkin: checkin || undefined,
        bride_name: needs.includes("bride") ? bride : undefined,
        groom_name: needs.includes("groom") ? groom : undefined,
        wedding_date: needs.includes("date") ? date : undefined,
      }).catch(() => ({
        ok: false as const,
        error: "Something went wrong. Please try again.",
      }));
      if (!result.ok) return setError(result.error);
      onLive();
      router.refresh();
    });
  }

  const flag = (n: Need) => tried && empty[n];
  const note = (n: Need, text: string) =>
    flag(n) ? (
      <span className={s.needed} id={`go-live-${n}-note`}>
        {text}
      </span>
    ) : null;

  return (
    <section ref={root} className={s.panel} aria-labelledby="go-live-title">
      <div className={s.head}>
        <h3 id="go-live-title" className={s.title}>
          {!asks
            ? "Ready to send"
            : needs.length === 1
              ? "One thing before you send"
              : `${needs.length} things before you send`}
        </h3>
        {asks && (
          <p className={s.text}>
            {needs.length === 1 && needs[0] === "checkin"
              ? "You can change this later in Settings."
              : "These go on your invitation. You can change them later."}
          </p>
        )}
      </div>

      {(needs.includes("bride") || needs.includes("groom")) && (
        <div className={s.pair}>
          {needs.includes("bride") && (
            <label className={s.field} data-missing={flag("bride") || undefined}>
              <span className={s.label}>Bride’s name</span>
              <input
                id="go-live-bride"
                className="input"
                value={bride}
                maxLength={120}
                autoComplete="off"
                onChange={(e) => setBride(e.target.value)}
                disabled={pending}
                aria-invalid={flag("bride") || undefined}
                aria-describedby={flag("bride") ? "go-live-bride-note" : undefined}
              />
              {note("bride", "Add the bride’s name")}
            </label>
          )}
          {needs.includes("groom") && (
            <label className={s.field} data-missing={flag("groom") || undefined}>
              <span className={s.label}>Groom’s name</span>
              <input
                id="go-live-groom"
                className="input"
                value={groom}
                maxLength={120}
                autoComplete="off"
                onChange={(e) => setGroom(e.target.value)}
                disabled={pending}
                aria-invalid={flag("groom") || undefined}
                aria-describedby={flag("groom") ? "go-live-groom-note" : undefined}
              />
              {note("groom", "Add the groom’s name")}
            </label>
          )}
        </div>
      )}

      {needs.includes("date") && (
        <label className={s.field} data-missing={flag("date") || undefined}>
          <span className={s.label}>Wedding date</span>
          <input
            id="go-live-date"
            type="date"
            className={`input ${s.date}`}
            value={date}
            onChange={(e) => setDate(e.target.value)}
            disabled={pending}
            aria-invalid={flag("date") || undefined}
            aria-describedby={flag("date") ? "go-live-date-note" : undefined}
          />
          {note("date", "Choose the wedding date")}
        </label>
      )}

      {needs.includes("checkin") && (
        <div className={s.field} data-missing={flag("checkin") || undefined}>
          <p id="go-live-checkin" className={s.label}>
            Will guests show a QR pass at the door?
          </p>
          <CheckinOptions
            value={checkin}
            onChange={setCheckin}
            labelledBy="go-live-checkin"
            disabled={pending}
          />
          {note("checkin", "Choose one to continue")}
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
          disabled={pending}
          onClick={go}
        >
          {pending ? "Saving…" : asks ? `Save and ${action.toLowerCase()}` : action}
        </button>
        <a
          className={s.preview}
          href={previewOnly ? "/dev/coastal-options" : "/dashboard/preview"}
          target="_blank"
          rel="noreferrer"
        >
          Preview your invitation <ArrowIcon direction="up-right" />
        </a>
      </div>
      <p className={s.foot}>
        Only you can see your invitation until your first send. After that,
        guests open it with their own link, and you can still edit it.
      </p>
    </section>
  );
}
