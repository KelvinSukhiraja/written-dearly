"use client";

import { useId, useRef, useState } from "react";
import { Icon } from "./editor/controls";
import { uploadMedia } from "@/lib/invitations/upload-media";

type UploadResult = { name: string; status: string; failed: boolean };

export function GalleryUpload({
  userId,
  invitationId,
  remaining,
  disabled,
  onAdd,
  onBusy,
}: {
  userId: string;
  invitationId: string;
  remaining: number;
  disabled: boolean;
  onAdd: (src: string) => void;
  onBusy: (busy: boolean) => void;
}) {
  const id = useId();
  const running = useRef(false);
  const [results, setResults] = useState<UploadResult[]>([]);
  const [message, setMessage] = useState("");
  const [error, setError] = useState(false);
  const [over, setOver] = useState(false);

  async function upload(files: File[]) {
    if (!files.length || running.current || disabled) return;
    setError(false);
    if (files.length > remaining) {
      setError(true);
      setMessage(
        `Choose up to ${remaining} more photos. The gallery holds 30 photos; no files were uploaded.`,
      );
      return;
    }
    running.current = true;
    onBusy(true);
    setResults(
      files.map((file) => ({
        name: file.name,
        status: "Waiting",
        failed: false,
      })),
    );
    let added = 0;
    try {
      for (const [index, file] of files.entries()) {
        setMessage(`Uploading photo ${index + 1} of ${files.length}…`);
        const update = (status: string, failed = false) =>
          setResults((items) =>
            items.map((item, i) =>
              i === index ? { ...item, status, failed } : item,
            ),
          );
        update("Preparing and uploading…");
        try {
          const src = await uploadMedia(file, userId, invitationId);
          onAdd(src);
          added++;
          update("Added");
        } catch (cause) {
          update(
            cause instanceof Error
              ? cause.message
              : "Upload failed. Please try again.",
            true,
          );
        }
      }
      const failed = files.length - added;
      setError(failed > 0);
      setMessage(
        `${added} of ${files.length} photos added.${added ? " Save your invitation to publish them." : ""}${failed ? " Select the failed files again to retry." : ""}`,
      );
    } finally {
      running.current = false;
      onBusy(false);
    }
  }

  return (
    <div className="space-y-3">
      <div
        className="dropzone"
        data-over={over || undefined}
        data-disabled={disabled || remaining === 0 || undefined}
        onDragOver={(event) => {
          if (!event.dataTransfer.types.includes("Files")) return;
          event.preventDefault();
          setOver(true);
        }}
        onDragLeave={() => setOver(false)}
        onDrop={(event) => {
          if (!event.dataTransfer.types.includes("Files")) return;
          event.preventDefault();
          setOver(false);
          void upload(Array.from(event.dataTransfer.files));
        }}
      >
        <input
          id={id}
          type="file"
          multiple
          accept="image/jpeg,image/png,image/webp"
          className="sr-only"
          disabled={disabled || remaining === 0}
          aria-describedby={`${id}-help`}
          onChange={(event) => {
            const files = Array.from(event.target.files ?? []);
            event.target.value = "";
            void upload(files);
          }}
        />
        <Icon name="photo" />
        <label htmlFor={id} className="btn btn-primary">
          Add photos
        </label>
        <p id={`${id}-help`}>
          {remaining
            ? `Choose several at once, or drop them here. JPG, PNG or WebP, up to 25 MB each. Room for ${remaining} more.`
            : "The gallery is full at 30 photos. Remove one to add another."}
        </p>
      </div>
      {message && (
        <p
          role={error ? "alert" : "status"}
          className={error ? "notice notice-error" : "notice"}
        >
          {message}
        </p>
      )}
      {results.some((result) => result.failed || result.status !== "Added") && (
        <ul className="space-y-2 text-sm" aria-label="Photo upload results">
          {results.map((result, index) => (
            <li key={index} className="break-words">
              <span className="font-medium">{result.name}</span>:{" "}
              <span className={result.failed ? "text-red-700" : "text-muted"}>
                {result.status}
              </span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
