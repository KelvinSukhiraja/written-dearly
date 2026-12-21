"use client";
import type { LiveReadiness } from "./go-live";
import { GuestPanel, type GuestPanelTab } from "./guest-panel";
import { useMemo, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import {
  addGuest,
  deleteGuest,
  deleteGuests,
  importGuests,
  type ActionResult,
} from "@/app/dashboard/actions";
import { saveGuest, setGuestEvents } from "@/app/dashboard/guest-actions";
import { Dialog } from "@/components/ui/dialog";
import { MoreMenu, type MoreMenuItem } from "./more-menu";
import { GuestForm } from "./guest-form";
import { GuestImport } from "./guest-import";
import { GuestEventsDialog } from "./guest-events-dialog";
import { CopyGuestsDialog, type CopySource } from "./copy-guests-dialog";
import { SendQueue } from "./send-queue";
import { MessageDialog, type MessageTemplates } from "./message-dialog";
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

type GuestState = "send" | "waiting" | "coming" | "declined";
type Filter = "all" | GuestState;
const FILTERS: [Filter, string][] = [
  ["all", "All"],
  ["send", "To send"],
  ["waiting", "Waiting for reply"],
  ["coming", "Coming"],
  ["declined", "Can’t come"],
];
/** One status per guest, in the words a couple would use. */
const stateOf = (g: Guest): GuestState =>
  g.rsvp_status === "declined"
    ? "declined"
    : g.rsvp_status === "attending"
      ? "coming"
      : g.invitation_sent_at
        ? "waiting"
        : "send";
const shortDate = (iso: string) =>
  new Date(iso).toLocaleDateString("en-GB", { day: "numeric", month: "short" });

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
  messages = { invitation: "", reminder: "" },
}: {
  /** The couple's own WhatsApp words; empty uses the standard message. */
  messages?: MessageTemplates;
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
  const [filter, setFilter] = useState<Filter>("all");
  const [sort, setSort] = useState("name");
  const [page, setPage] = useState(0);
  const [pageSize, setPageSize] = useState(25);
  const [editing, setEditing] = useState<Guest | "new" | null>(null);
  const [sharing, setSharing] = useState<Guest | null>(null);
  const [removing, setRemoving] = useState<Guest | null>(null);
  const [importing, setImporting] = useState(false);
  const [assigning, setAssigning] = useState(false);
  const [copying, setCopying] = useState(false);
  /** Choosing several guests, to remove them together. */
  const [selecting, setSelecting] = useState(false);
  const [picked, setPicked] = useState<Set<string>>(() => new Set());
  const [bulkRemoving, setBulkRemoving] = useState(false);
  const [templates, setTemplates] = useState(messages);
  const [writing, setWriting] = useState<"invitation" | "reminder" | null>(null);
  /** Send all unsent invitations, or remind everyone who hasn't replied. */
  const [queue, setQueue] = useState<"send" | "remind" | null>(null);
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
            (filter === "all" || stateOf(g) === filter) &&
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
    [guests, query, filter, sort],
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
      setBulkRemoving(false);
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
        if (bulkRemoving) {
          setBulkRemoving(false);
          stopSelecting();
        }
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
  function stopSelecting() {
    setSelecting(false);
    setPicked(new Set());
  }
  function toggle(id: string) {
    setPicked((current) => {
      const next = new Set(current);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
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
  const statePill = (g: Guest) => {
    const state = stateOf(g);
    const label =
      state === "coming"
        ? `Coming · ${g.rsvp_attending_count ?? g.invited_count}`
        : state === "declined"
          ? "Can’t come"
          : state === "send"
            ? "To send"
            : g.opened_at
              ? "Opened"
              : "Sent";
    return (
      <span className={s.state} data-state={state} data-opened={(state === "waiting" && !!g.opened_at) || undefined}>
        {label}
      </span>
    );
  };
  /** The small line under the status: when it was opened, or that no reply has come. */
  const stateNote = (g: Guest) => {
    const state = stateOf(g);
    const bits = [
      state === "waiting" && (g.opened_at ? `Opened ${shortDate(g.opened_at)} · no reply yet` : "Not opened yet"),
      qrCheckin && arrivedCount(g) > 0 && `${arrivedCount(g)} arrived`,
      g.private_link && `Private link · ${Math.min(g.device_keys?.length ?? 0, g.invited_count)} of ${g.invited_count} phones`,
    ].filter(Boolean);
    return bits.length ? <span className={s.note}>{bits.join(" · ")}</span> : null;
  };
  const places = (g: Guest) => `${g.invited_count} ${g.invited_count === 1 ? "place" : "places"}`;
  const sendButton = (g: Guest) => {
    const first = !g.invitation_sent_at;
    const label = first ? "Send" : stateOf(g) === "waiting" ? "Remind" : "Send again";
    return (
      <button
        type="button"
        className={`btn ${first ? "btn-primary" : "btn-secondary"} ${s.send}`}
        data-first={first || undefined}
        disabled={!!setupIssue}
        onClick={() => {
          setError("");
          setSharing(g);
        }}
        aria-label={`${first ? "Send the invitation to" : label === "Remind" ? "Send a reminder to" : "Send again to"} ${g.name} on WhatsApp`}
      >
        <ChatIcon />
        <span className={s.sendLabel}>{label}</span>
      </button>
    );
  };
  const counts: Record<Filter, number> = { all: guests.length, send: 0, waiting: 0, coming: 0, declined: 0 };
  for (const g of guests) counts[stateOf(g)] += 1;
  // Matches the "To send" filter: guests who replied without a send are not counted.
  const toSend = guests.filter((g) => stateOf(g) === "send");
  const waiting = guests.filter((g) => stateOf(g) === "waiting");
  function focus(next: Filter = "all") {
    setFilter(next);
    setQuery("");
    setPage(0);
  }
  const disabled = pending || !!setupIssue;
  const moreItems: MoreMenuItem[] = [
    {
      label: "Edit WhatsApp message",
      hint: "Your own words for every guest",
      icon: "message",
      onSelect: () => {
        setError("");
        setMessage("");
        setWriting("invitation");
      },
    },
    {
      label: "Import from spreadsheet",
      hint: "Excel, Numbers or Google Sheets",
      icon: "import",
      onSelect: () => {
        setError("");
        setMessage("");
        setImporting(true);
      },
    },
    ...(otherInvitations.length
      ? [{
          label: "Copy from another invitation",
          hint: "Bring a guest list across",
          icon: "copy" as const,
          onSelect: () => {
            setError("");
            setMessage("");
            setCopying(true);
          },
        }]
      : []),
    ...(events.length > 1 && guests.length
      ? [{
          label: "Invite guests to events",
          hint: "Choose events for several guests",
          icon: "events" as const,
          onSelect: () => {
            setError("");
            setMessage("");
            setAssigning(true);
          },
        }]
      : []),
    ...(guests.length > 1
      ? [{
          label: "Remove guests…",
          icon: "remove" as const,
          danger: true,
          onSelect: () => {
            setError("");
            setMessage("");
            setSelecting(true);
          },
        }]
      : []),
  ];
  return (
    <div className={s.page}>
      {setupIssue && (
        <p className="notice notice-error" role="alert">
          {setupIssue}
        </p>
      )}
      {guests.length > 0 && (
        <section className={s.next} data-done={(!toSend.length && !waiting.length) || undefined} aria-labelledby="guests-next">
          <div className={s.nextText}>
            {toSend.length ? (
              <>
                <h2 id="guests-next">
                  {toSend.length === 1
                    ? "1 guest hasn’t got their invitation yet"
                    : `${toSend.length} guests haven’t got their invitation yet`}
                </h2>
                <p>
                  {published ? (
                    "Send them one after another on WhatsApp. You press send in WhatsApp each time."
                  ) : (
                    <>
                      Only you can see your invitation until your first send.{" "}
                      <a href={previewOnly ? "/dev/coastal-options" : "/dashboard/preview"} target="_blank" rel="noreferrer">
                        Preview it first
                      </a>
                    </>
                  )}
                </p>
                <div className={s.nextActions}>
                  <button
                    type="button"
                    className="btn btn-primary"
                    disabled={disabled}
                    onClick={() => {
                      setError("");
                      setMessage("");
                      setQueue("send");
                    }}
                  >
                    <ChatIcon />
                    Send all ({toSend.length})
                  </button>
                  <button type="button" className={s.textButton} onClick={() => focus("send")}>
                    Show them
                  </button>
                </div>
              </>
            ) : waiting.length ? (
              <>
                <h2 id="guests-next">
                  {waiting.length === 1 ? "1 guest hasn’t replied yet" : `${waiting.length} guests haven’t replied yet`}
                </h2>
                <p>Everyone has their invitation. A friendly reminder on WhatsApp usually does it.</p>
                <div className={s.nextActions}>
                  <button
                    type="button"
                    className="btn btn-secondary"
                    disabled={disabled}
                    onClick={() => {
                      setError("");
                      setMessage("");
                      setQueue("remind");
                    }}
                  >
                    <ChatIcon />
                    Send reminders ({waiting.length})
                  </button>
                  <button type="button" className={s.textButton} onClick={() => focus("waiting")}>
                    Show them
                  </button>
                </div>
              </>
            ) : (
              <>
                <h2 id="guests-next">Everyone has replied</h2>
                <p>All {guests.length} invitations are sent and answered. New replies and changes still show up here.</p>
              </>
            )}
          </div>
          <dl className={s.stats}>
            <div>
              <dt>Invited</dt>
              <dd>{totals.reserved}</dd>
              <small>{guests.length} {guests.length === 1 ? "invitation" : "invitations"}</small>
            </div>
            <div>
              <dt>Coming</dt>
              <dd>{totals.confirmed}</dd>
              <small>{guests.length - totals.pending} of {guests.length} replied</small>
            </div>
            {qrCheckin && totals.arrived > 0 && (
              <div>
                <dt>Arrived</dt>
                <dd>{totals.arrived}</dd>
                <small>checked in</small>
              </div>
            )}
          </dl>
        </section>
      )}
      {eventRsvp && guests.length > 0 && (
        <section aria-label="Event attendance totals" className={s.events}>
          {eventTotals(guests, events).map(({ event, attending, declined, pending }) => (
            <div key={event.id}>
              <h3>{event.title}</h3>
              <p><b>{attending}</b> coming</p>
              <small>{pending} waiting · {declined} not coming</small>
            </div>
          ))}
        </section>
      )}
      <div className={s.head}>
        <h2>
          Guest list {guests.length > 0 && <span className={s.count}>{guests.length}</span>}
        </h2>
        <div className={s.headActions}>
          <MoreMenu items={moreItems} disabled={disabled} />
          <button type="button" className="btn btn-primary" disabled={disabled} onClick={() => openEditor("new")}>
            <svg width="16" height="16" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><path d="M10 4v12M4 10h12" /></svg>
            Add guest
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
              placeholder="Search by name, group or number"
              value={query}
              onChange={(e) => {
                setQuery(e.target.value);
                setPage(0);
              }}
            />
          </label>
          <label className={s.sort}>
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
              <option value="size">Biggest parties first</option>
            </select>
          </label>
          <div className={s.chips} role="group" aria-label="Show guests">
            {FILTERS.map(([value, label]) => (
              <button
                key={value}
                type="button"
                aria-pressed={filter === value}
                data-state={value}
                onClick={() => {
                  setFilter(value);
                  setPage(0);
                }}
              >
                {label} <span>{counts[value]}</span>
              </button>
            ))}
          </div>
        </div>
      )}
      {message && (
        <p className="notice" role="status">
          {message}
        </p>
      )}
      {error && !editing && !removing && !bulkRemoving && !importing && !assigning && !copying && (
        <p className="notice notice-error" role="alert">
          {error}
        </p>
      )}
      {visible.length ? (
        <div className={s.listWrap}>
          <div className={s.listHead} aria-hidden="true">
            <span>Guest</span>
            <span>Status</span>
            <span>People</span>
            <span />
          </div>
          <ul className={s.list} aria-label="Guests">
            {visible.map((g) => (
              <li
                key={g.id}
                className={s.row}
                data-state={stateOf(g)}
                data-selecting={selecting || undefined}
                data-picked={(selecting && picked.has(g.id)) || undefined}
              >
                <button
                  type="button"
                  className={s.who}
                  disabled={!!setupIssue}
                  onClick={() => (selecting ? toggle(g.id) : openEditor(g))}
                  {...(selecting
                    ? { role: "checkbox", "aria-checked": picked.has(g.id), "aria-label": `Remove ${g.name}` }
                    : { "aria-label": `${g.name}: open details` })}
                >
                  {selecting && <span className={s.tick} aria-hidden="true" />}
                  <span className={s.name}>{g.name}</span>
                  <span className={s.sub}>
                    {[details(g), places(g)].join(" · ")}
                    {!g.phone && <span className={s.missing}> · No WhatsApp number</span>}
                  </span>
                </button>
                <div className={s.status}>
                  {statePill(g)}
                  {stateNote(g)}
                  {attendance(g)}
                </div>
                <div className={s.people}>
                  <span><b>{g.invited_count}</b> invited</span>
                  {g.rsvp_status === "attending" && (
                    <span>{g.rsvp_attending_count ?? g.invited_count} coming</span>
                  )}
                </div>
                <div className={s.rowActions} hidden={selecting}>
                  {sendButton(g)}
                  <svg className={s.chevron} viewBox="0 0 20 20" aria-hidden="true">
                    <path d="m8 5 5 5-5 5" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                </div>
              </li>
            ))}
          </ul>
        </div>
      ) : guests.length ? (
        <div className={`card ${s.empty}`}>
          <h2>No guests here</h2>
          <p>
            {filter === "send"
              ? "Everyone has their invitation."
              : filter === "waiting"
                ? "No one is waiting to reply."
                : "Try another search, or show everyone again."}
          </p>
          <button type="button" className="btn btn-secondary" onClick={() => focus()}>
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
      {selecting && (
        <div className={s.selectBar} role="region" aria-label="Remove guests">
          <p aria-live="polite">
            {picked.size ? (
              <>
                <b>{picked.size}</b> {picked.size === 1 ? "guest" : "guests"} to remove
              </>
            ) : (
              "Tick the guests you want to remove"
            )}
          </p>
          {filtered.length > 0 && (
            <button
              type="button"
              className={s.textButton}
              onClick={() =>
                setPicked(
                  filtered.every((g) => picked.has(g.id))
                    ? new Set()
                    : new Set(filtered.map((g) => g.id)),
                )
              }
            >
              {filtered.every((g) => picked.has(g.id))
                ? "Untick all"
                : `Tick all ${filtered.length}${filter !== "all" || query.trim() ? " shown" : ""}`}
            </button>
          )}
          <div className={s.selectActions}>
            <button type="button" className="btn btn-secondary" onClick={stopSelecting}>
              Cancel
            </button>
            <button
              type="button"
              className={`btn btn-primary ${s.danger}`}
              disabled={!picked.size || pending}
              onClick={() => {
                setError("");
                setBulkRemoving(true);
              }}
            >
              {picked.size === 1 ? "Remove 1 guest" : picked.size ? `Remove ${picked.size} guests` : "Remove"}
            </button>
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
                ? [details(g), places(g), g.phone || "No WhatsApp number yet"].join(" · ")
                : "One row per guest or family. You can send their invitation straight after saving."
            }
            status={
              g ? (
                <>
                  {statePill(g)}
                  {stateNote(g)}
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
                template={templates.invitation}
                reminderTemplate={templates.reminder}
                onEditMessage={setWriting}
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
      {bulkRemoving && (() => {
        const chosen = guests.filter((g) => picked.has(g.id));
        const sent = chosen.filter((g) => g.invitation_sent_at).length;
        return (
          <Dialog
            title={chosen.length === 1 ? "Remove 1 guest?" : `Remove ${chosen.length} guests?`}
            className={s.confirm}
            onClose={() => {
              if (!pending) setBulkRemoving(false);
            }}
          >
            <p className="mb-3">
              {chosen.slice(0, 5).map((g) => g.name).join(", ")}
              {chosen.length > 5 ? ` and ${chosen.length - 5} more` : ""}.
            </p>
            <p className="mb-5">
              Their replies will be deleted
              {sent ? `, and the ${sent === 1 ? "personal link you already sent" : `${sent} personal links you already sent`} will stop working` : ""}
              . This can’t be undone.
            </p>
            {error && (
              <p role="alert" className="notice notice-error mb-4">
                {error}
              </p>
            )}
            <div className="flex flex-wrap gap-3">
              <button
                className="btn btn-secondary"
                disabled={pending}
                onClick={() => setBulkRemoving(false)}
              >
                {chosen.length === 1 ? "Keep guest" : "Keep them"}
              </button>
              <button
                className={`btn btn-primary ${s.danger}`}
                disabled={pending}
                onClick={() =>
                  run(
                    () => deleteGuests(chosen.map((g) => g.id)),
                    (r) => {
                      const n = "removed" in r ? (r.removed as number) : chosen.length;
                      return `${n} ${n === 1 ? "guest" : "guests"} removed.`;
                    },
                  )
                }
              >
                {pending ? "Removing…" : chosen.length === 1 ? "Remove guest" : `Remove ${chosen.length} guests`}
              </button>
            </div>
          </Dialog>
        );
      })()}
      {removing && (
        <Dialog
          title="Remove guest?"
          className={s.confirm}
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
              className={`btn btn-primary ${s.danger}`}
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
      {queue && (
        <SendQueue
          key={queue}
          reminder={queue === "remind"}
          guests={queue === "remind" ? waiting : toSend}
          slug={slug}
          coupleName={coupleName}
          published={published}
          onUpdated={() => router.refresh()}
          onClose={() => setQueue(null)}
          previewOnly={previewOnly}
          ready={liveReady}
          template={queue === "remind" ? templates.reminder : templates.invitation}
          onEditMessage={() => setWriting(queue === "remind" ? "reminder" : "invitation")}
        />
      )}
      {writing && (
        <MessageDialog
          templates={templates}
          coupleName={coupleName}
          sample={guests[0] ?? null}
          initial={writing}
          previewOnly={previewOnly}
          onClose={() => setWriting(null)}
          onSaved={(saved) => {
            setTemplates(saved);
            setWriting(null);
            setMessage(
              previewOnly
                ? "Preview only — the message was not saved."
                : "Message saved. Every guest gets these words from now on.",
            );
            if (!previewOnly) router.refresh();
          }}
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
