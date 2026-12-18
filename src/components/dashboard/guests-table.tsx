"use client";
import type { LiveReadiness } from "./go-live";
import { GuestPanel, type GuestPanelTab } from "./guest-panel";
import { useMemo, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import {
  addGuest,
  deleteGuest,
  importGuests,
  type ActionResult,
} from "@/app/dashboard/actions";
import { saveGuest, setGuestEvents } from "@/app/dashboard/guest-actions";
import { Dialog } from "@/components/ui/dialog";
import { StatusBadge } from "./status-badge";
import { GuestForm } from "./guest-form";
import { GuestImport } from "./guest-import";
import { GuestEventsDialog } from "./guest-events-dialog";
import { CopyGuestsDialog, type CopySource } from "./copy-guests-dialog";
import { SendQueue } from "./send-queue";
import { copyGuestsFrom } from "@/app/dashboard/invitations-actions";
import s from "./guests.module.css";
import { WhatsAppShare } from "./whatsapp-share";
import { guestSummary, arrivedCount } from "@/lib/guests/summary";
import type { Guest } from "@/lib/supabase/types";
import type { InvitationEvent } from "@/lib/invitations/theme";
import {
  eventResponseMap,
  eventTotals,
  permittedEvents,
} from "@/lib/invitations/event-rsvp";

/** A small speech bubble for the send button. */
function ChatIcon() {
  return (
    <svg className="guest-send-icon" viewBox="0 0 20 20" aria-hidden="true">
      <path d="M10 2.5c4.4 0 8 3 8 6.8s-3.6 6.8-8 6.8c-1 0-1.9-.1-2.8-.4L3 17.5l1.2-3.3C2.8 13 2 11.3 2 9.3 2 5.5 5.6 2.5 10 2.5Z" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round" />
    </svg>
  );
}

export function GuestsTable({
  guests,
  slug = "",
  events = [],
  published = false,
  coupleName = "Our wedding",
  setupIssue = "",
  eventRsvp = false,
  previewOnly = false,
  liveReady,
  qrCheckin = true,
  otherInvitations = [],
}: {
  guests: Guest[];
  slug?: string;
  events?: InvitationEvent[];
  published?: boolean;
  coupleName?: string;
  setupIssue?: string;
  eventRsvp?: boolean;
  previewOnly?: boolean;
  /** What the first send (going live) still needs. */
  liveReady?: LiveReadiness;
  qrCheckin?: boolean;
  /** The couple's other invitations, to copy guests from. */
  otherInvitations?: CopySource[];
}) {
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState("all");
  const [delivery, setDelivery] = useState("all");
  const [sort, setSort] = useState("name");
  const [page, setPage] = useState(0);
  const [pageSize, setPageSize] = useState(25);
  const [editing, setEditing] = useState<Guest | "new" | null>(null);
  const [sharing, setSharing] = useState<Guest | null>(null);
  const [removing, setRemoving] = useState<Guest | null>(null);
  const [importing, setImporting] = useState(false);
  const [assigning, setAssigning] = useState(false);
  const [copying, setCopying] = useState(false);
  const [sendingAll, setSendingAll] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [pending, start] = useTransition();
  const filtered = useMemo(
    () =>
      guests
        .filter((g) => {
          const term = query.trim().toLowerCase();
          const digits = term.replace(/\D/g, "");
          return (
            (status === "all" || g.rsvp_status === status) &&
            (delivery === "all" ||
              (delivery === "sent"
                ? !!g.invitation_sent_at
                : delivery === "opened"
                  ? !!g.opened_at
                  : delivery === "unopened"
                    ? !!g.invitation_sent_at && !g.opened_at
                    : !g.invitation_sent_at)) &&
            ([g.name, g.group, g.phone, g.email, g.table_name].some((v) =>
              v?.toLowerCase().includes(term),
            ) ||
              (!!digits &&
                !/[a-z]/i.test(term) &&
                !!g.phone?.replace(/\D/g, "").includes(digits)))
          );
        })
        .sort((a, b) =>
          sort === "name-desc"
            ? b.name.localeCompare(a.name)
            : sort === "size"
              ? b.invited_count - a.invited_count
              : a.name.localeCompare(b.name),
        ),
    [guests, query, status, delivery, sort],
  );
  const currentPage = Math.min(
    page,
    Math.max(0, Math.ceil(filtered.length / pageSize) - 1),
  );
  const visible = filtered.slice(
    currentPage * pageSize,
    (currentPage + 1) * pageSize,
  );
  const totals = guestSummary(guests);
  const attendance = (g: Guest) =>
    eventRsvp && (
      <span className="guest-subline">
        {permittedEvents(events, g.event_ids)
          .map(
            (e) =>
              `${e.title}: ${eventResponseMap(g.event_responses)[e.id] === "attending" && g.rsvp_status === "attending" ? `${g.rsvp_attending_count ?? 0} attending` : eventResponseMap(g.event_responses)[e.id] === "declined" ? "not attending" : "awaiting reply"}`,
          )
          .join(" · ")}
      </span>
    );
  const privacy = (g: Guest) =>
    g.private_link && (
      <span className="guest-subline">
        Private · opened on {Math.min(g.device_keys?.length ?? 0, g.invited_count)} of{" "}
        {g.invited_count}
      </span>
    );
  const edit = editing && editing !== "new" ? editing : null;
  function openEditor(guest: Guest | "new") {
    setError("");
    setMessage("");
    setEditing(guest);
  }
  function run<R extends { ok: boolean; error?: string }>(
    action: () => Promise<R>,
    success: string | ((result: R) => string),
  ) {
    if (previewOnly) {
      setMessage("Preview only — no changes were saved.");
      setRemoving(null);
      setImporting(false);
      setAssigning(false);
      setCopying(false);
      return;
    }
    setError("");
    start(async () => {
      try {
        const result = await action();
        if (!result.ok) {
          setError(result.error ?? "Please try again.");
          return;
        }
        setMessage(typeof success === "function" ? success(result) : success);
        setRemoving(null);
        setImporting(false);
        setAssigning(false);
        setCopying(false);
        router.refresh();
      } catch {
        setError(
          "Your change could not be confirmed. Refresh before trying again.",
        );
      }
    });
  }
  function save(form: FormData, prepare: boolean) {
    if (previewOnly) {
      setMessage("Preview only — no changes were saved.");
      setEditing(null);
      return;
    }
    setError("");
    start(async () => {
      try {
        const result = (
          edit ? await saveGuest(edit.id, form) : await addGuest(null, form)
        ) as ActionResult;
        if (!result.ok) {
          setError(result.error);
          return;
        }
        setEditing(null);
        setMessage(edit ? "Guest updated." : "Guest added.");
        router.refresh();
        if (prepare && result.guest) setSharing(result.guest);
      } catch {
        setError(
          "Your save could not be confirmed. Keep these details and refresh before trying again.",
        );
      }
    });
  }
  const details = (g: Guest) =>
    [
      g.side === "bride" ? "Bride’s guest" : "Groom’s guest",
      g.group,
      g.table_name && `Table ${g.table_name}`,
      g.event_ids?.length && events.length > 1
        ? `Only ${permittedEvents(events, g.event_ids).map((e) => e.title).join(" & ")}`
        : null,
    ]
      .filter(Boolean)
      .join(" · ");
  const sentPill = (g: Guest) =>
    g.opened_at ? (
      <span className={s.opened} title={`Opened ${new Date(g.opened_at).toLocaleString("en-GB", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" })}`}>
        Opened
      </span>
    ) : (
      <span className={g.invitation_sent_at ? s.sent : s.unsent}>
        {g.invitation_sent_at ? "Sent" : "Not sent yet"}
      </span>
    );
  const people = (g: Guest) => (
    <>
      <span className={s.peopleMain}>{g.invited_count} invited</span>
      {g.rsvp_status === "attending" && (
        <span className="guest-subline">{g.rsvp_attending_count ?? g.invited_count} coming{qrCheckin && arrivedCount(g) > 0 ? ` · ${arrivedCount(g)} arrived` : ""}</span>
      )}
    </>
  );
  const actions = (g: Guest) => (
    <div className={`guest-actions ${s.actions}`}>
      {/* The next step is the strong button: sending, until it's done. */}
      <button
        className={g.invitation_sent_at ? "btn btn-secondary" : "btn btn-primary guest-send"}
        disabled={!!setupIssue}
        onClick={() => {
          setError("");
          setSharing(g);
        }}
        aria-label={`${g.invitation_sent_at ? "Send again to" : "Send invitation to"} ${g.name} on WhatsApp`}
      >
        {!g.invitation_sent_at && <ChatIcon />}
        {g.invitation_sent_at ? "Send again" : "Send invite"}
      </button>
      <button
        className="btn btn-secondary"
        disabled={!!setupIssue}
        onClick={() => openEditor(g)}
        aria-label={`${g.name}: details, number and places`}
      >
        Details
      </button>
    </div>
  );
  const sent = guests.filter((g) => !!g.invitation_sent_at).length;
  const opened = guests.filter((g) => !!g.opened_at).length;
  const replied = guests.length - totals.pending;
  const counts = {
    all: guests.length,
    pending: totals.pending,
    attending: guests.filter((g) => g.rsvp_status === "attending").length,
    declined: guests.filter((g) => g.rsvp_status === "declined").length,
  };
  function focus(next: { status?: string; delivery?: string }) {
    setStatus(next.status ?? "all");
    setDelivery(next.delivery ?? "all");
    setQuery("");
    setPage(0);
  }
  const disabled = pending || !!setupIssue;
  return (
    <div className="space-y-5">
      <ol className={s.journey} aria-label="Guest list progress">
        <li data-done={guests.length > 0 || undefined}>
          <span className={s.stepNo} aria-hidden="true">{guests.length ? "✓" : "1"}</span>
          <div>
            <h2>Add guests</h2>
            <p>
              {guests.length
                ? `${guests.length} ${guests.length === 1 ? "invitation" : "invitations"} · ${totals.reserved} ${totals.reserved === 1 ? "person" : "people"}`
                : "One row per guest or family."}
            </p>
          </div>
        </li>
        <li data-done={(guests.length > 0 && sent === guests.length) || undefined}>
          <span className={s.stepNo} aria-hidden="true">{guests.length > 0 && sent === guests.length ? "✓" : "2"}</span>
          <div>
            <h2>Send invitations</h2>
            <p>
              {guests.length
                ? `${sent} of ${guests.length} sent${opened ? ` · ${opened} opened` : ""}`
                : "Share each personal link."}
            </p>
            {guests.length > 0 && (
              <span className={s.bar} aria-hidden="true"><span style={{ width: `${(sent / guests.length) * 100}%` }} /></span>
            )}
            {sent < guests.length && (
              <div className={s.stepActions}>
                <button
                  type="button"
                  className="btn btn-primary"
                  disabled={disabled}
                  onClick={() => {
                    setError("");
                    setMessage("");
                    setSendingAll(true);
                  }}
                >
                  Send all ({guests.length - sent})
                </button>
                <button type="button" className={s.stepLink} onClick={() => focus({ delivery: "unsent" })}>
                  Show {guests.length - sent} not sent
                </button>
              </div>
            )}
            {!published && guests.length > 0 && (
              <p className={s.stepNote}>
                Only you can see your invitation until your first send.{" "}
                <a href={previewOnly ? "/dev/coastal-options" : "/dashboard/preview"} target="_blank" rel="noreferrer">
                  Preview it
                </a>
              </p>
            )}
          </div>
        </li>
        <li data-done={(guests.length > 0 && totals.pending === 0) || undefined}>
          <span className={s.stepNo} aria-hidden="true">{guests.length > 0 && totals.pending === 0 ? "✓" : "3"}</span>
          <div>
            <h2>Collect replies</h2>
            <p>
              {guests.length
                ? `${replied} of ${guests.length} replied · ${totals.confirmed} ${totals.confirmed === 1 ? "person" : "people"} attending`
                : "RSVPs appear here as they arrive."}
            </p>
            {guests.length > 0 && (
              <span className={s.bar} aria-hidden="true"><span style={{ width: `${(replied / guests.length) * 100}%` }} /></span>
            )}
            {qrCheckin && totals.arrived > 0 && <p>{totals.arrived} checked in</p>}
            {totals.pending > 0 && sent > 0 && (
              <button type="button" className={s.stepLink} onClick={() => focus({ status: "pending" })}>
                Show {totals.pending} awaiting reply
              </button>
            )}
          </div>
        </li>
      </ol>
      {eventRsvp && (
        <section
          aria-label="Event attendance totals"
          className="grid gap-3 sm:grid-cols-3"
        >
          {eventTotals(guests, events).map(
            ({ event, attending, declined, pending }) => (
              <div className="card p-4" key={event.id}>
                <h3 className="font-semibold">{event.title}</h3>
                <p>{attending} people attending</p>
                <p className="text-xs text-muted">
                  {pending} invitations awaiting event choices · {declined} not
                  attending
                </p>
              </div>
            ),
          )}
        </section>
      )}
      {setupIssue && (
        <p className="notice notice-error" role="alert">
          {setupIssue}
        </p>
      )}
      <div className={s.head}>
        <h2 className="text-lg font-semibold">Guest list</h2>
        <div className={s.headActions}>
          <button
            type="button"
            className="btn btn-secondary"
            disabled={disabled}
            onClick={() => {
              setError("");
              setMessage("");
              setImporting(true);
            }}
          >
            <span className={s.longLabel}>Import from spreadsheet</span>
            <span className={s.shortLabel} aria-hidden="true">Import list</span>
          </button>
          {otherInvitations.length > 0 && (
            <button
              type="button"
              className="btn btn-secondary"
              disabled={disabled}
              onClick={() => {
                setError("");
                setMessage("");
                setCopying(true);
              }}
            >
              <span className={s.longLabel}>Copy from another invitation</span>
              <span className={s.shortLabel} aria-hidden="true">Copy guests</span>
            </button>
          )}
          {events.length > 1 && guests.length > 0 && (
            <button
              type="button"
              className="btn btn-secondary"
              disabled={disabled}
              onClick={() => {
                setError("");
                setMessage("");
                setAssigning(true);
              }}
            >
              <span className={s.longLabel}>Set events for guests</span>
              <span className={s.shortLabel} aria-hidden="true">Set events</span>
            </button>
          )}
          <button
            type="button"
            className="btn btn-primary"
            disabled={disabled}
            onClick={() => openEditor("new")}
          >
            + Add guest
          </button>
        </div>
      </div>
      {guests.length > 0 && (
        <div className={s.toolbar}>
          <label className={s.search}>
            <span className="sr-only">Search guests</span>
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" aria-hidden="true"><circle cx="11" cy="11" r="6.5" /><path d="m16 16 4 4" /></svg>
            <input
              className="input"
              type="search"
              placeholder="Search name, number or group"
              value={query}
              onChange={(e) => {
                setQuery(e.target.value);
                setPage(0);
              }}
            />
          </label>
          <div className={s.chips} role="group" aria-label="Filter by reply">
            {(
              [
                ["all", "All"],
                ["pending", "Awaiting"],
                ["attending", "Attending"],
                ["declined", "Can’t attend"],
              ] as const
            ).map(([value, label]) => (
              <button
                key={value}
                type="button"
                aria-pressed={status === value}
                onClick={() => {
                  setStatus(value);
                  setPage(0);
                }}
              >
                {label} <span>{counts[value]}</span>
              </button>
            ))}
          </div>
          <label className={s.select}>
            <span className="sr-only">Filter by invitation</span>
            <select
              className="input"
              value={delivery}
              onChange={(e) => {
                setDelivery(e.target.value);
                setPage(0);
              }}
            >
              <option value="all">Sent and not sent</option>
              <option value="unsent">Not sent yet</option>
              <option value="sent">Sent</option>
              <option value="unopened">Sent, not opened</option>
              <option value="opened">Opened</option>
            </select>
          </label>
          <label className={s.select}>
            <span className="sr-only">Sort</span>
            <select
              className="input"
              value={sort}
              onChange={(e) => {
                setSort(e.target.value);
                setPage(0);
              }}
            >
              <option value="name">Name A–Z</option>
              <option value="name-desc">Name Z–A</option>
              <option value="size">Largest parties first</option>
            </select>
          </label>
        </div>
      )}
      {message && (
        <p className="notice" role="status">
          {message}
        </p>
      )}
      {error && !editing && !removing && !importing && !assigning && !copying && (
        <p className="notice notice-error" role="alert">
          {error}
        </p>
      )}
      {visible.length ? (
        <>
          <div className="guest-table-wrap">
            <table className={`guest-table ${s.table}`}>
              <caption className="sr-only">
                Guest invitations, RSVP responses and attendance
              </caption>
              <thead>
                <tr>
                  {["Guest", "WhatsApp", "Invitation", "Reply", "People", ""].map((title, i) => (
                    <th scope="col" key={i}>
                      {title || <span className="sr-only">Actions</span>}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {visible.map((g) => (
                  <tr key={g.id}>
                    <th scope="row">
                      <span className="guest-name">{g.name}</span>
                      <span className="guest-subline">{details(g)}</span>
                    </th>
                    <td className="whitespace-nowrap">
                      {g.phone || <span className={s.missing}>Add a number</span>}
                    </td>
                    <td>
                      {sentPill(g)}
                      {privacy(g)}
                    </td>
                    <td>
                      <StatusBadge status={g.rsvp_status} />
                      {attendance(g)}
                    </td>
                    <td className={s.people}>
                      {people(g)}
                    </td>
                    <td>{actions(g)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="guest-mobile-list">
            {visible.map((g) => (
              <article className={s.card} key={g.id}>
                <div className={s.cardTop}>
                  <div className="min-w-0">
                    <h3 className="break-words">{g.name}</h3>
                    <p className="guest-subline">{details(g)}</p>
                  </div>
                  <StatusBadge status={g.rsvp_status} />
                </div>
                <dl className={s.facts}>
                  <div><dt>WhatsApp</dt><dd>{g.phone || <span className={s.missing}>Add a number</span>}</dd></div>
                  <div><dt>People</dt><dd>{people(g)}</dd></div>
                  <div><dt>Invitation</dt><dd>{sentPill(g)}{privacy(g)}</dd></div>
                </dl>
                {attendance(g)}
                {actions(g)}
              </article>
            ))}
          </div>
        </>
      ) : guests.length ? (
        <div className="card empty-state">
          <h2>No guests match</h2>
          <p>Try another search, or show everyone again.</p>
          <button type="button" className="btn btn-secondary mt-6" onClick={() => focus({})}>
            Show all guests
          </button>
        </div>
      ) : (
        <div className={`card ${s.empty}`}>
          <h2>Start your guest list</h2>
          <p>Add guests one by one, or bring in a whole list from Excel, Numbers or Google Sheets.</p>
          <div className={s.emptyActions}>
            <button type="button" className="btn btn-primary" disabled={disabled} onClick={() => openEditor("new")}>
              Add a guest
            </button>
            <button type="button" className="btn btn-secondary" disabled={disabled} onClick={() => setImporting(true)}>
              Import from spreadsheet
            </button>
            {otherInvitations.length > 0 && (
              <button type="button" className="btn btn-secondary" disabled={disabled} onClick={() => setCopying(true)}>
                Copy from another invitation
              </button>
            )}
          </div>
        </div>
      )}
      {filtered.length > 25 && (
      <div className="guest-pagination">
        <label className="flex items-center gap-2 text-sm">
          Rows per page
          <select
            className="input !w-auto"
            value={pageSize}
            onChange={(e) => {
              setPageSize(Number(e.target.value));
              setPage(0);
            }}
          >
            {[25, 50, 100].map((n) => (
              <option key={n}>{n}</option>
            ))}
          </select>
        </label>
        <span className="text-sm text-muted">
          {filtered.length ? currentPage * pageSize + 1 : 0}–
          {Math.min((currentPage + 1) * pageSize, filtered.length)} of{" "}
          {filtered.length}
        </span>
        <div className="flex gap-2">
          <button
            className="btn btn-secondary"
            disabled={!currentPage}
            onClick={() => setPage(currentPage - 1)}
          >
            Previous
          </button>
          <button
            className="btn btn-secondary"
            disabled={(currentPage + 1) * pageSize >= filtered.length}
            onClick={() => setPage(currentPage + 1)}
          >
            Next
          </button>
        </div>
      </div>
      )}
      {(editing || sharing) && (() => {
        // One panel for a guest: Send invitation and Details are its tabs.
        const g = sharing ?? edit;
        const tab: GuestPanelTab = sharing ? "send" : "details";
        return (
          <GuestPanel
            key={g?.id ?? "new"}
            title={g ? g.name : "Add a guest"}
            meta={
              g
                ? [details(g), `${g.invited_count} ${g.invited_count === 1 ? "place" : "places"}`, g.phone || "No WhatsApp number yet"].join(" · ")
                : "One row per guest or family. You can send their invitation straight after saving."
            }
            status={
              g ? (
                <>
                  {sentPill(g)}
                  <span className={`guest-status-badge guest-status-${g.rsvp_status}`}>
                    {g.rsvp_status === "attending" ? "Attending" : g.rsvp_status === "declined" ? "Can’t attend" : "Awaiting reply"}
                  </span>
                </>
              ) : undefined
            }
            tab={g ? tab : undefined}
            onTab={(next) => {
              if (!g || next === tab || pending) return;
              setError("");
              if (next === "send") {
                setEditing(null);
                setSharing(g);
              } else {
                setSharing(null);
                setEditing(g);
              }
            }}
            onClose={() => {
              if (pending) return;
              setEditing(null);
              setSharing(null);
            }}
          >
            {sharing ? (
              <WhatsAppShare
                key={sharing.id}
                guest={sharing}
                slug={slug}
                published={published}
                ready={liveReady}
                previewOnly={previewOnly}
                embedded
                coupleName={coupleName}
                qrCheckin={qrCheckin}
                onClose={() => setSharing(null)}
                onEdit={() => {
                  setSharing(null);
                  openEditor(sharing);
                }}
                onUpdated={(updated) => {
                  setSharing(updated);
                  router.refresh();
                }}
              />
            ) : (
              <>
                <GuestForm
                  key={edit?.id ?? "new"}
                  guest={edit}
                  events={events}
                  eventRsvp={eventRsvp}
                  pending={pending}
                  error={error}
                  onSave={save}
                  onCancel={() => setEditing(null)}
                />
                {edit && (
                  <div className="border-t border-border mt-8 pt-5">
                    <button
                      className="text-sm text-red-700 underline"
                      disabled={pending}
                      onClick={() => {
                        setEditing(null);
                        setRemoving(edit);
                        setError("");
                      }}
                    >
                      Remove this guest
                    </button>
                  </div>
                )}
              </>
            )}
          </GuestPanel>
        );
      })()}
      {removing && (
        <Dialog
          title="Remove guest?"
          onClose={() => {
            if (!pending) setRemoving(null);
          }}
        >
          <p className="mb-5">
            Remove {removing.name} and their RSVP? Their personal link will stop
            working. This cannot be undone.
          </p>
          {error && (
            <p role="alert" className="notice notice-error mb-4">
              {error}
            </p>
          )}
          <div className="flex gap-3">
            <button
              className="btn btn-secondary"
              disabled={pending}
              onClick={() => setRemoving(null)}
            >
              Cancel
            </button>
            <button
              className="btn btn-primary"
              disabled={pending}
              onClick={() =>
                run(() => deleteGuest(removing.id), "Guest removed.")
              }
            >
              {pending ? "Removing…" : "Remove guest"}
            </button>
          </div>
        </Dialog>
      )}
      {assigning && (
        <GuestEventsDialog
          guests={guests}
          events={events}
          pending={pending}
          error={error}
          onClose={() => setAssigning(false)}
          onApply={(ids, eventIds) =>
            run(
              () => setGuestEvents(ids, eventIds),
              `Updated events for ${ids.length} ${ids.length === 1 ? "party" : "parties"}.`,
            )
          }
        />
      )}
      {sendingAll && (
        <SendQueue
          guests={guests.filter((g) => !g.invitation_sent_at)}
          slug={slug}
          coupleName={coupleName}
          published={published}
          onUpdated={() => router.refresh()}
          onClose={() => setSendingAll(false)}
          previewOnly={previewOnly}
          ready={liveReady}
        />
      )}
      {copying && (
        <CopyGuestsDialog
          sources={otherInvitations}
          pending={pending}
          error={error}
          onClose={() => setCopying(false)}
          onCopy={(id) =>
            run(
              () => copyGuestsFrom(id),
              (result) => ("message" in result && result.message) || "Guests copied.",
            )
          }
        />
      )}
      {importing && (
        <GuestImport
          guests={guests}
          pending={pending}
          error={error}
          onClose={() => setImporting(false)}
          onImport={(rows) =>
            run(
              () => importGuests(rows),
              `Added ${rows.length} ${rows.length === 1 ? "invitation" : "invitations"}. Send them when you are ready.`,
            )
          }
        />
      )}
    </div>
  );
}
