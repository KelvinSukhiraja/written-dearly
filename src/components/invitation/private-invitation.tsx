import { openPrivateInvitation } from "@/app/i/[slug]/actions";
import { editorialItalic, editorialSerif } from "@/lib/fonts";
import { AutoOpen, OpenButton } from "./open-button";
import s from "./private-invitation.module.css";

/**
 * Shown instead of a private invitation. On a first visit it simply opens the
 * invitation (taking one of the link's places on this device); the note is
 * only seen when every place is already taken.
 */
export function PrivateInvitation({
  state,
  names,
  slug,
  token,
  link,
}: {
  /** `retry`: opening was tried, but this browser did not keep it (cookies off). */
  state: "unclaimed" | "retry" | "full";
  /** The couple's names, in the order the invitation shows them. */
  names: string[];
  slug: string;
  token: string;
  /** The last part of a short personal link, when that is what was opened. */
  link?: string;
}) {
  const couple = names.join(" & ") || "the couple";
  if (state === "unclaimed")
    return (
      <main className={s.opening}>
        <AutoOpen action={openPrivateInvitation} slug={slug} token={token} link={link} className={s.openingText} />
      </main>
    );
  if (state === "retry")
    return (
      <main className={`${editorialSerif.variable} ${editorialItalic.variable} ${s.page}`}>
        <section className={s.message} aria-labelledby="private-title">
          <p className={s.eyebrow}>A private invitation</p>
          <h1 id="private-title">
            {names.length ? names.join(" & ") : "You’re invited"}
          </h1>
          <p>
            This browser couldn’t keep your invitation. Please allow cookies for
            this site, or open the link in your usual browser, then try again.
          </p>
          <form action={openPrivateInvitation} className={s.form}>
            <input type="hidden" name="slug" value={slug} />
            <input type="hidden" name="token" value={token} />
            {link && <input type="hidden" name="link" value={link} />}
            <OpenButton className={s.button} />
          </form>
        </section>
      </main>
    );
  return (
    <main className={`${editorialSerif.variable} ${editorialItalic.variable} ${s.page}`}>
      <section className={s.message} aria-labelledby="private-title">
        <p className={s.eyebrow}>A private invitation</p>
        <h1 id="private-title">
          This invitation <i>is private</i>
        </h1>
        <p>
          It was written especially for one of {couple}’s beloved guests, and it
          has already been opened on their own devices.
        </p>
        <p className={s.note}>
          If you think it was meant for you, please get in touch with {couple}.
          They will be glad to help.
        </p>
      </section>
    </main>
  );
}
