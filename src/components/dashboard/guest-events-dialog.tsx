"use client";
import { useMemo, useState } from "react";
import { Dialog } from "@/components/ui/dialog";
import type { Guest } from "@/lib/supabase/types";
import type { InvitationEvent } from "@/lib/invitations/theme";
import { permittedEvents } from "@/lib/invitations/event-rsvp";
import s from "./guest-events-dialog.module.css";

/**
 * Invite many parties to the same events in one step: pick the events, then pick guests
 * by side, by family/group, by search, or one by one.
 */
export function GuestEventsDialog({
  guests,
  events,
  pending,
  error,
  onClose,
  onApply,
}: {
  guests: Guest[];
  events: InvitationEvent[];
  pending: boolean;
  error: string;
  onClose: () => void;
  onApply: (guestIds: string[], eventIds: string[]) => void;
}) {
  const [chosenEvents, setChosenEvents] = useState<string[]>([]);
  const [picked, setPicked] = useState<Set<string>>(new Set());
  const [query, setQuery] = useState("");

  const sorted = useMemo(
    () => [...guests].sort((a, b) => a.name.localeCompare(b.name)),
    [guests],
  );
  const shown = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return sorted;
    return sorted.filter((g) =>
      [g.name, g.group, g.table_name, g.phone]
        .filter(Boolean)
        .some((v) => String(v).toLowerCase().includes(q)),
    );
  }, [sorted, query]);

  // Quick picks: each side, then every family/group in the list.
  const quick = useMemo(() => {
    const sides = [
      { label: "Bride’s guests", ids: guests.filter((g) => g.side === "bride").map((g) => g.id) },
      { label: "Groom’s guests", ids: guests.filter((g) => g.side === "groom").map((g) => g.id) },
      { label: "Bride & Groom’s guests", ids: guests.filter((g) => g.side === "both").map((g) => g.id) },
    ];
    const groups = new Map<string, string[]>();
    for (const g of guests) {
      const name = g.group?.trim();
      if (name) groups.set(name, [...(groups.get(name) ?? []), g.id]);
    }
    return [
      ...sides,
      ...[...groups.entries()]
        .sort(([a], [b]) => a.localeCompare(b))
        .map(([label, ids]) => ({ label, ids })),
    ].filter((item) => item.ids.length);
  }, [guests]);

  const allIn = (ids: string[]) => ids.length > 0 && ids.every((id) => picked.has(id));
  function toggle(ids: string[], on: boolean) {
    setPicked((current) => {
      const next = new Set(current);
      for (const id of ids) {
        if (on) next.add(id);
        else next.delete(id);
      }
      return next;
    });
  }

  const shownIds = shown.map((g) => g.id);
  const eventNames = events
    .filter((e) => chosenEvents.includes(e.id))
    .map((e) => e.title || "Untitled event");
  const ready = picked.size > 0 && chosenEvents.length > 0;
  const current = (g: Guest) =>
    g.event_ids?.length
      ? `Only ${permittedEvents(events, g.event_ids).map((e) => e.title).join(" & ")}`
      : "All events";

  return (
    <Dialog
      title="Choose events for guests"
      className={s.dialog}
      onClose={() => {
        if (!pending) onClose();
      }}
    >
      <form
        className={s.form}
        onSubmit={(e) => {
          e.preventDefault();
          if (ready) onApply([...picked], chosenEvents);
        }}
      >
        <fieldset className={s.step}>
          <legend>
            <span className={s.number}>1</span> Invite them to
          </legend>
          <div className={s.events}>
            {events.map((item) => (
              <label key={item.id} className={s.event}>
                <input
                  type="checkbox"
                  checked={chosenEvents.includes(item.id)}
                  onChange={(e) =>
                    setChosenEvents((list) =>
                      e.target.checked
                        ? [...list, item.id]
                        : list.filter((id) => id !== item.id),
                    )
                  }
                />
                <span>
                  <strong>{item.title || "Untitled event"}</strong>
                  {(item.date || item.time) && (
                    <small>{[item.date, item.time].filter(Boolean).join(" · ")}</small>
                  )}
                </span>
              </label>
            ))}
          </div>
          <p className={s.hint}>
            This replaces their current events. Tick every event to invite them to all of them.
          </p>
        </fieldset>

        <fieldset className={s.step}>
          <legend>
            <span className={s.number}>2</span> Choose the guests
          </legend>
          {quick.length > 0 && (
            <div className={s.quick} aria-label="Select a whole side or group">
              {quick.map((item) => {
                const on = allIn(item.ids);
                return (
                  <button
                    key={item.label}
                    type="button"
                    className={s.chip}
                    aria-pressed={on}
                    onClick={() => toggle(item.ids, !on)}
                  >
                    {item.label} <span>{item.ids.length}</span>
                  </button>
                );
              })}
            </div>
          )}
          <div className={s.searchRow}>
            <label className={s.search}>
              <span className="sr-only">Search guests</span>
              <input
                className="input"
                type="search"
                placeholder="Search name, group or table"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
              />
            </label>
            <button
              type="button"
              className="btn btn-secondary"
              disabled={!shownIds.length}
              onClick={() => toggle(shownIds, !allIn(shownIds))}
            >
              {allIn(shownIds)
                ? "Unselect shown"
                : query.trim()
                  ? `Select ${shownIds.length} shown`
                  : "Select all"}
            </button>
          </div>
          <ul className={s.list}>
            {shown.map((g) => (
              <li key={g.id}>
                <label className={s.guest}>
                  <input
                    type="checkbox"
                    checked={picked.has(g.id)}
                    onChange={(e) => toggle([g.id], e.target.checked)}
                  />
                  <span className={s.guestName}>{g.name}</span>
                  <span className={s.guestMeta}>
                    {[g.group, current(g)].filter(Boolean).join(" · ")}
                  </span>
                </label>
              </li>
            ))}
            {!shown.length && <li className={s.empty}>No guests match “{query}”.</li>}
          </ul>
        </fieldset>

        {error && (
          <p className="notice notice-error" role="alert">
            {error}
          </p>
        )}
        <div className={s.footer}>
          <p className={s.summary} aria-live="polite">
            {picked.size
              ? `${picked.size} ${picked.size === 1 ? "party" : "parties"} selected`
              : "No guests selected yet"}
            {picked.size > 0 && (
              <button type="button" className={s.clear} onClick={() => setPicked(new Set())}>
                Clear
              </button>
            )}
          </p>
          <div className={s.buttons}>
            <button type="button" className="btn btn-secondary" disabled={pending} onClick={onClose}>
              Cancel
            </button>
            <button type="submit" className="btn btn-primary" disabled={!ready || pending}>
              {pending
                ? "Saving…"
                : ready
                  ? `Invite ${picked.size} to ${eventNames.length === events.length ? "all events" : eventNames.join(" & ")}`
                  : "Choose events and guests"}
            </button>
          </div>
        </div>
      </form>
    </Dialog>
  );
}
