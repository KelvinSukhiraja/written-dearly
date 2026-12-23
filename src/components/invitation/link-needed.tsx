import { editorialItalic, editorialSerif } from "@/lib/fonts";
import s from "./private-invitation.module.css";

/**
 * Shown at the general address when the couple keeps their invitation to
 * guests' own links. Only the couple's names are sent to the browser.
 */
export function LinkNeeded({ names }: { names: string[] }) {
  const couple = names.join(" & ");
  return (
    <main className={`${editorialSerif.variable} ${editorialItalic.variable} ${s.page}`}>
      <section className={s.message} aria-labelledby="link-needed-title">
        <p className={s.eyebrow}>A wedding invitation</p>
        <h1 id="link-needed-title">{couple || "You’re invited"}</h1>
        <p>Please open the personal link you were sent.</p>
        <p className={s.note}>
          Can’t find it? Ask {couple || "the couple"} to send it to you again.
        </p>
      </section>
    </main>
  );
}
