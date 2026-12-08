"use client";
import { useState, useTransition } from "react";
import { setWishHidden } from "@/app/dashboard/wish-actions";
import s from "./wishes.module.css";

export type OwnerWish = {
  id: string;
  name: string;
  message: string;
  hidden: boolean;
  created_at?: string | null;
};

const when = (value?: string | null) =>
  value
    ? new Date(value).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" })
    : "";

/** Every wish guests have left, with a Show/Hide control for the invitation. */
export function WishesManager({
  items,
  ready,
  previewOnly = false,
}: {
  items: OwnerWish[];
  ready: boolean;
  previewOnly?: boolean;
}) {
  const [wishes, setWishes] = useState(items);
  const [busy, setBusy] = useState("");
  const [, startTransition] = useTransition();
  const [error, setError] = useState("");
  if (!ready)
    return (
      <p className="notice" role="status">
        Wishes are being prepared. Guests’ messages are safe and will appear here.
      </p>
    );
  if (!wishes.length)
    return (
      <div className="card empty-state">
        <h2>The kindest words are still to come.</h2>
        <p>When guests leave a wish with their reply, it appears here.</p>
      </div>
    );
  const shown = wishes.filter((w) => !w.hidden).length;
  return (
    <section aria-label="Guest wishes" className="space-y-4">
      {previewOnly && <p className="notice">Fictional preview. Changes are not saved.</p>}
      <p className="text-sm text-muted">
        {shown} of {wishes.length} {wishes.length === 1 ? "wish is" : "wishes are"} shown on your
        invitation. Hide any wish you’d rather keep to yourselves; it stays here.
      </p>
      <div className={s.grid}>
        {wishes.map((wish) => (
          <article key={wish.id} className={`${s.wish} ${wish.hidden ? s.hidden : ""}`}>
            <p className={s.message}>“{wish.message}”</p>
            <div className={s.foot}>
              <div>
                <p className={s.name}>{wish.name}</p>
                <p className={s.meta}>
                  {[when(wish.created_at), wish.hidden ? "Hidden from invitation" : "Shown on invitation"]
                    .filter(Boolean)
                    .join(" · ")}
                </p>
              </div>
              <button
                type="button"
                className="btn btn-secondary"
                disabled={!!busy}
                aria-label={`${wish.hidden ? "Show" : "Hide"} the wish from ${wish.name}`}
                onClick={() => {
                  setError("");
                  setBusy(wish.id);
                  startTransition(async () => {
                    try {
                      const result = previewOnly
                        ? { ok: true as const }
                        : await setWishHidden(wish.id, !wish.hidden);
                      if (!result.ok) return setError(result.error);
                      setWishes((now) => now.map((w) => (w.id === wish.id ? { ...w, hidden: !wish.hidden } : w)));
                    } catch {
                      setError("Your change could not be confirmed. Please try again.");
                    } finally {
                      setBusy("");
                    }
                  });
                }}
              >
                {busy === wish.id ? "Saving…" : wish.hidden ? "Show" : "Hide"}
              </button>
            </div>
          </article>
        ))}
      </div>
      {error && <p className="notice notice-error" role="alert">{error}</p>}
    </section>
  );
}
