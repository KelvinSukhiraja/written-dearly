"use client";
import { useState } from "react";
import { Dialog } from "@/components/ui/dialog";
import s from "./guest-events-dialog.module.css";

export type CopySource = { id: string; label: string; guests: number };

/** Bring the parties from another of the couple's invitations onto this guest list. */
export function CopyGuestsDialog({
  sources,
  pending,
  error,
  onClose,
  onCopy,
}: {
  sources: CopySource[];
  pending: boolean;
  error: string;
  onClose: () => void;
  onCopy: (sourceId: string) => void;
}) {
  const [chosen, setChosen] = useState(
    () => sources.find((source) => source.guests > 0)?.id ?? "",
  );
  const source = sources.find((item) => item.id === chosen);
  return (
    <Dialog title="Copy guests from another invitation" onClose={onClose}>
      <form
        className={s.form}
        onSubmit={(event) => {
          event.preventDefault();
          if (chosen) onCopy(chosen);
        }}
      >
        <fieldset className={s.step}>
          <legend>Copy every party from</legend>
          <div className={s.events}>
            {sources.map((item) => (
              <label key={item.id} className={s.event}>
                <input
                  type="radio"
                  name="source"
                  value={item.id}
                  checked={chosen === item.id}
                  disabled={!item.guests}
                  onChange={() => setChosen(item.id)}
                />
                <span>
                  <strong>{item.label}</strong>
                  <small>
                    {item.guests ? `${item.guests} ${item.guests === 1 ? "party" : "parties"}` : "No guests yet"}
                  </small>
                </span>
              </label>
            ))}
          </div>
          <p className={s.hint}>
            Names, sides, groups, seats, emails, WhatsApp numbers and notes are copied. Replies, tables,
            events and check-in are not, and each party gets a new invitation link. Parties already on
            this list (same name and number) are skipped. The other invitation stays as it is.
          </p>
        </fieldset>
        {error && (
          <p className="notice notice-error" role="alert">
            {error}
          </p>
        )}
        <div className={s.footer}>
          <p className={s.summary}>
            {source ? `${source.guests} ${source.guests === 1 ? "party" : "parties"} to copy` : "Choose an invitation"}
          </p>
          <div className={s.buttons}>
            <button type="button" className="btn btn-secondary" disabled={pending} onClick={onClose}>
              Cancel
            </button>
            <button type="submit" className="btn btn-primary" disabled={!source?.guests || pending}>
              {pending ? "Copying…" : "Copy guests"}
            </button>
          </div>
        </div>
      </form>
    </Dialog>
  );
}
