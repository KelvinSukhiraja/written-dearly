"use client";

import { useActionState, useEffect, useState } from "react";
import {
  createInvitation,
  renameInvitation,
  switchInvitation,
} from "@/app/dashboard/invitations-actions";
import type { InvitationSummary } from "@/lib/dashboard/session";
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

function Rename({ invitation, onDone }: { invitation: InvitationSummary; onDone: () => void }) {
  const [state, action, pending] = useActionState(renameInvitation, null);
  useEffect(() => {
    if (state?.ok) onDone();
  }, [state, onDone]);
  return (
    <form action={action} className={s.rename}>
      <input type="hidden" name="id" value={invitation.id} />
      <label htmlFor={`label-${invitation.id}`} className="sr-only">
        Invitation name
      </label>
      <input
        id={`label-${invitation.id}`}
        name="label"
        defaultValue={invitation.label}
        maxLength={80}
        required
        autoFocus
        className="input"
      />
      <button className="btn btn-primary" disabled={pending}>
        {pending ? "Saving…" : "Save"}
      </button>
      <button type="button" className="btn btn-secondary" onClick={onDone}>
        Cancel
      </button>
      {state && !state.ok && (
        <p className="notice notice-error" role="alert">{state.error}</p>
      )}
    </form>
  );
}

function Card({ invitation, current }: { invitation: InvitationSummary; current: boolean }) {
  const [renaming, setRenaming] = useState(false);
  return (
    <li className={`card ${s.card}`} data-current={current || undefined}>
      {renaming ? (
        <Rename invitation={invitation} onDone={() => setRenaming(false)} />
      ) : (
        <div className={s.head}>
          <h2>{invitation.label}</h2>
          <button type="button" className={s.link} onClick={() => setRenaming(true)}>
            Rename<span className="sr-only"> {invitation.label}</span>
          </button>
        </div>
      )}
      <dl className={s.facts}>
        <div><dt>Date</dt><dd>{day(invitation.wedding_date)}</dd></div>
        <div><dt>Guests</dt><dd>{invitation.guests} {invitation.guests === 1 ? "party" : "parties"}</dd></div>
        <div><dt>Status</dt><dd>{invitation.published ? "Published" : "Draft"}</dd></div>
        <div><dt>Link</dt><dd className="break-all">/i/{invitation.slug}</dd></div>
      </dl>
      {current ? (
        <p className={s.current}>You are working on this invitation</p>
      ) : (
        <form action={switchInvitation}>
          <input type="hidden" name="id" value={invitation.id} />
          <button className="btn btn-secondary">
            Open<span className="sr-only"> {invitation.label}</span>
          </button>
        </form>
      )}
    </li>
  );
}

export function InvitationList({
  invitations,
  currentId,
}: {
  invitations: InvitationSummary[];
  currentId: string;
}) {
  return (
    <ul className={s.list} data-reveal>
      {invitations.map((invitation) => (
        <Card key={invitation.id} invitation={invitation} current={invitation.id === currentId} />
      ))}
    </ul>
  );
}

export function NewInvitationForm({ currentLabel }: { currentLabel: string }) {
  const [state, action, pending] = useActionState(createInvitation, null);
  return (
    <form action={action} className={`card ${s.create}`} data-reveal>
      <h2>New invitation</h2>
      <p className="text-sm text-muted">
        For another of your celebrations. It starts as a draft with its own link and an empty guest list.
      </p>
      <div>
        <label htmlFor="new-label" className="text-sm text-muted">Name (only you see this)</label>
        <input id="new-label" name="label" required maxLength={80} placeholder="Jakarta reception" className="input mt-1.5" />
      </div>
      <fieldset className={s.start}>
        <legend className="text-sm text-muted">Start from</legend>
        <label>
          <input type="radio" name="start" value="copy" defaultChecked />
          <span>
            <b>Your couple details and design</b>
            <small>Copies names, photos, story, design, colours, music and gift from {currentLabel}. Events, date and guests start empty.</small>
          </span>
        </label>
        <label>
          <input type="radio" name="start" value="blank" />
          <span>
            <b>A blank invitation</b>
            <small>Starts with the Classic design and nothing filled in.</small>
          </span>
        </label>
      </fieldset>
      {state && !state.ok && <p className="notice notice-error" role="alert">{state.error}</p>}
      <button className="btn btn-primary" disabled={pending}>
        {pending ? "Creating…" : "Create invitation"}
      </button>
    </form>
  );
}
