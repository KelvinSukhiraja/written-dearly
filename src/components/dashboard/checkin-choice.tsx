"use client";
import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { setCheckinMode } from "@/app/dashboard/actions";
import s from "./checkin-choice.module.css";

const options = [
  {
    value: "qr",
    title: "Yes, use QR check-in",
    text: "Each guest who accepts gets a QR pass. On the day, you scan it at the door to see who has arrived.",
  },
  {
    value: "none",
    title: "No, keep it simple",
    text: "No passes and no scanning. Guests just RSVP. You can switch it on later in Settings.",
  },
] as const;

/** The two answers as radio cards. Used on Home, Settings and in the editor. */
export function CheckinOptions({
  value,
  onChange,
  disabled,
  labelledBy,
}: {
  value: "qr" | "none" | "";
  onChange: (value: "qr" | "none") => void;
  disabled?: boolean;
  labelledBy: string;
}) {
  return (
    <div className={s.options} role="radiogroup" aria-labelledby={labelledBy}>
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          role="radio"
          aria-checked={value === o.value}
          className={s.option}
          disabled={disabled}
          onClick={() => onChange(o.value)}
        >
          <span className={s.dot} aria-hidden="true" />
          <span>
            <strong>{o.title}</strong>
            <span className={s.text}>{o.text}</span>
          </span>
        </button>
      ))}
    </div>
  );
}

/**
 * Asks whether the couple wants QR check-in at the venue.
 * `current` is "" until they choose; the saved choice can be changed any time.
 */
export function CheckinChoice({
  current,
  heading = "Use QR check-in at the venue?",
  intro = "Some weddings love a guest pass at the door; others would rather keep the day simple. Either is fine.",
}: {
  current: "qr" | "none" | "";
  heading?: string;
  intro?: string;
}) {
  const router = useRouter();
  const [choice, setChoice] = useState(current);
  const [message, setMessage] = useState("");
  const [pending, start] = useTransition();

  function save(mode: "qr" | "none") {
    if (pending || mode === choice) return;
    const before = choice;
    setChoice(mode);
    setMessage("");
    start(async () => {
      try {
        const result = await setCheckinMode(mode);
        if (!result.ok) {
          setChoice(before);
          setMessage(result.error);
          return;
        }
        setMessage(
          mode === "qr"
            ? "QR check-in is on. Guests who accept will receive a pass."
            : "QR check-in is off. Passes and the Check-in page are hidden.",
        );
        router.refresh();
      } catch {
        setChoice(before);
        setMessage("Your choice could not be saved. Please try again.");
      }
    });
  }

  return (
    <section className={s.card} aria-labelledby="checkin-choice-title">
      <h2 id="checkin-choice-title" className={s.heading}>
        {heading}
      </h2>
      <p className={s.intro}>{intro}</p>
      <CheckinOptions
        value={choice}
        onChange={save}
        disabled={pending}
        labelledBy="checkin-choice-title"
      />
      <p className={s.status} role="status">
        {pending ? "Saving…" : message}
      </p>
    </section>
  );
}
