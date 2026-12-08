import { openPrivateInvitation } from "@/app/i/[slug]/actions";
import { editorialItalic, editorialSerif } from "@/lib/fonts";
import { OpenButton } from "./open-button";
import s from "./private-invitation.module.css";

/**
 * Shown instead of a private invitation: a welcome that takes one of the
 * link's places on this device, or a kind note once every place is taken.
 */
export function PrivateInvitation({
  state,
  names,
  slug,
  token,
}: {
  state: "unclaimed" | "full";
  /** The couple's names, in the order the invitation shows them. */
  names: string[];
  slug: string;
  token: string;
}) {
  const couple = names.join(" & ") || "the couple";
  return (
    <main className={`${editorialSerif.variable} ${editorialItalic.variable} ${s.page}`}>
      <section className={s.arch} aria-labelledby="private-title">
        <p className={s.eyebrow}>A private invitation</p>
        {state === "unclaimed" ? (
          <>
            <h1 id="private-title">
              {names.length
                ? names.map((name, i) => <span key={i}>{i > 0 && <i>&amp; </i>}{name}{" "}</span>)
                : "You’re invited"}
            </h1>
            <p>
              This invitation was written especially for you. Once you open it,
              it will be kept safely on this device.
            </p>
            <form action={openPrivateInvitation}>
              <input type="hidden" name="slug" value={slug} />
              <input type="hidden" name="token" value={token} />
              <OpenButton className={s.button} />
            </form>
            <p className={s.note}>
              Because it was made just for you, our dear guest, we would be so
              grateful if you kept it to yourself and did not pass it on. Thank
              you, with all our love.
            </p>
          </>
        ) : (
          <>
            <h1 id="private-title">
              This invitation <i>is private</i>
            </h1>
            <p>
              It was written especially for one of {couple}’s beloved guests,
              and it has already been opened on their own devices.
            </p>
            <p className={s.note}>
              If you think it was meant for you, please get in touch with{" "}
              {couple}. They will be glad to help.
            </p>
          </>
        )}
      </section>
    </main>
  );
}
