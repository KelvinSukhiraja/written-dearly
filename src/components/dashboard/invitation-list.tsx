"use client";
import Link from "next/link";
import { useActionState, useEffect, useRef, useState } from "react";
import { MenuGlyph } from "./action-menu";
import { useFormStatus } from "react-dom";
import {
  createInvitation,
  deleteInvitation,
  renameInvitation,
  switchInvitation,
} from "@/app/dashboard/invitations-actions";
import { Dialog } from "@/components/ui/dialog";
import { ArrowIcon } from "@/components/arrow-icon";
import type { InvitationCard } from "@/lib/dashboard/session";
import s from "./invitation-list.module.css";

const day = (date: string | null) =>
  date
    ? new Date(`${date.slice(0, 10)}T00:00:00Z`).toLocaleDateString("en-GB", {
        day: "numeric",
        month: "long",
        year: "numeric",
        timeZone: "UTC",
      })
    : "No date yet";

const couple = (i: InvitationCard) =>
  [i.bride_name, i.groom_name].filter(Boolean).join(" & ") || "Names not added yet";

const initials = (i: InvitationCard) =>
  [i.bride_name, i.groom_name].map((n) => n?.trim()[0]).filter(Boolean).join("&") || "WD";

/** The invitation's cover photo, or its initials on paper when there is none. */
function Cover({ invitation, large = false }: { invitation: InvitationCard; large?: boolean }) {
  return (
    <div className={`${s.cover} ${large ? s.coverLarge : ""}`} aria-hidden="true">
      {invitation.cover ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={invitation.cover} alt="" loading="lazy" />
      ) : (
        <span>{initials(invitation)}</span>
      )}
    </div>
  );
}

function Status({ live }: { live: boolean }) {
  return (
    <span className={s.status} data-live={live || undefined}>
      {live ? "Live" : "Private"}
    </span>
  );
}

/** "12 of 40 sent · 8 replied", with a bar. */
function Progress({ invitation }: { invitation: InvitationCard }) {
  if (!invitation.guests)
    return <p className={s.progressText}>No guests yet</p>;
  return (
    <div className={s.progress}>
      <p className={s.progressText}>
        <b>{invitation.sent}</b> of {invitation.guests} sent · <b>{invitation.replied}</b> replied
      </p>
      <span className={s.bar} aria-hidden="true">
        <span style={{ width: `${(invitation.sent / invitation.guests) * 100}%` }} />
      </span>
    </div>
  );
}

/** A small "⋯" menu: Rename and Delete stay out of the way until needed. */
function MoreMenu({
  label,
  disabled,
  onRename,
  onDelete,
}: {
  label: string;
  disabled?: boolean;
  onRename: () => void;
  onDelete: () => void;
}) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const close = (e: Event) => {
      if (e instanceof KeyboardEvent && e.key !== "Escape") return;
      if (e instanceof MouseEvent && ref.current?.contains(e.target as Node)) return;
      setOpen(false);
    };
    document.addEventListener("mousedown", close);
    document.addEventListener("keydown", close);
    return () => {
      document.removeEventListener("mousedown", close);
      document.removeEventListener("keydown", close);
    };
  }, [open]);
  return (
    <div className={s.more} ref={ref}>
      <button
        type="button"
        className={s.moreButton}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label={`More for ${label}`}
        disabled={disabled}
        onClick={() => setOpen((v) => !v)}
      >
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <circle cx="5" cy="12" r="1.8" />
          <circle cx="12" cy="12" r="1.8" />
          <circle cx="19" cy="12" r="1.8" />
        </svg>
      </button>
      {open && (
        <div className={s.menu} role="menu">
          <button type="button" role="menuitem" onClick={() => { setOpen(false); onRename(); }}>
            <MenuGlyph name="edit" className={s.menuIcon} />
            Rename
          </button>
          <hr className={s.menuDivider} />
          <button type="button" role="menuitem" className={s.menuDanger} onClick={() => { setOpen(false); onDelete(); }}>
            <MenuGlyph name="remove" className={s.menuIcon} />
            Delete…
          </button>
        </div>
      )}
    </div>
  );
}

function RenameDialog({ invitation, onClose }: { invitation: InvitationCard; onClose: () => void }) {
  const [state, action, pending] = useActionState(renameInvitation, null);
  useEffect(() => {
    if (state?.ok) onClose();
  }, [state, onClose]);
  return (
    <Dialog title="Rename invitation" onClose={onClose}>
      <form action={action} className={s.dialogForm}>
        <input type="hidden" name="id" value={invitation.id} />
        <label className="field">
          <span>Name (only you see this)</span>
          <input name="label" defaultValue={invitation.label} maxLength={80} required autoFocus className="input" />
        </label>
        {state && !state.ok && <p className="notice notice-error" role="alert">{state.error}</p>}
        <div className={s.dialogActions}>
          <button type="button" className="btn btn-secondary" onClick={onClose} disabled={pending}>Cancel</button>
          <button className="btn btn-primary" disabled={pending}>{pending ? "Saving…" : "Save name"}</button>
        </div>
      </form>
    </Dialog>
  );
}

function DeleteDialog({
  invitation,
  only,
  onClose,
}: {
  invitation: InvitationCard;
  /** The couple's only invitation: a blank one replaces it. */
  only: boolean;
  onClose: () => void;
}) {
  const [state, action, pending] = useActionState(deleteInvitation, null);
  const [typed, setTyped] = useState("");
  // Guests or a live link: worth typing a word, not just a click.
  const careful = invitation.published || invitation.guests > 0;
  const ready = !careful || typed.trim().toLowerCase() === "delete";
  return (
    <Dialog title={`Delete ${invitation.label}?`} onClose={onClose}>
      <form action={action} className={s.dialogForm}>
        <input type="hidden" name="id" value={invitation.id} />
        <p>This permanently removes:</p>
        <ul className={s.list}>
          <li>the invitation, its design, photos and music</li>
          <li>
            {invitation.guests} {invitation.guests === 1 ? "guest" : "guests"} with their replies and wishes
          </li>
          {invitation.published && <li>every guest’s link, which will stop working</li>}
        </ul>
        <p className={s.warn}>
          This can’t be undone.
          {only && " It’s your only invitation, so you’ll start again with a blank one."}
        </p>
        {careful && (
          <label className="field">
            <span>Type <b>delete</b> to confirm</span>
            <input
              name="confirm"
              className="input"
              autoComplete="off"
              autoCapitalize="none"
              value={typed}
              onChange={(e) => setTyped(e.target.value)}
            />
          </label>
        )}
        {state && !state.ok && <p className="notice notice-error" role="alert">{state.error}</p>}
        <div className={s.dialogActions}>
          <button type="button" className="btn btn-secondary" onClick={onClose} disabled={pending}>Keep it</button>
          <button className={`btn ${s.danger}`} disabled={!ready || pending}>
            {pending ? "Deleting…" : "Delete invitation"}
          </button>
        </div>
      </form>
    </Dialog>
  );
}

/** Opening reloads the whole dashboard for that invitation, so say so at once. */
function OpenButton({ label }: { label: string }) {
  const { pending } = useFormStatus();
  return (
    <button className="btn btn-primary" disabled={pending}>
      {pending ? (
        <>
          <span className={s.spinner} aria-hidden="true" />
          Opening…
        </>
      ) : (
        <>
          Open<span className="sr-only"> {label}</span>
        </>
      )}
    </button>
  );
}

function useCardDialogs(invitation: InvitationCard, only: boolean) {
  const [dialog, setDialog] = useState<"rename" | "delete" | null>(null);
  const element =
    dialog === "rename" ? (
      <RenameDialog invitation={invitation} onClose={() => setDialog(null)} />
    ) : dialog === "delete" ? (
      <DeleteDialog invitation={invitation} only={only} onClose={() => setDialog(null)} />
    ) : null;
  return { element, rename: () => setDialog("rename"), remove: () => setDialog("delete") };
}

/** The invitation the dashboard is working on: large, with shortcuts. */
function CurrentCard({ invitation, only }: { invitation: InvitationCard; only: boolean }) {
  const dialogs = useCardDialogs(invitation, only);
  return (
    <article className={`card ${s.current}`} aria-labelledby={`inv-${invitation.id}`}>
      <Cover invitation={invitation} large />
      <div className={s.currentBody}>
        <div className={s.topline}>
          <span className={s.badge}>Open now</span>
          <MoreMenu label={invitation.label} onRename={dialogs.rename} onDelete={dialogs.remove} />
        </div>
        <h2 id={`inv-${invitation.id}`} className={s.title}>{invitation.label}</h2>
        <p className={s.meta}>
          {couple(invitation)} · {day(invitation.wedding_date)} · {invitation.design === "coastal" ? "Coastal" : "Classic"} design
        </p>
        <div className={s.statusRow}>
          <Status live={invitation.published} />
          <span className={s.hint}>
            {invitation.published
              ? "Guests can open it with their personal links."
              : "Only you can see it until your first send."}
          </span>
        </div>
        <Progress invitation={invitation} />
        <div className={s.shortcuts}>
          <Link className="btn btn-primary" href="/dashboard/guests">
            {invitation.guests ? "Guests & sending" : "Add guests"}
          </Link>
          <Link className="btn btn-secondary" href="/dashboard/invitation">Edit invitation</Link>
          <Link className={s.textLink} href="/dashboard/preview" target="_blank">
            Preview <ArrowIcon direction="up-right" />
          </Link>
        </div>
      </div>
      {dialogs.element}
    </article>
  );
}

function OtherCard({
  invitation,
  busy,
  onOpen,
}: {
  invitation: InvitationCard;
  /** Another invitation is opening; wait for it. */
  busy: boolean;
  onOpen: () => void;
}) {
  const dialogs = useCardDialogs(invitation, false);
  return (
    <li className={`card ${s.other}`}>
      <Cover invitation={invitation} />
      <div className={s.otherBody}>
        <div className={s.topline}>
          <Status live={invitation.published} />
          <MoreMenu label={invitation.label} disabled={busy} onRename={dialogs.rename} onDelete={dialogs.remove} />
        </div>
        <h3 className={s.otherTitle}>{invitation.label}</h3>
        <p className={s.meta}>{day(invitation.wedding_date)}</p>
        <Progress invitation={invitation} />
        <form action={switchInvitation} onSubmit={onOpen} className={s.openForm}>
          <input type="hidden" name="id" value={invitation.id} />
          <fieldset disabled={busy} className="contents">
            <OpenButton label={invitation.label} />
          </fieldset>
        </form>
      </div>
      {dialogs.element}
    </li>
  );
}

function NewInvitationForm({ currentLabel }: { currentLabel: string }) {
  const [state, action, pending] = useActionState(createInvitation, null);
  return (
    <form action={action} className={s.dialogForm}>
      <p className={s.lead}>
        For another celebration, such as a reception in another city. It gets its own link, events and guest list, and stays private until you send it.
      </p>
      <label className="field">
        <span>Name (only you see this)</span>
        <input name="label" required maxLength={80} placeholder="Jakarta reception" className="input" autoFocus />
      </label>
      <fieldset className={s.start}>
        <legend>Start from</legend>
        <label>
          <input type="radio" name="start" value="copy" defaultChecked />
          <span>
            <b>A copy of {currentLabel}</b>
            <small>Names, photos, story, design, colours, music and gift. Events, date and guests start empty.</small>
          </span>
        </label>
        <label>
          <input type="radio" name="start" value="blank" />
          <span>
            <b>A blank invitation</b>
            <small>The Classic design with nothing filled in.</small>
          </span>
        </label>
      </fieldset>
      {state && !state.ok && <p className="notice notice-error" role="alert">{state.error}</p>}
      <div className={s.dialogActions}>
        <button className="btn btn-primary" disabled={pending}>
          {pending ? "Creating…" : "Create invitation"}
        </button>
      </div>
    </form>
  );
}

/** Your invitations: the open one first, then the others, then a way to add more. */
export function InvitationsView({
  invitations,
  currentId,
  startCreating = false,
}: {
  invitations: InvitationCard[];
  currentId: string;
  /** From the switcher's "+ New invitation". */
  startCreating?: boolean;
}) {
  const [opening, setOpening] = useState<string | null>(null);
  const [creating, setCreating] = useState(startCreating);
  const current = invitations.find((i) => i.id === currentId) ?? invitations[0];
  const others = invitations.filter((i) => i.id !== current?.id);
  return (
    <div className={s.view} data-reveal>
      <div className={s.head}>
        <p className={s.intro}>
          Each celebration has its own invitation, guest list and link. Everything in the dashboard — design, guests, check-in — belongs to the one that’s open.
        </p>
        <button type="button" className="btn btn-primary" onClick={() => setCreating(true)}>
          <svg width="16" height="16" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><path d="M10 4v12M4 10h12" /></svg>
          New invitation
        </button>
      </div>

      {current && <CurrentCard invitation={current} only={invitations.length === 1} />}

      {others.length > 0 ? (
        <section aria-labelledby="other-invitations">
          <h2 id="other-invitations" className={s.sectionTitle}>
            Your other {others.length === 1 ? "invitation" : `${others.length} invitations`}
          </h2>
          <ul className={s.grid}>
            {others.map((invitation) => (
              <OtherCard
                key={invitation.id}
                invitation={invitation}
                busy={!!opening && opening !== invitation.id}
                onOpen={() => setOpening(invitation.id)}
              />
            ))}
          </ul>
        </section>
      ) : (
        <section className={s.empty} aria-labelledby="another">
          <h2 id="another">Planning more than one celebration?</h2>
          <p>
            Holding a wedding in one city and a reception in another? Give each its own invitation, with its own date, events and guests. Switch between them from the menu at any time.
          </p>
          <button type="button" className="btn btn-secondary" onClick={() => setCreating(true)}>
            + Add another invitation
          </button>
        </section>
      )}

      {creating && (
        <Dialog title="New invitation" onClose={() => setCreating(false)}>
          <NewInvitationForm currentLabel={current?.label ?? "this invitation"} />
        </Dialog>
      )}
    </div>
  );
}
