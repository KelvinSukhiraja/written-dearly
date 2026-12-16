"use client";
import type { ReactNode } from "react";
import { YouTubeMusic } from "@/components/templates/youtube-music";
import type { InvitationTheme } from "@/lib/invitations/theme";
import { youtubeVideoId } from "@/lib/invitations/youtube";
import { CoastalPaletteEditor } from "../coastal-settings";
import { CheckinOptions } from "../checkin-choice";
import { Field, Group, Icon, Toggle, Unavailable } from "./controls";

type Props = {
  theme: InvitationTheme;
  setting: <K extends keyof InvitationTheme>(
    key: K,
    value: InvitationTheme[K],
  ) => void;
};

const SOURCES = [
  ["none", "No music", "The invitation stays quiet."],
  ["upload", "Upload a song", "Starts when guests open the invitation. They can pause it."],
  ["youtube", "YouTube video", "Guests press play on a video. It may show ads."],
] as const;

export function MusicSection({ theme, setting, upload }: Props & { upload: ReactNode }) {
  return (
    <>
      <header>
        <h2>Music</h2>
        <p>A song to set the mood while guests read.</p>
      </header>
      <fieldset className="edit-choices">
        <legend className="sr-only">Music source</legend>
        {SOURCES.map(([value, label, hint]) => (
          <label key={value}>
            <input
              type="radio"
              name="music-source"
              value={value}
              checked={theme.music_source === value}
              onChange={() => setting("music_source", value)}
            />
            <span>
              <strong>{label}</strong>
              <small>{hint}</small>
            </span>
          </label>
        ))}
      </fieldset>
      {theme.music_source === "upload" && upload}
      {theme.music_source === "youtube" && (
        <>
          <Field
            label="YouTube link"
            type="url"
            placeholder="https://www.youtube.com/watch?v=…"
            value={theme.youtube_url}
            onChange={(v) => setting("youtube_url", v)}
          />
          {theme.youtube_url && !youtubeVideoId(theme.youtube_url) && (
            <p role="alert" className="notice notice-error">
              Enter a valid YouTube video link, such as a youtube.com/watch or
              youtu.be link.
            </p>
          )}
          {youtubeVideoId(theme.youtube_url) && (
            <YouTubeMusic
              key={theme.youtube_url}
              url={theme.youtube_url}
              title={theme.music_title}
            />
          )}
        </>
      )}
      {theme.music_source !== "none" && (
        <Field
          label="Title"
          hint="Shown beside the player."
          value={theme.music_title}
          onChange={(v) => setting("music_title", v)}
        />
      )}
      {theme.music_source !== "none" && (
        <Field
          label="Artist"
          hint="Shown with the song title at the end of your invitation. Leave empty to show the title only."
          value={theme.music_artist}
          onChange={(v) => setting("music_artist", v)}
        />
      )}
    </>
  );
}

export function DressSection({ theme, setting }: Props) {
  const dress = theme.dress_code;
  return (
    <>
      <header>
        <h2>Dress code</h2>
        <p>One dress code for the whole wedding, with colours to guide your guests.</p>
      </header>
      <Toggle
        label="Show the dress code"
        checked={dress.enabled}
        onChange={(enabled) => setting("dress_code", { ...dress, enabled })}
      />
      {dress.enabled && (
        <>
          <Field
            label="What to wear"
            placeholder="Garden formal"
            value={dress.title}
            onChange={(title) => setting("dress_code", { ...dress, title })}
          />
          <Field
            label="Note"
            area
            hint="Different attire for the ceremony and the party? Say so here."
            value={dress.note}
            onChange={(note) => setting("dress_code", { ...dress, note })}
          />
          <CoastalPaletteEditor
            colors={dress.colors}
            onChange={(colors) => setting("dress_code", { ...dress, colors })}
          />
        </>
      )}
    </>
  );
}

export function GiftSection({
  theme,
  setting,
  ready,
  unavailableIn,
}: Props & { ready: boolean; unavailableIn?: string }) {
  const gift = theme.gift;
  return (
    <>
      <header>
        <h2>Gifts</h2>
        <p>Bank details for guests who would like to send a gift.</p>
      </header>
      {unavailableIn && <Unavailable design={unavailableIn} />}
      <Toggle
        label="Show gift details"
        hint="Anyone who can open your invitation will see them."
        checked={gift.enabled}
        onChange={(enabled) => setting("gift", { ...gift, enabled })}
      />
      {gift.enabled && (
        <>
          <div className="edit-grid">
            <Field label="Bank name" value={gift.bank} onChange={(bank) => setting("gift", { ...gift, bank })} />
            <Field label="Account number" value={gift.account_number} onChange={(account_number) => setting("gift", { ...gift, account_number })} />
            <Field wide label="Account holder" value={gift.account_holder} onChange={(account_holder) => setting("gift", { ...gift, account_holder })} />
          </div>
          {!ready && <p className="notice">Fill in all three to show this section.</p>}
        </>
      )}
    </>
  );
}

function localInput(iso: string) {
  if (!iso) return "";
  const date = new Date(iso);
  return new Date(date.getTime() - date.getTimezoneOffset() * 60000)
    .toISOString()
    .slice(0, 16);
}

export function PublishSection({
  theme,
  setting,
  published,
  onPublished,
  hasNames,
  hasDate,
  onFix,
}: Props & {
  published: boolean;
  onPublished: (value: boolean) => void;
  hasNames: boolean;
  hasDate: boolean;
  onFix: () => void;
}) {
  return (
    <>
      <header>
        <h2>Publish & RSVP</h2>
        <p>Check the preview, then open your invitation to guests.</p>
      </header>
      <ul className="publish-check" aria-label="Needed to publish">
        {(
          [
            ["Both names", hasNames],
            ["Wedding date", hasDate],
            ["How guests arrive", theme.checkin !== ""],
          ] as const
        ).map(([label, done]) => (
          <li key={label}>
            {done ? <Icon name="check" /> : <span aria-hidden="true" />}
            {label}
            {!done && label !== "How guests arrive" && (
              <button type="button" className="edit-link" onClick={onFix}>
                Add under Cover
              </button>
            )}
            {!done && label === "How guests arrive" && (
              <a className="edit-link" href="#guest-arrival">
                Choose below
              </a>
            )}
          </li>
        ))}
      </ul>
      <section className="edit-group" id="guest-arrival" aria-labelledby="guest-arrival-title">
        <h3 id="guest-arrival-title">How will guests arrive?</h3>
        <p className="edit-hint">
          Choose before you publish. With QR check-in, the pass appears on the
          invitation and in emails once a guest accepts. You can change this
          later.
        </p>
        <CheckinOptions
          value={theme.checkin}
          onChange={(v) => setting("checkin", v)}
          labelledBy="guest-arrival-title"
        />
      </section>
      <Toggle
        label="Make invitation available to guests"
        hint={
          !published && theme.checkin === ""
            ? "Choose how guests will arrive above, then you can publish."
            : "Takes effect when you save. Guests need their personal link, from the Guests page, to reply."
        }
        checked={published}
        disabled={!published && theme.checkin === ""}
        onChange={onPublished}
      />
      <Group title="Replies">
        <Field
          label="Reply by"
          type="datetime-local"
          hint="In your device’s time zone. Leave blank for no deadline."
          value={localInput(theme.rsvp_deadline)}
          onChange={(v) =>
            setting("rsvp_deadline", v ? new Date(v).toISOString() : "")
          }
        />
        <Toggle
          label="Stop accepting RSVP replies"
          hint="Closes RSVP straight after you save."
          checked={theme.rsvp_closed}
          onChange={(v) => setting("rsvp_closed", v)}
        />
      </Group>
      <Group title="Wishes">
        <Toggle
          label="Let guests leave wishes with their RSVP"
          checked={theme.wishes_enabled}
          onChange={(v) => setting("wishes_enabled", v)}
        />
        <Toggle
          label="Show guest wishes on the invitation"
          hint="New wishes appear by default and can be hidden one by one. Earlier private messages stay private."
          checked={theme.public_wishes_visible}
          onChange={(v) => setting("public_wishes_visible", v)}
        />
      </Group>
    </>
  );
}
