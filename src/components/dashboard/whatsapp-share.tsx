"use client";
import { ArrowIcon } from "@/components/arrow-icon";
import { useState, useTransition } from "react";
import { markInvitationSent, setInvitationPrivacy } from "@/app/dashboard/guest-actions";
import { PRIVATE_NOTE } from "@/lib/email/template";
import { PrivacySetting } from "./privacy-setting";
import type { Guest } from "@/lib/supabase/types";
import { Dialog } from "@/components/ui/dialog";
import { GoLive, type LiveReadiness } from "./go-live";
import { ReceptionPass } from "@/components/templates/reception-pass";
import st from "./invite-steps.module.css";
import {
  invitationLink,
  invitationMessage,
  passMessage,
  reminderMessage,
  publicShareOrigin,
  shareOrigin,
  whatsappUrl,
} from "@/lib/guests/whatsapp";

export function WhatsAppShare({
  guest,
  slug,
  coupleName,
  published,
  qrCheckin = true,
  onClose,
  onEdit,
  onUpdated,
  ready = { names: true, date: true, checkin: "qr" },
  previewOnly = false,
  embedded = false,
  template = "",
  reminderTemplate = "",
  onEditMessage,
}: {
  /** The couple's own words for every guest; empty uses the standard message. */
  template?: string;
  reminderTemplate?: string;
  /** Opens the message editor for everyone. */
  onEditMessage?: (kind: "invitation" | "reminder") => void;
  guest: Guest;
  slug: string;
  coupleName: string;
  published: boolean;
  qrCheckin?: boolean;
  onClose: () => void;
  onEdit?: () => void;
  onUpdated?: (guest: Guest) => void;
  /** What going live still needs, for the first send. */
  ready?: LiveReadiness;
  /** Design review: nothing is saved. */
  previewOnly?: boolean;
  /** Inside the guest panel, which supplies the title and close button. */
  embedded?: boolean;
}) {
  // The first send makes the invitation live; afterwards this is simply true.
  const [wentLive, setWentLive] = useState(false);
  const live = published || wentLive;
  const here = typeof window === "undefined" ? "" : window.location.origin;
  // Testing on a computer: links still point at the live site, which guests can open.
  const origin = here ? shareOrigin(here) : "";
  const testing = !!here && !publicShareOrigin(here);
  // Sent but no reply yet: a reminder is what the couple most likely wants.
  const awaiting = !!guest.invitation_sent_at && guest.rsvp_status === "pending";
  const [mode, setMode] = useState<"invitation" | "reminder" | "pass">(awaiting ? "reminder" : "invitation");
  const [feedback, setFeedback] = useState("");
  const [pending, start] = useTransition();
  const canPass =
    guest.rsvp_status === "attending" &&
    !!guest.checkin_token &&
    (guest.rsvp_attending_count ?? 0) > 0;
  const link =
    origin && guest.public_token
      ? invitationLink(origin, slug, guest.public_token, mode === "pass")
      : "";
  const text =
    mode === "invitation"
      ? invitationMessage(guest, coupleName, link, PRIVATE_NOTE, template)
      : mode === "reminder"
        ? reminderMessage(guest, coupleName, link, PRIVATE_NOTE, reminderTemplate)
        : passMessage(guest, coupleName, link, PRIVATE_NOTE);
  const [edited, setEdited] = useState<string | null>(null);
  const message = edited ?? text;
  const href = whatsappUrl(guest.phone ?? "", message);
  const issue = !live
    ? "Your invitation goes live with your first send."
    : !guest.public_token
      ? "A personal link is not available for this guest yet."
      : !href
          ? "Add a WhatsApp number with its country code in guest details, for example +62 812 3456 7890."
          : "";
  function setSent(sent: boolean) {
    start(async () => {
      try {
        const result = await markInvitationSent(guest.id, guest.version, sent);
        if (!result.ok || !result.guest) {
          setFeedback(result.error ?? "Could not save status.");
          return;
        }
        onUpdated?.(result.guest);
        setFeedback(sent ? "Marked as sent. Finish sending in WhatsApp." : "Sent marker removed.");
      } catch {
        setFeedback("Status could not be confirmed. Refresh before trying again.");
      }
    });
  }
  async function copy() {
    try {
      await navigator.clipboard.writeText(message);
      setFeedback("Message copied. It has not been sent.");
    } catch {
      setFeedback("Could not copy. Select and copy the message below.");
    }
  }
  const body = (
      <div className="space-y-5">
        {(qrCheckin || awaiting) && <p className={st.which} id="which-message">Which message</p>}
        {(qrCheckin || awaiting) && <div className="tab-bar" aria-labelledby="which-message">
          <button
            type="button"
            aria-pressed={mode === "invitation"}
            disabled={pending}
            onClick={() => {
              setMode("invitation");
              setEdited(null);
              setFeedback("");
            }}
          >
            Invitation
          </button>
          {awaiting && (
            <button
              type="button"
              aria-pressed={mode === "reminder"}
              disabled={pending}
              onClick={() => {
                setMode("reminder");
                setEdited(null);
                setFeedback("");
              }}
            >
              Reminder
            </button>
          )}
          {qrCheckin && <button
            type="button"
            aria-pressed={mode === "pass"}
            disabled={!canPass || pending}
            onClick={() => {
              setMode("pass");
              setEdited(null);
              setFeedback("");
            }}
          >
            Wedding-day QR
          </button>}
        </div>}
        <section className={st.step}>
          <h3 className={st.title}><span className={st.num}>1</span>Who can open it</h3>
        <PrivacySetting
          guest={guest}
          disabled={pending}
          onChange={(change) =>
            start(async () => {
              try {
                const result = await setInvitationPrivacy(guest.id, guest.version, change);
                if (!result.ok || !result.guest) {
                  setFeedback(result.error ?? "Could not save this change.");
                  return;
                }
                setEdited(null);
                onUpdated?.(result.guest);
                setFeedback(
                  "unlock" in change
                    ? "Unlocked. The link can now be opened again on new devices."
                    : result.guest.private_link
                      ? "Private invitation on. The message below now asks kindly not to forward it."
                      : "Private invitation off. The link opens on any device.",
                );
              } catch {
                setFeedback("This change could not be confirmed. Refresh before trying again.");
              }
            })
          }
        />
        </section>
        {qrCheckin && !canPass && (
          <p className="text-sm text-muted">
            The wedding-day message becomes available after this guest confirms
            attendance and has a QR pass.
          </p>
        )}
        <section className={st.step}>
          <h3 className={st.title}><span className={st.num}>2</span>Check the message</h3>
          <p className={st.hint}>
            To {guest.phone || "no WhatsApp number yet"}. Changes here are
            just for {guest.name}; the personal link must stay in.
          </p>
        <label className="field">
          <span className="sr-only">Message</span>
          <textarea
            rows={9}
            className="input"
            value={message}
            onChange={(e) => setEdited(e.target.value)}
          />
        </label>
        <div className={st.messageLinks}>
          {edited !== null && (
            <button type="button" className={st.reset} onClick={() => setEdited(null)}>
              Restore the original message
            </button>
          )}
          {onEditMessage && mode !== "pass" && (
            <button
              type="button"
              className={st.reset}
              onClick={() => onEditMessage(mode === "reminder" ? "reminder" : "invitation")}
            >
              Change the words for every guest
            </button>
          )}
        </div>
        </section>
        <section className={st.step}>
          <h3 className={st.title}><span className={st.num}>3</span>Send it</h3>
        {!live ? (
          <GoLive
            ready={ready}
            previewOnly={previewOnly}
            action="Continue"
            onLive={() => {
              setWentLive(true);
              setFeedback("Your invitation is live. Open WhatsApp to send it.");
            }}
          />
        ) : (
          <>
        {issue && (
          <p className="notice" role="status">
            {issue}
          </p>
        )}
        {issue && !href && onEdit && <div className="flex gap-3">
          <button type="button" className="btn btn-secondary" onClick={onEdit}>Fix WhatsApp number</button>
        </div>}
        {mode === "pass" && (
          <div className="border-t border-border pt-5">
            <p className="text-sm text-muted mb-4">
              Download the QR image below and attach it to the WhatsApp message.
              The message also includes a link to the pass.
            </p>
            <ReceptionPass
              token={guest.checkin_token}
              name={guest.name}
              table={guest.table_name}
            />
          </div>
        )}
        <div className="flex flex-wrap gap-3">
          {!issue && href && message.trim() ? (
            <a
              href={href}
              target="_blank"
              rel="noopener noreferrer"
              className="btn btn-primary"
              onClick={() => {
                if (mode === "invitation" && onUpdated && !guest.invitation_sent_at) {
                  setSent(true);
                  return;
                }
                setFeedback("Continue in WhatsApp to send.");
              }}
            >
              Open WhatsApp <ArrowIcon direction="up-right" />
            </a>
          ) : (
            <button className="btn btn-primary" disabled>
              Open WhatsApp
            </button>
          )}
          <button
            className="btn btn-secondary"
            type="button"
            onClick={() => void copy()}
            disabled={!!issue || !message.trim()}
          >
            Copy message
          </button>
        </div>
        <p className={st.hint}>
          WhatsApp opens with the message ready; you press send there.
          {testing && !previewOnly ? <> Testing on this computer: the link points to {origin.replace(/^https:\/\//, "")}.</> : null}
          {guest.email ? <> Prefer email? Use the <a className="underline" href="/dashboard/emails">Email tab</a>.</> : null}
        </p>
          </>
        )}
        </section>
        {mode === "invitation" && onUpdated && live && (
          <div className={st.done}>
            <p className="text-sm">
              {guest.invitation_sent_at
                ? `Marked as sent${guest.opened_at ? " · opened by the guest" : ""}.`
                : "Opening WhatsApp marks this invitation as sent."}
            </p>
            <button
              type="button"
              className={st.reset}
              disabled={pending || (!guest.invitation_sent_at && !!issue)}
              onClick={() => setSent(!guest.invitation_sent_at)}
            >
              {pending ? "Saving…" : guest.invitation_sent_at ? "Not sent? Undo" : "Sent it another way? Mark as sent"}
            </button>
          </div>
        )}
        {feedback && (
          <p role="status" className="notice">
            {feedback}
          </p>
        )}
      </div>
  );
  return embedded ? (
    body
  ) : (
    <Dialog title={`Send invitation · ${guest.name}`} onClose={() => { if (!pending) onClose(); }}>
      {body}
    </Dialog>
  );
}
