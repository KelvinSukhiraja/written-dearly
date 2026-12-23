"use client";
import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { setOpenLink } from "@/app/dashboard/live-actions";
import s from "./checkin-choice.module.css";

const options = [
  {
    open: false,
    title: "Only guests with a personal link",
    text: "Anyone else sees just your names, and a note to open the link they were sent.",
  },
  {
    open: true,
    title: "Anyone with the general link",
    text: "Handy for a group chat. Everyone who opens it sees the whole invitation, including the venue, but can’t reply there.",
  },
] as const;

/** Settings: whether the general address shows the invitation, or only guests' own links do. */
export function LinkAccess({ open, generalUrl }: { open: boolean; generalUrl: string }) {
  const router = useRouter();
  const [choice, setChoice] = useState(open);
  const [message, setMessage] = useState("");
  const [pending, start] = useTransition();

  function save(next: boolean) {
    if (pending || next === choice) return;
    setChoice(next);
    setMessage("");
    start(async () => {
      const result = await setOpenLink(next).catch(() => ({
        ok: false as const,
        error: "Your choice could not be saved. Please try again.",
      }));
      if (!result.ok) {
        setChoice(!next);
        setMessage(result.error);
        return;
      }
      setMessage(
        next
          ? "Saved. Anyone with the general link can see your invitation."
          : "Saved. Only personal links open your invitation.",
      );
      router.refresh();
    });
  }

  return (
    <section className={s.card} aria-labelledby="link-access-title">
      <h2 id="link-access-title" className={s.heading}>
        Who can open your invitation
      </h2>
      <p className={s.intro}>
        Each guest’s personal link always works. This is about your general link,{" "}
        <span className="break-all">{generalUrl}</span>
      </p>
      <div className={s.options} role="radiogroup" aria-labelledby="link-access-title">
        {options.map((o) => (
          <button
            key={o.title}
            type="button"
            role="radio"
            aria-checked={choice === o.open}
            className={s.option}
            disabled={pending}
            onClick={() => save(o.open)}
          >
            <span className={s.dot} aria-hidden="true" />
            <span>
              <strong>{o.title}</strong>
              <span className={s.text}>{o.text}</span>
            </span>
          </button>
        ))}
      </div>
      <p className={s.status} role="status">
        {pending ? "Saving…" : message}
      </p>
    </section>
  );
}
