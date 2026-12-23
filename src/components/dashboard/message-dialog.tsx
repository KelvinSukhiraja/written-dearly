"use client";
import { linkName } from "@/lib/guests/link";
import { useRef, useState, useTransition } from "react";
import { Dialog } from "@/components/ui/dialog";
import { saveWhatsAppMessages } from "@/app/dashboard/guest-actions";
import {
  DEFAULT_INVITATION_TEMPLATE,
  DEFAULT_REMINDER_TEMPLATE,
  MESSAGE_FIELDS,
  fillMessage,
} from "@/lib/guests/whatsapp";
import s from "./message-dialog.module.css";

export type MessageTemplates = { invitation: string; reminder: string };
type Kind = keyof MessageTemplates;

const DEFAULTS: MessageTemplates = {
  invitation: DEFAULT_INVITATION_TEMPLATE,
  reminder: DEFAULT_REMINDER_TEMPLATE,
};

/**
 * Write the WhatsApp words once for every guest. Each guest's name, places
 * and personal link are filled in when it's sent; a live preview shows how.
 */
export function MessageDialog({
  templates,
  coupleName,
  sample,
  initial = "invitation",
  previewOnly = false,
  onSaved,
  onClose,
}: {
  templates: MessageTemplates;
  coupleName: string;
  /** A real guest from the list for the preview, when there is one. */
  sample?: { name: string; invited_count: number } | null;
  initial?: Kind;
  previewOnly?: boolean;
  onSaved: (templates: MessageTemplates) => void;
  onClose: () => void;
}) {
  const [kind, setKind] = useState<Kind>(initial);
  const [text, setText] = useState<MessageTemplates>({
    invitation: templates.invitation || DEFAULTS.invitation,
    reminder: templates.reminder || DEFAULTS.reminder,
  });
  const [error, setError] = useState("");
  const [pending, start] = useTransition();
  const box = useRef<HTMLTextAreaElement>(null);
  const current = text[kind];
  const guest = sample ?? { name: "Sarah & family", invited_count: 2 };
  const preview = fillMessage(
    current,
    guest,
    coupleName,
    `writtendearly.com/i/your-invitation/${linkName(guest.name) || "guest"}-…`,
  );
  const noLink = !/\[link\]/i.test(current);
  const changed =
    text.invitation !== (templates.invitation || DEFAULTS.invitation) ||
    text.reminder !== (templates.reminder || DEFAULTS.reminder);

  function insert(field: string) {
    const el = box.current;
    const at = el ? el.selectionStart : current.length;
    const end = el ? el.selectionEnd : current.length;
    const next = current.slice(0, at) + field + current.slice(end);
    setText((t) => ({ ...t, [kind]: next }));
    requestAnimationFrame(() => {
      el?.focus();
      el?.setSelectionRange(at + field.length, at + field.length);
    });
  }

  function save() {
    setError("");
    // The standard words are stored as "", so later improvements reach them.
    const saved: MessageTemplates = {
      invitation: text.invitation.trim() === DEFAULTS.invitation ? "" : text.invitation.trim(),
      reminder: text.reminder.trim() === DEFAULTS.reminder ? "" : text.reminder.trim(),
    };
    if (!text[kind].trim()) {
      setError("Write a message, or use the standard one.");
      return;
    }
    if (previewOnly) {
      onSaved(saved);
      return;
    }
    start(async () => {
      const result = await saveWhatsAppMessages(saved).catch(() => ({
        ok: false as const,
        error: "Your message could not be saved. Please try again.",
      }));
      if (!result.ok) return setError(result.error);
      onSaved(saved);
    });
  }

  return (
    <Dialog
      title="Your WhatsApp message"
      className={s.dialog}
      onClose={() => {
        if (!pending) onClose();
      }}
    >
      <div className={s.body}>
        <p className={s.intro}>
          Write it once for everyone. Each guest’s name, places and personal
          link are filled in when you send.
        </p>
        <div className="tab-bar" role="group" aria-label="Which message">
          {(
            [
              ["invitation", "Invitation"],
              ["reminder", "Reminder"],
            ] as const
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              aria-pressed={kind === id}
              onClick={() => setKind(id)}
            >
              {label}
            </button>
          ))}
        </div>
        <div className={s.grid}>
          <div className={s.write}>
            <label className={s.label} htmlFor="message-template">
              {kind === "invitation" ? "Invitation message" : "Reminder message"}
            </label>
            <textarea
              id="message-template"
              ref={box}
              className={`input ${s.text}`}
              rows={11}
              maxLength={2000}
              value={current}
              disabled={pending}
              onChange={(e) => setText((t) => ({ ...t, [kind]: e.target.value }))}
            />
            <div className={s.fields}>
              <span>Add:</span>
              {MESSAGE_FIELDS.map(([field, label]) => (
                <button
                  key={field}
                  type="button"
                  disabled={pending}
                  onClick={() => insert(field)}
                >
                  + {label}
                </button>
              ))}
            </div>
            {noLink && (
              <p className={s.warn}>
                The personal link will be added at the end. Guests need it to
                open their invitation.
              </p>
            )}
            {current !== DEFAULTS[kind] && (
              <button
                type="button"
                className={s.reset}
                disabled={pending}
                onClick={() => setText((t) => ({ ...t, [kind]: DEFAULTS[kind] }))}
              >
                Use the standard message
              </button>
            )}
          </div>
          <div className={s.preview} aria-live="polite">
            <p className={s.label}>What {guest.name} will get</p>
            <div className={s.chat}>
              <p className={s.bubble}>{preview}</p>
            </div>
          </div>
        </div>
        {error && (
          <p className="notice notice-error" role="alert">
            {error}
          </p>
        )}
        <div className={s.actions}>
          <button
            type="button"
            className="btn btn-primary"
            disabled={pending || !changed}
            onClick={save}
          >
            {pending ? "Saving…" : "Save for all guests"}
          </button>
          <button
            type="button"
            className="btn btn-secondary"
            disabled={pending}
            onClick={onClose}
          >
            Cancel
          </button>
        </div>
      </div>
    </Dialog>
  );
}
