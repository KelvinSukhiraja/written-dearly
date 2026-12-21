"use client";
import { useId, useState } from "react";
import { Icon } from "./editor/controls";
import { uploadMedia } from "@/lib/invitations/upload-media";

export function MediaUpload({
  label,
  value,
  onChange,
  userId,
  invitationId,
  audio = false,
  onBusy,
  preview = "original",
  allowRemove = true,
  imagePurpose = "photo",
}: {
  label: string;
  value: string;
  onChange: (url: string) => void;
  userId: string;
  invitationId: string;
  audio?: boolean;
  onBusy?: (busy: boolean) => void;
  preview?: "original" | "portrait" | "story" | "none";
  allowRemove?: boolean;
  imagePurpose?: "photo" | "logo" | "share";
}) {
  const id = useId();
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState(false);
  async function upload(file?: File) {
    if (!file) return;
    setError(false);
    setMessage("");
    setBusy(true);
    onBusy?.(true);
    try {
      onChange(
        await uploadMedia(file, userId, invitationId, audio, imagePurpose),
      );
      setMessage("Uploaded. Save to keep it.");
    } catch (e) {
      setError(true);
      setMessage(
        e instanceof Error ? e.message : "Upload failed. Please try again.",
      );
    } finally {
      setBusy(false);
      onBusy?.(false);
    }
  }
  return (
    <div className="media-upload">
      <p className="media-label" id={`${id}-label`}>
        {label}
      </p>
      <div className="media-row">
        {audio
          ? value && (
              <audio src={value} controls preload="none" className="w-full" />
            )
          : preview !== "none" && (
              <div className={`media-thumb media-thumb-${preview}`}>
                {value ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={value} alt={`${label} preview`} />
                ) : (
                  <Icon name="photo" />
                )}
              </div>
            )}
        <div className="media-actions">
          <input
            id={id}
            type="file"
            disabled={busy}
            accept={
              audio
                ? "audio/mpeg,audio/mp4,audio/ogg"
                : "image/jpeg,image/png,image/webp"
            }
            className="sr-only"
            aria-labelledby={`${id}-label`}
            aria-describedby={`${id}-help`}
            onChange={(e) => {
              void upload(e.target.files?.[0]);
              e.target.value = "";
            }}
          />
          <label
            htmlFor={id}
            className="btn btn-secondary"
            aria-disabled={busy || undefined}
          >
            {busy
              ? "Uploading…"
              : `${value ? "Replace" : "Choose"} ${audio ? "song" : "photo"}`}
          </label>
          {value && allowRemove && (
            <button
              type="button"
              disabled={busy}
              className="btn edit-remove"
              onClick={() => {
                onChange("");
                setError(false);
                setMessage("Removed. Save to confirm.");
              }}
            >
              Remove
            </button>
          )}
          <p id={`${id}-help`} className="edit-hint">
            {audio ? "MP3, M4A or OGG, up to 6 MB" : "JPG, PNG or WebP, up to 25 MB"}
          </p>
        </div>
      </div>
      {message && (
        <p
          role={error ? "alert" : "status"}
          className={error ? "notice notice-error" : "notice"}
        >
          {message}
        </p>
      )}
    </div>
  );
}
