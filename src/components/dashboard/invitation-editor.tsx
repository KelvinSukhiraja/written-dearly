"use client";
import Link from "next/link";
import { useActionState, useEffect, useRef, useState } from "react";
import { updateInvitation, type ActionResult } from "@/app/dashboard/actions";
import { ArrowIcon } from "@/components/arrow-icon";
import { formatInviteDate } from "@/lib/invitations/display";
import { youtubeVideoId } from "@/lib/invitations/youtube";
import {
  parseInvitationTheme,
  type InvitationTheme,
} from "@/lib/invitations/theme";
import type { Invitation } from "@/lib/supabase/types";
import { MediaUpload } from "./media-upload";
import { CardList, Field, Group, Icon, Toggle, Unavailable } from "./editor/controls";
import { designNames, designShows, type DesignFeature } from "@/lib/invitations/design-features";
import { CoverPositioner } from "./editor/cover-positioner";
import { PhotoPositioner } from "./editor/photo-positioner";
import { coastalColorSets } from "@/lib/invitations/coastal-options";
import { GalleryEditor } from "./editor/gallery-editor";
import {
  DressSection,
  GiftSection,
  MusicSection,
  PublishSection,
} from "./editor/sections";
import "./editor/editor.css";

// Numbers are kept from the earlier editor because links open sections by them.
const COVER = 0,
  EVENTS = 1,
  STORY = 2,
  GALLERY = 3,
  INFORMATION = 4,
  MUSIC = 5,
  PUBLISH = 6,
  DRESS = 7,
  // 8 was the vendor footer; every invitation now ends with the same credits.
  COUPLE = 9,
  GIFTS = 10;

type ListKey = "events" | "milestones" | "details" | "gallery";

const HIDDEN = [
  "bride_name",
  "groom_name",
  "wedding_date",
  "venue_name",
  "venue_address",
  "story",
  "cover_photo_url",
] as const;

export function InvitationEditor({
  invitation,
  design = "classic",
  userId,
  initialTab = COVER,
  eventSetupReady = false,
  previewOnly = false,
}: {
  invitation: Invitation;
  /** The chosen design, so the cover preview is drawn like it. */
  design?: "classic" | "coastal";
  userId: string;
  initialTab?: number;
  eventSetupReady?: boolean;
  previewOnly?: boolean;
}) {
  const [draft, setDraft] = useState(invitation),
    [theme, setTheme] = useState(() => parseInvitationTheme(invitation.theme)),
    [tab, setTab] = useState(initialTab),
    [open, setOpen] = useState<number | null>(null),
    [busy, setBusy] = useState(0),
    [dirty, setDirty] = useState(false),
    [undo, setUndo] = useState<{ text: string; restore: () => void } | null>(
      null,
    );
  const panel = useRef<HTMLElement>(null);
  const [state, action, pending] = useActionState<
    ActionResult | null,
    FormData
  >(async (p, f) => {
    try {
      const result = previewOnly
        ? { ok: true as const }
        : await updateInvitation(p, f);
      if (result.ok) {
        setDirty(false);
        setUndo(null);
      }
      return result;
    } catch {
      return {
        ok: false,
        error:
          "Your save could not be confirmed. Your edits are still here; check your connection and try again.",
      };
    }
  }, null);
  useEffect(() => {
    const warn = (e: BeforeUnloadEvent) => {
      if (dirty || busy > 0) e.preventDefault();
    };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty, busy]);

  function update(key: keyof Invitation, value: string | boolean) {
    setDraft((v) => ({ ...v, [key]: value }));
    setDirty(true);
  }
  function settings(change: Partial<InvitationTheme>) {
    setTheme((v) => ({ ...v, ...change }));
    setDirty(true);
    setUndo(null);
  }
  function setting<K extends keyof InvitationTheme>(
    key: K,
    value: InvitationTheme[K],
  ) {
    settings({ [key]: value } as Partial<InvitationTheme>);
  }
  function removeFrom(key: ListKey, index: number, text: string) {
    const before = theme[key];
    setTheme((v) => ({ ...v, [key]: before.filter((_, i) => i !== index) }));
    setDirty(true);
    setOpen(null);
    setUndo({
      text,
      restore: () => {
        setTheme((v) => ({ ...v, [key]: before }));
        setUndo(null);
      },
    });
  }
  const onBusy = (v: boolean) => setBusy((n) => n + (v ? 1 : -1));
  const media = (
    label: string,
    value: string,
    change: (url: string) => void,
    preview: "original" | "portrait" | "story" | "none" = "original",
    audio = false,
  ) => (
    <fieldset disabled={previewOnly} className="min-w-0">
      <MediaUpload
        label={label}
        value={value}
        onChange={change}
        userId={userId}
        invitationId={invitation.id}
        audio={audio}
        preview={preview}
        onBusy={onBusy}
      />
    </fieldset>
  );

  const bride = draft.bride_name?.trim() ?? "",
    groom = draft.groom_name?.trim() ?? "";
  const giftReady = !!(
    theme.gift.bank &&
    theme.gift.account_holder &&
    theme.gift.account_number
  );
  const designName = designNames[design];
  /** The design's name when it does not show this feature, for the "not available" notes. */
  const missing = (feature: DesignFeature) =>
    designShows(design, feature) ? undefined : designName;
  const sections = [
    { id: COVER, label: "Cover", group: "Start here", done: !!(bride && groom && draft.wedding_date) },
    { id: COUPLE, label: "Couple", group: "Start here", done: !!(theme.bride_description || theme.groom_description || theme.bride_photo || theme.groom_photo) },
    { id: EVENTS, label: "Events", group: "Start here", done: theme.events.some((e) => e.title) || !!draft.venue_name },
    { id: STORY, label: "Story", group: "Make it yours", done: !!draft.story?.trim() },
    { id: GALLERY, label: "Gallery", group: "Make it yours", done: theme.gallery.length > 0 },
    { id: MUSIC, label: "Music", group: "Make it yours", done: (theme.music_source === "upload" && !!theme.music_url) || (theme.music_source === "youtube" && !!youtubeVideoId(theme.youtube_url)) },
    { id: DRESS, label: "Dress code", group: "For your guests", done: theme.dress_code.enabled && !!theme.dress_code.title },
    { id: GIFTS, label: "Gifts", group: "For your guests", done: theme.gift.enabled && giftReady, unavailable: missing("gifts") },
    { id: INFORMATION, label: "Guest information", group: "For your guests", done: theme.details.length > 0 },
    { id: PUBLISH, label: "Replies & arrival", group: "Finish", done: theme.checkin !== "" },
  ];
  /** What still stops the first send, each with where to fix it. */
  const todo = [
    !bride && { label: "the bride’s name", section: COVER, target: "edit-bride-name" },
    !groom && { label: "the groom’s name", section: COVER, target: "edit-groom-name" },
    !draft.wedding_date && { label: "the wedding date", section: COVER, target: "edit-wedding-date" },
    theme.checkin === "" && { label: "how guests arrive", section: PUBLISH, target: "guest-arrival" },
  ].filter((item): item is { label: string; section: number; target: string } => !!item);
  const needs = new Set(todo.map((item) => item.section));
  const groups = [...new Set(sections.map((s) => s.group))];
  const at = Math.max(0, sections.findIndex((s) => s.id === tab));
  const section = sections[at];

  /** Open the section, then put the cursor on the missing field. */
  function fix(section: number, target: string) {
    go(section);
    requestAnimationFrame(() =>
      requestAnimationFrame(() => {
        const el = document.getElementById(target);
        el?.scrollIntoView({ block: "center", behavior: "smooth" });
        const focusable = el?.matches("input, select, textarea") ? el : el?.querySelector<HTMLElement>("input, button");
        focusable?.focus({ preventScroll: true });
      }),
    );
  }

  function go(id: number) {
    setTab(id);
    setOpen(null);
    requestAnimationFrame(() => {
      panel.current?.focus({ preventScroll: true });
      const top = panel.current?.getBoundingClientRect().top ?? 0;
      if (top < 0) panel.current?.scrollIntoView({ block: "start" });
    });
  }

  const status = pending
    ? "Saving…"
    : busy
      ? "Uploading…"
      : dirty
        ? "Unsaved changes"
        : state?.ok
          ? previewOnly
            ? "Preview only — no changes were saved."
            : "All changes saved"
          : "Up to date";

  return (
    <form action={action} className="editor" onReset={(e) => e.preventDefault()}>
      {HIDDEN.map((key) => (
        <input key={key} type="hidden" name={key} value={String(draft[key] ?? "")} />
      ))}
      <input type="hidden" name="theme" value={JSON.stringify(theme)} />

      <nav className="editor-nav" aria-label="Invitation sections">
        {groups.map((group) => (
          <div key={group}>
            <p>{group}</p>
            {sections
              .filter((s) => s.group === group)
              .map((s) => (
                <button
                  type="button"
                  key={s.id}
                  aria-current={s.id === tab ? "true" : undefined}
                  disabled={busy > 0}
                  onClick={() => go(s.id)}
                >
                  {s.label}
                  {"unavailable" in s && s.unavailable && (
                    <span className="editor-unavailable">Not in {s.unavailable}</span>
                  )}
                  {needs.has(s.id) && (
                    <span className="editor-needs" title="Needed before you can send">
                      !<span className="sr-only">needed before sending</span>
                    </span>
                  )}
                  {s.done && !needs.has(s.id) && (
                    <span className="editor-done">
                      <Icon name="check" />
                      <span className="sr-only">filled in</span>
                    </span>
                  )}
                </button>
              ))}
          </div>
        ))}
      </nav>
      <label className="editor-jump">
        <span>
          Section {at + 1} of {sections.length}
        </span>
        <select className="input" value={tab} disabled={busy > 0} onChange={(e) => go(Number(e.target.value))}>
          {groups.map((group) => (
            <optgroup key={group} label={group}>
              {sections
                .filter((s) => s.group === group)
                .map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.label}
                    {"unavailable" in s && s.unavailable ? ` (not in ${s.unavailable})` : ""}
                    {needs.has(s.id) ? " — needed to send" : s.done ? " ✓" : ""}
                  </option>
                ))}
            </optgroup>
          ))}
        </select>
      </label>

      {todo.length > 0 && (
        <div className="editor-todo" role="region" aria-labelledby="editor-todo-title">
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d="M12 3.5 2.8 19.5h18.4L12 3.5Z" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" />
            <path d="M12 10v4.2" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" />
            <circle cx="12" cy="16.9" r="1.1" fill="currentColor" />
          </svg>
          <div>
            <p id="editor-todo-title">
              <strong>
                {todo.length === 1 ? "1 thing" : `${todo.length} things`} to add before you can send invitations
              </strong>
            </p>
            <ul>
              {todo.map((item) => (
                <li key={item.target}>
                  <button type="button" className="edit-link" disabled={busy > 0} onClick={() => fix(item.section, item.target)}>
                    Add {item.label}
                  </button>
                </li>
              ))}
            </ul>
          </div>
        </div>
      )}
      <fieldset disabled={pending} className="editor-main">
        <section ref={panel} tabIndex={-1} className="card editor-panel" aria-label={section.label}>
          {tab === COVER && (
            <>
              <header>
                <h2>Cover</h2>
                <p>The first thing guests see when they open your invitation.</p>
              </header>
              <div className="cover-layout">
                <div className="cover-side">
                  <CoverPositioner
                    key={draft.cover_photo_url}
                    src={draft.cover_photo_url ?? ""}
                    design={design}
                    colors={coastalColorSets.find((s) => s.id === theme.coastal_colors)}
                    bride={bride}
                    groom={groom}
                    eyebrow={theme.opening_message}
                    date={formatInviteDate(draft.wedding_date) ?? ""}
                    value={{
                      cover_x: theme.cover_x,
                      cover_position: theme.cover_position,
                      cover_zoom: theme.cover_zoom,
                    }}
                    onChange={settings}
                  />
                  {media(
                    "Cover photo",
                    draft.cover_photo_url ?? "",
                    (v) => {
                      update("cover_photo_url", v);
                      settings({ cover_x: 50, cover_position: 50, cover_zoom: 1 });
                    },
                    "none",
                  )}
                  {missing("opening_photo") ? (
                    <Unavailable design={missing("opening_photo")!}>
                      The opening card photo is part of the Coastal design.
                    </Unavailable>
                  ) : (
                    <div className="edit-opening-photo">
                      {theme.opening_photo_url && (
                        <PhotoPositioner
                          key={theme.opening_photo_url}
                          src={theme.opening_photo_url}
                          value={{
                            opening_x: theme.opening_x,
                            opening_y: theme.opening_y,
                            opening_zoom: theme.opening_zoom,
                          }}
                          onChange={settings}
                        />
                      )}
                      {media(
                        "Opening card photo",
                        theme.opening_photo_url ?? "",
                        (v) =>
                          settings({
                            opening_photo_url: v || null,
                            opening_x: 50,
                            opening_y: 50,
                            opening_zoom: 1,
                          }),
                        theme.opening_photo_url ? "none" : "portrait",
                      )}
                      <p className="edit-hint">
                        The small photo in the “Dear guest” card, with the Open invitation button.
                        Leave it empty to use your cover photo.
                      </p>
                    </div>
                  )}
                </div>
                <div className="cover-fields">
                  <Field
                    id="edit-bride-name"
                    label="Bride’s name"
                    required
                    hint="The name everyone calls them. Full names go under Couple."
                    value={draft.bride_name ?? ""}
                    onChange={(v) => update("bride_name", v)}
                  />
                  <Field
                    id="edit-groom-name"
                    label="Groom’s name"
                    required
                    hint="A nickname is fine here too."
                    value={draft.groom_name ?? ""}
                    onChange={(v) => update("groom_name", v)}
                  />
                  <Field
                    id="edit-wedding-date"
                    label="Wedding date"
                    required
                    type="date"
                    value={draft.wedding_date?.slice(0, 10) ?? ""}
                    onChange={(v) => update("wedding_date", v)}
                  />
                  {!designShows(design, "colours") ? (
                    <div className="edit-field">
                      <p className="edit-label">Invitation colours</p>
                      <Unavailable design={designName}>
                        Colour choices come with the Coastal design.
                      </Unavailable>
                    </div>
                  ) : (
                    <fieldset className="palette-options cover-colors">
                      <legend>
                        Invitation colours
                        <small>Colours every section of your Coastal invitation.</small>
                      </legend>
                      {coastalColorSets.map((set) => (
                        <button
                          key={set.id}
                          type="button"
                          aria-pressed={theme.coastal_colors === set.id}
                          onClick={() => setting("coastal_colors", set.id)}
                        >
                          <span aria-hidden="true">
                            {set.swatches.map((c) => (
                              <i key={c} style={{ background: c }} />
                            ))}
                          </span>
                          {set.name}
                        </button>
                      ))}
                    </fieldset>
                  )}
                  <Field
                    label="Opening message"
                    hint="Shown above your names."
                    unavailableIn={missing("opening_message")}
                    value={theme.opening_message}
                    onChange={(v) => setting("opening_message", v)}
                  />
                  <div className="edit-field edit-share">
                    <p className="edit-label">Picture when you share the link</p>
                    <div className="share-card" aria-hidden="true">
                      {theme.share_image_url || draft.cover_photo_url ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={theme.share_image_url || draft.cover_photo_url || ""} alt="" />
                      ) : (
                        <span className="share-card-empty">No picture yet</span>
                      )}
                      <span className="share-card-text">
                        <b>{[bride, groom].filter(Boolean).join(" & ") || "Your names"} · Written Dearly</b>
                        <small>You are invited to the wedding of {[bride, groom].filter(Boolean).join(" & ") || "…"}.</small>
                        <small>writtendearly.com</small>
                      </span>
                    </div>
                    <fieldset disabled={previewOnly} className="min-w-0">
                      <MediaUpload
                        label={theme.share_image_url ? "Link picture" : "Choose a different picture"}
                        value={theme.share_image_url}
                        onChange={(v) => setting("share_image_url", v)}
                        userId={userId}
                        invitationId={invitation.id}
                        preview="none"
                        imagePurpose="share"
                        onBusy={onBusy}
                      />
                    </fieldset>
                    <p className="edit-hint">
                      What guests see in WhatsApp before they tap your link. It uses
                      your cover photo unless you choose another. Links you already
                      sent may keep the old picture for a while.
                    </p>
                  </div>
                </div>
              </div>
            </>
          )}

          {tab === COUPLE && (
            <>
              <header>
                <h2>Couple</h2>
                <p>Introduce yourselves properly, with full names and a portrait each.</p>
              </header>
              <div className="edit-columns">
                {(["bride", "groom"] as const).map((person) => {
                  const short = person === "bride" ? bride : groom;
                  const role = person === "bride" ? "Bride" : "Groom";
                  return (
                    <Group key={person} title={short || role}>
                      <Field
                        label={`${role}’s full name`}
                        placeholder={short}
                        hint={short ? `Leave blank to show “${short}”.` : "Leave blank to use the cover name."}
                        maxLength={200}
                        value={theme[`${person}_full_name`]}
                        onChange={(v) => setting(`${person}_full_name`, v)}
                      />
                      {media(
                        "Portrait",
                        theme[`${person}_photo`],
                        (v) => setting(`${person}_photo`, v),
                        "portrait",
                      )}
                      <Field
                        label="A few words"
                        area
                        hint="Their parents, or a line about who they are."
                        value={theme[`${person}_description`]}
                        onChange={(v) => setting(`${person}_description`, v)}
                      />
                    </Group>
                  );
                })}
              </div>
            </>
          )}

          {tab === EVENTS && (
            <>
              <header>
                <h2>Events</h2>
                <p>Add each part of the day, such as the ceremony and the reception.</p>
              </header>
              <CardList
                items={theme.events}
                noun="event"
                open={open}
                onOpen={setOpen}
                onChange={(v) => setting("events", v)}
                onRemove={(i) => removeFrom("events", i, `${theme.events[i].title || "Event"} removed.`)}
                addLabel="Add an event"
                empty="No events yet. Your main venue below is shown instead."
                describe={(e) => ({
                  title: e.title,
                  detail: [formatInviteDate(e.date), e.time, e.venue_name].filter(Boolean).join(" · "),
                  problem: e.title.trim() ? undefined : "Add a name, or this event won’t be saved",
                })}
                create={() => ({
                  id: crypto.randomUUID(),
                  title: "",
                  date: draft.wedding_date?.slice(0, 10) ?? "",
                  time: "",
                  end_time: "",
                  venue_name: "",
                  venue_address: "",
                  description: "",
                  map_url: "",
                  instructions: "",
                })}
              >
                {(event, change) => (
                  <>
                    <div className="edit-grid edit-grid-3">
                      <Field wide label="Event name" placeholder="Wedding reception" value={event.title} onChange={(title) => change({ title })} />
                      <Field label="Date" type="date" value={event.date} onChange={(date) => change({ date })} />
                      <Field label="Starts" type="time" value={event.time ?? ""} onChange={(time) => change({ time })} />
                      <Field label="Ends" type="time" value={event.end_time} onChange={(end_time) => change({ end_time })} />
                    </div>
                    <div className="edit-grid">
                      <Field label="Venue" value={event.venue_name ?? ""} onChange={(venue_name) => change({ venue_name })} />
                      <Field label="Map link" type="url" placeholder="https://maps.app.goo.gl/…" value={event.map_url} onChange={(map_url) => change({ map_url })} />
                      <Field wide label="Address" value={event.venue_address ?? ""} onChange={(venue_address) => change({ venue_address })} />
                      <Field label="Description" area rows={3} value={event.description} onChange={(description) => change({ description })} />
                      <Field label="Instructions for guests" area rows={3} placeholder="Please arrive 30 minutes early" value={event.instructions} onChange={(instructions) => change({ instructions })} />
                    </div>
                    <p className="edit-hint">
                      What to wear is set once for the whole wedding, under{" "}
                      <button type="button" className="edit-link" onClick={() => go(DRESS)}>
                        Dress code
                      </button>
                      .
                    </p>
                  </>
                )}
              </CardList>
              <Group title="Main venue">
                <p className="edit-hint">Shown only when you haven’t added any events.</p>
                <div className="edit-grid">
                  <Field label="Venue" value={draft.venue_name ?? ""} onChange={(v) => update("venue_name", v)} />
                  <Field label="Address" value={draft.venue_address ?? ""} onChange={(v) => update("venue_address", v)} />
                </div>
              </Group>
              <Group title="Replies">
                <Toggle
                  label="Ask guests which events they will attend"
                  hint="Guests choose from the events they’re invited to, then give one group size. Existing replies are kept; event choices stay pending until each guest updates their RSVP."
                  checked={theme.rsvp_events_enabled}
                  disabled={!eventSetupReady && !theme.rsvp_events_enabled}
                  onChange={(v) => setting("rsvp_events_enabled", v)}
                />
                {!eventSetupReady && (
                  <p className="notice">
                    Per-event RSVP needs a database update before it can be
                    enabled. Your existing RSVP continues to work.
                  </p>
                )}
              </Group>
            </>
          )}

          {tab === STORY && (
            <>
              <header>
                <h2>Story</h2>
                <p>How you met, and the moments that brought you here.</p>
              </header>
              <Field label="Heading" value={theme.story_heading ?? ""} placeholder="Our story" unavailableIn={missing("story_heading")} onChange={(v) => setting("story_heading", v)} />
              <Field label="Your story" area rows={8} value={draft.story ?? ""} onChange={(v) => update("story", v)} />
              {media("Story photo", theme.story_photo_url ?? "", (v) => setting("story_photo_url", v), "story")}
              <Group title="Milestones">
                <CardList
                  items={theme.milestones}
                  noun="milestone"
                  open={open}
                  onOpen={setOpen}
                  onChange={(v) => setting("milestones", v)}
                  onRemove={(i) => removeFrom("milestones", i, `${theme.milestones[i].title || "Milestone"} removed.`)}
                  addLabel="Add a milestone"
                  empty="First date, first trip, the proposal. Add as many as you like."
                  describe={(m) => ({
                    title: m.title,
                    detail: m.date,
                    problem: m.title.trim() ? undefined : "Add a title, or this milestone won’t be saved",
                  })}
                  create={() => ({ date: "", title: "", description: "" })}
                >
                  {(m, change) => (
                    <div className="edit-grid">
                      <Field label="Title" placeholder="A chance meeting" value={m.title} onChange={(title) => change({ title })} />
                      <Field label="When" placeholder="Spring 2019" value={m.date} onChange={(date) => change({ date })} />
                      <Field wide label="Memory" area rows={3} value={m.description} onChange={(description) => change({ description })} />
                    </div>
                  )}
                </CardList>
              </Group>
            </>
          )}

          {tab === GALLERY && (
            <>
              <header>
                <h2>Gallery</h2>
                <p>Up to 30 photos. The first few make the strongest impression.</p>
              </header>
              <GalleryEditor
                photos={theme.gallery}
                userId={userId}
                invitationId={invitation.id}
                disabled={busy > 0}
                previewOnly={previewOnly}
                onBusy={onBusy}
                onChange={(v) => setting("gallery", v)}
                onRemove={(i) => removeFrom("gallery", i, `Photo ${i + 1} removed.`)}
                onAdd={(src) => {
                  setTheme((current) => ({
                    ...current,
                    gallery: [...current.gallery, { src, alt: "" }],
                  }));
                  setDirty(true);
                  setUndo(null);
                }}
              />
            </>
          )}

          {tab === MUSIC && (
            <MusicSection
              theme={theme}
              setting={setting}
              upload={media("Song file. Use music you have permission to share.", theme.music_url, (v) => setting("music_url", v), "none", true)}
            />
          )}
          {tab === DRESS && <DressSection theme={theme} setting={setting} />}
          {tab === GIFTS && <GiftSection theme={theme} setting={setting} ready={giftReady} unavailableIn={missing("gifts")} />}

          {tab === INFORMATION && (
            <>
              <header>
                <h2>Guest information</h2>
                <p>Parking, transport, places to stay, or who to call on the day.</p>
              </header>
              <CardList
                items={theme.details}
                noun="detail"
                open={open}
                onOpen={setOpen}
                onChange={(v) => setting("details", v)}
                onRemove={(i) => removeFrom("details", i, `${theme.details[i].title || "Detail"} removed.`)}
                addLabel="Add information"
                empty="Nothing here yet."
                describe={(d) => ({
                  title: d.title,
                  detail: d.body,
                  problem: d.title.trim() && d.body.trim() ? undefined : "Add a heading and text, or this won’t be saved",
                })}
                create={() => ({ title: "", body: "", url: "" })}
              >
                {(d, change) => (
                  <>
                    <Field label="Heading" placeholder="Getting there" value={d.title} onChange={(title) => change({ title })} />
                    <Field label="Information" area value={d.body} onChange={(body) => change({ body })} />
                    <Field label="Link" type="url" placeholder="https://" value={d.url} onChange={(url) => change({ url })} />
                  </>
                )}
              </CardList>
            </>
          )}


          {tab === PUBLISH && (
            <PublishSection
              theme={theme}
              setting={setting}
              published={draft.published}
            />
          )}

          <footer className="editor-steps">
            {at > 0 && (
              <button type="button" className="btn btn-secondary" disabled={busy > 0} onClick={() => go(sections[at - 1].id)}>
                <Icon name="left" /> {sections[at - 1].label}
              </button>
            )}
            {at < sections.length - 1 && (
              <button type="button" className="btn btn-secondary editor-next" disabled={busy > 0} onClick={() => go(sections[at + 1].id)}>
                {sections[at + 1].label} <Icon name="right" />
              </button>
            )}
          </footer>
        </section>
      </fieldset>

      <div className="editor-savebar" data-dirty={dirty || undefined}>
        {undo && (
          <p className="editor-undo" role="status">
            {undo.text}{" "}
            <button type="button" className="edit-link" onClick={undo.restore}>
              Undo
            </button>
          </p>
        )}
        {state?.ok === false && !pending && (
          <p className="notice notice-error" role="alert">
            {state.error}
          </p>
        )}
        <div className="editor-savebar-row">
          <p role="status">
            <strong>{status}</strong>
            <span>
              {draft.published
                ? "Your invitation is live. Saving updates what guests see."
                : "Private until you send your first invitation."}
            </span>
          </p>
          <div>
            <Link
              className="btn btn-secondary"
              href={previewOnly ? "/dev/event-rsvp" : "/dashboard/preview"}
              target="_blank"
              title={dirty ? "Shows your last saved version" : undefined}
            >
              Preview <ArrowIcon direction="up-right" />
            </Link>
            <button className="btn btn-primary" disabled={pending || busy > 0}>
              {pending
                ? "Saving…"
                : "Save"}
            </button>
          </div>
        </div>
      </div>
    </form>
  );
}
