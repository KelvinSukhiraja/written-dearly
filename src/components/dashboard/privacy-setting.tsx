"use client";
import type { Guest } from "@/lib/supabase/types";
import s from "./privacy-setting.module.css";

/** The "Private invitation" switch and the Unlock button for one guest. */
export function PrivacySetting({
  guest,
  disabled,
  onChange,
}: {
  guest: Guest;
  disabled: boolean;
  onChange: (change: { private: boolean } | { unlock: true }) => void;
}) {
  const ready = "private_link" in guest;
  const on = guest.private_link === true;
  const places = guest.invited_count;
  const used = Math.min(guest.device_keys?.length ?? 0, places);
  return (
    <section className={s.box} aria-labelledby={`private-${guest.id}`}>
      <label className={s.row}>
        <span>
          <strong id={`private-${guest.id}`}>Private invitation</strong>
          <small>
            Opens on {places === 1 ? "only 1 device" : `up to ${places} devices`}, one
            for each person invited. Anyone else who receives the link sees a kind
            note asking them to contact you.
          </small>
        </span>
        <input
          type="checkbox"
          role="switch"
          className={s.switch}
          checked={on}
          disabled={disabled || !ready}
          onChange={(e) => onChange({ private: e.target.checked })}
        />
      </label>
      {!ready && (
        <p className={s.status}>Private invitations need a database update before they can be switched on.</p>
      )}
      {on && (
        <div className={s.lock}>
          <p className={s.status}>
            {used
              ? `Opened on ${used} of ${places} ${places === 1 ? "device" : "devices"}.`
              : "Not opened yet."}
          </p>
          <button
            type="button"
            className="btn btn-secondary"
            disabled={disabled || !used}
            onClick={() => onChange({ unlock: true })}
          >
            Unlock
          </button>
        </div>
      )}
      {on && used > 0 && (
        <p className={s.help}>
          Unlock if a guest changes phone or can’t open their invitation. Their reply is kept.
        </p>
      )}
    </section>
  );
}
