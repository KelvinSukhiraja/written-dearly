"use client";
import { useMemo, useState, useTransition } from "react";
import { ArrowIcon } from "@/components/arrow-icon";
import { Dialog } from "@/components/ui/dialog";
import { markInvitationSent } from "@/app/dashboard/guest-actions";
import { PRIVATE_NOTE } from "@/lib/email/template";
import {
  invitationLink,
  invitationMessage,
  reminderMessage,
  shareOrigin,
  whatsappUrl,
} from "@/lib/guests/whatsapp";
import type { Guest } from "@/lib/supabase/types";
import { GoLive, type LiveReadiness } from "./go-live";
import s from "./send-queue.module.css";

/**
 * Sends every unsent invitation one after another: open WhatsApp for one
 * guest, come back, and the next is ready. Each one is marked as sent when
 * WhatsApp opens.
 */
export function SendQueue({
  guests,
  slug,
  coupleName,
  published,
  onUpdated,
  onClose,
  previewOnly = false,
  ready = { names: true, date: true, checkin: "qr" },
  reminder = false,
  template = "",
  onEditMessage,
}: {
  /** The couple's own words for every guest; empty uses the standard message. */
  template?: string;
  /** Opens the message editor for everyone. */
  onEditMessage?: () => void;
  /** Remind guests who haven't replied, with a gentler message. */
  reminder?: boolean;
  /** Guests not yet sent, in list order. */
  guests: Guest[];
  slug: string;
  coupleName: string;
  published: boolean;
  onUpdated: (guest: Guest) => void;
  onClose: () => void;
  /** Design review: nothing is saved. */
  previewOnly?: boolean;
  /** What going live still needs, for the first send. */
  ready?: LiveReadiness;
}) {
  const [wentLive, setWentLive] = useState(false);
  const live = published || wentLive;
  // Fixed when the queue opens, so marking a guest as sent doesn't reshuffle it.
  const [queue] = useState(guests);
  const [index, setIndex] = useState(0);
  const [sent, setSent] = useState(0);
  const [skipped, setSkipped] = useState(0);
  const [error, setError] = useState("");
  const [showMessage, setShowMessage] = useState(false);
  const [, start] = useTransition();
  const here = typeof window === "undefined" ? "" : window.location.origin;
  // Testing on a computer: links still point at the live site, which guests can open.
  const origin = here ? shareOrigin(here) : "";
  const guest = queue[index];
  const done = index >= queue.length;

  const message = useMemo(
    () =>
      guest && origin && guest.public_token
        ? (reminder ? reminderMessage : invitationMessage)(guest, coupleName, invitationLink(origin, slug, guest.public_token), PRIVATE_NOTE, template)
        : "",
    [guest, origin, coupleName, slug, reminder, template],
  );
  const href = guest ? whatsappUrl(guest.phone ?? "", message) : null;

  function next(markSent: boolean) {
    if (!guest) return;
    setError("");
    setShowMessage(false);
    if (markSent) {
      setSent((n) => n + 1);
      if (previewOnly) {
        setIndex((i) => i + 1);
        return;
      }
      const current = guest;
      start(async () => {
        try {
          const result = await markInvitationSent(current.id, current.version, true);
          if (result.ok && result.guest) onUpdated(result.guest);
          else setError(`${current.name} could not be marked as sent: ${result.error ?? "please try again"}.`);
        } catch {
          setError(`${current.name} could not be marked as sent. Check it in the list.`);
        }
      });
    } else setSkipped((n) => n + 1);
    setIndex((i) => i + 1);
  }

  return (
    <Dialog title={reminder ? "Send reminders" : "Send invitations"} onClose={onClose} className={s.dialog}>
      {!live ? (
        <div className={s.body}>
          <GoLive ready={ready} previewOnly={previewOnly} onLive={() => setWentLive(true)} />
        </div>
      ) : done ? (
        <div className={s.body} role="status">
          <p className={s.count}>All done</p>
          <h3 className={s.name}>
            {sent} {reminder ? (sent === 1 ? "reminder" : "reminders") : sent === 1 ? "invitation" : "invitations"} sent
          </h3>
          <p className={s.hint}>
            {skipped ? `${skipped} skipped. They stay on the "${reminder ? "Waiting for reply" : "To send"}" list. ` : ""}
            Replies will appear in your guest list as they arrive.
          </p>
          {error && <p className="notice notice-error" role="alert">{error}</p>}
          <button type="button" className="btn btn-primary" onClick={onClose}>Back to guest list</button>
        </div>
      ) : (
        <div className={s.body}>
          <p className={s.count} aria-live="polite">
            {index + 1} of {queue.length}
          </p>
          <span className={s.progress} aria-hidden="true">
            <span style={{ width: `${(index / queue.length) * 100}%` }} />
          </span>
          <h3 className={s.name}>{guest.name}</h3>
          <p className={s.hint}>
            {guest.phone || "No WhatsApp number"} · {guest.invited_count}{" "}
            {guest.invited_count === 1 ? "place" : "places"}
            {guest.private_link ? " · private link" : ""}
          </p>
          <div className={s.links}>
            <button type="button" className={s.toggle} aria-expanded={showMessage} onClick={() => setShowMessage((v) => !v)}>
              {showMessage ? "Hide message" : "Show message"}
            </button>
            {onEditMessage && (
              <button type="button" className={s.toggle} onClick={onEditMessage}>
                Change the words for everyone
              </button>
            )}
          </div>
          {showMessage && <p className={s.message}>{message}</p>}
          {error && <p className="notice notice-error" role="alert">{error}</p>}
          {!href && (
            <p className="notice" role="status">
              This guest has no WhatsApp number with a country code. Skip them for now and add it in their details.
            </p>
          )}
          <div className={s.buttons}>
            {href ? (
              <a
                href={href}
                target="_blank"
                rel="noopener noreferrer"
                className="btn btn-primary"
                onClick={() => next(true)}
              >
                Open WhatsApp <ArrowIcon direction="up-right" />
              </a>
            ) : (
              <button type="button" className="btn btn-primary" disabled>Open WhatsApp</button>
            )}
            <button type="button" className="btn btn-secondary" onClick={() => next(false)}>
              Skip
            </button>
          </div>
          <p className={s.hint}>
            WhatsApp opens with the message ready. Press send there, then come back here for the next guest.
          </p>
        </div>
      )}
    </Dialog>
  );
}
