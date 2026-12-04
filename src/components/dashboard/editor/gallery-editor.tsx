"use client";
import { useState } from "react";
import { Dialog } from "@/components/ui/dialog";
import type { InvitationGalleryItem } from "@/lib/invitations/theme";
import { GalleryUpload } from "../gallery-upload";
import { MediaUpload } from "../media-upload";
import { Field, Icon, IconButton } from "./controls";

const MAX = 30;

export function GalleryEditor({
  photos,
  onChange,
  onAdd,
  onRemove,
  userId,
  invitationId,
  disabled,
  previewOnly,
  onBusy,
}: {
  photos: InvitationGalleryItem[];
  onChange: (photos: InvitationGalleryItem[]) => void;
  onAdd: (src: string) => void;
  onRemove: (index: number) => void;
  userId: string;
  invitationId: string;
  disabled: boolean;
  previewOnly: boolean;
  onBusy: (busy: boolean) => void;
}) {
  const [editing, setEditing] = useState<number | null>(null);
  const [dragged, setDragged] = useState<number | null>(null);
  const [over, setOver] = useState<number | null>(null);
  const [announcement, setAnnouncement] = useState("");
  const current = editing === null ? null : photos[editing];

  function move(from: number, to: number) {
    if (to < 0 || to >= photos.length || from === to) return;
    const next = [...photos];
    next.splice(to, 0, ...next.splice(from, 1));
    onChange(next);
    setAnnouncement(`Photo moved to position ${to + 1} of ${photos.length}.`);
  }
  const drop = () => {
    if (dragged !== null && over !== null) move(dragged, over);
    setDragged(null);
    setOver(null);
  };

  return (
    <div className="space-y-6">
      <GalleryUpload
        userId={userId}
        invitationId={invitationId}
        remaining={MAX - photos.length}
        disabled={disabled || previewOnly}
        onBusy={onBusy}
        onAdd={onAdd}
      />
      {photos.length > 0 && (
        <>
          <div className="gallery-heading">
            <h3>
              {photos.length} {photos.length === 1 ? "photo" : "photos"}
            </h3>
            <p className="edit-hint">
              Drag to reorder, or use the arrows. Guests see them in this order.
            </p>
          </div>
          <ol className="gallery-grid">
            {photos.map((photo, i) => (
              <li
                key={`${photo.src}-${i}`}
                draggable={!disabled}
                data-dragged={dragged === i || undefined}
                data-over={(over === i && dragged !== i) || undefined}
                onDragStart={(e) => {
                  e.dataTransfer.effectAllowed = "move";
                  setDragged(i);
                }}
                onDragOver={(e) => {
                  if (dragged === null) return;
                  e.preventDefault();
                  if (over !== i) setOver(i);
                }}
                onDrop={(e) => {
                  if (dragged === null) return;
                  e.preventDefault();
                  drop();
                }}
                onDragEnd={() => {
                  setDragged(null);
                  setOver(null);
                }}
              >
                <button
                  type="button"
                  className="gallery-photo"
                  aria-label={`Edit photo ${i + 1}${photo.alt ? `: ${photo.alt}` : ""}`}
                  onClick={() => setEditing(i)}
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={photo.src} alt="" loading="lazy" draggable={false} />
                  <span>{i + 1}</span>
                </button>
                <div className="gallery-tools">
                  <IconButton icon="left" label={`Move photo ${i + 1} earlier`} disabled={disabled || i === 0} onClick={() => move(i, i - 1)} />
                  <IconButton icon="right" label={`Move photo ${i + 1} later`} disabled={disabled || i === photos.length - 1} onClick={() => move(i, i + 1)} />
                  <IconButton icon="trash" label={`Remove photo ${i + 1}`} disabled={disabled} onClick={() => onRemove(i)} />
                </div>
              </li>
            ))}
          </ol>
          <p className="sr-only" role="status">{announcement}</p>
        </>
      )}
      {current && editing !== null && (
        <Dialog title={`Photo ${editing + 1}`} onClose={() => setEditing(null)}>
          <div
            className="space-y-5"
            onKeyDown={(e) => {
              // Enter in a text field must not save the whole invitation.
              if (e.key === "Enter" && e.target instanceof HTMLInputElement) e.preventDefault();
            }}
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img className="gallery-large" src={current.src} alt={current.alt || `Photo ${editing + 1}`} />
            <Field
              label="Describe this photo"
              hint="Read aloud to guests who use a screen reader. For example: “Walking along the beach at sunset”."
              value={current.alt}
              maxLength={200}
              onChange={(alt) => onChange(photos.map((p, n) => (n === editing ? { ...p, alt } : p)))}
            />
            <fieldset disabled={previewOnly} className="min-w-0">
              <MediaUpload
                label="Replace photo"
                value={current.src}
                onChange={(src) => onChange(photos.map((p, n) => (n === editing ? { ...p, src } : p)))}
                userId={userId}
                invitationId={invitationId}
                preview="none"
                allowRemove={false}
                onBusy={onBusy}
              />
            </fieldset>
            <div className="edit-card-actions">
              <button type="button" className="btn btn-primary" onClick={() => setEditing(null)}>Done</button>
              <button
                type="button"
                className="btn edit-remove"
                disabled={disabled}
                onClick={() => {
                  onRemove(editing);
                  setEditing(null);
                }}
              >
                <Icon name="trash" /> Remove photo
              </button>
            </div>
          </div>
        </Dialog>
      )}
    </div>
  );
}
