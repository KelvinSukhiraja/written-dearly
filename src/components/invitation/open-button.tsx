"use client";
import { useEffect, useRef } from "react";
import { useFormStatus } from "react-dom";

export function OpenButton({ className }: { className: string }) {
  const { pending } = useFormStatus();
  return (
    <button type="submit" className={className} disabled={pending}>
      {pending ? "Opening…" : "Open my invitation"}
    </button>
  );
}

const sent = new Set<string>();

/**
 * Opens a private invitation without a tap. The form is sent from the browser
 * once the page has loaded, so link previews (which don't run scripts) never
 * take one of the guest's device places. Without scripts, the button shows.
 */
export function AutoOpen({
  action,
  slug,
  token,
  link,
  className,
}: {
  action: (form: FormData) => void | Promise<void>;
  slug: string;
  token: string;
  link?: string;
  className: string;
}) {
  const form = useRef<HTMLFormElement>(null);
  useEffect(() => {
    // Once per page load: two requests at the same time could each take a place.
    if (sent.has(token)) return;
    sent.add(token);
    form.current?.requestSubmit();
  }, [token]);
  return (
    <form ref={form} action={action}>
      <input type="hidden" name="slug" value={slug} />
      <input type="hidden" name="token" value={token} />
      {link && <input type="hidden" name="link" value={link} />}
      <p className={className} role="status">Opening your invitation…</p>
      <noscript>
        <button type="submit">Open my invitation</button>
      </noscript>
    </form>
  );
}
