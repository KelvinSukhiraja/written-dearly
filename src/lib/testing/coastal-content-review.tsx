"use client";

import { useState, useSyncExternalStore } from "react";
import { coastalFixture, coastalReference } from "./coastal-fixture";
import "./coastal-content-review.css";

const sizes = [
  { name: "Figma · 402", width: 402, height: 874 },
  { name: "Phone · 390", width: 390, height: 844 },
  { name: "Small · 320", width: 320, height: 568 },
];
const subscribe = () => () => {};
const clientSnapshot = () => true;
const serverSnapshot = () => false;

export function CoastalContentReview() {
  const [size, setSize] = useState(sizes[0]);
  const [mode, setMode] = useState("reference");
  const [revision, setRevision] = useState(0);
  const [loaded, setLoaded] = useState(false);
  const mounted = useSyncExternalStore(subscribe, clientSnapshot, serverSnapshot);
  const src =
    mode === "reference" ? "/dev/coastal" : "/dev/coastal?mode=content";
  function reset() {
    setLoaded(false);
    setRevision((v) => v + 1);
  }
  return (
    <main className="content-review">
      <aside className="content-review-notes">
        <p className="content-review-eyebrow">
          WRITTEN DEARLY · CONTENT REVIEW
        </p>
        <h1>Your invitation, filled in.</h1>
        <p>
          Sample content from your Figma design, ready to open and scroll. Use
          the invitation menu to jump between sections.
        </p>
        <p className="content-review-notice">
          Local simulation · Nothing is saved or sent. Wishes are fictional and
          the gift account is a dummy.
        </p>
        <label>
          Preview version
          <select
            value={mode}
            onChange={(e) => {
              setMode(e.target.value);
              reset();
            }}
          >
            <option value="reference">Full Figma reference</option>
            <option value="production">Current production rendering</option>
          </select>
        </label>
        <label>
          Screen size
          <select
            value={size.width}
            onChange={(e) => {
              setSize(sizes.find((v) => v.width === Number(e.target.value))!);
              reset();
            }}
          >
            {sizes.map((v) => (
              <option key={v.width} value={v.width}>
                {v.name}
              </option>
            ))}
          </select>
        </label>
        <div className="content-review-actions">
          <button type="button" onClick={reset}>
            Restart invitation
          </button>
          <a href={src} target="_blank" rel="noreferrer">
            Open full screen
          </a>
        </div>
        <h2>Populated content</h2>
        <details open>
          <summary>Couple & opening</summary>
          <dl>
            <dt>Cover names</dt>
            <dd>
              {coastalFixture.groom_name} & {coastalFixture.bride_name}
            </dd>
            <dt>Date</dt>
            <dd>7 FEBRUARY 2027</dd>
            <dt>Guest greeting</dt>
            <dd>OUR DEAR GUEST</dd>
            <dt>Groom</dt>
            <dd>
              {coastalReference.groomFullName}
              <br />
              {coastalFixture.theme.groom_description}
            </dd>
            <dt>Bride</dt>
            <dd>
              {coastalReference.brideFullName}
              <br />
              {coastalFixture.theme.bride_description}
            </dd>
            <dt>Images</dt>
            <dd>
              Original cover, opening portrait and two individual portraits.
            </dd>
          </dl>
        </details>
        <details>
          <summary>Three wedding events</summary>
          {coastalFixture.theme.events.map((event) => (
            <dl key={event.id}>
              <dt>{event.title}</dt>
              <dd>
                {event.time}
                <br />
                {event.venue_name}
                <br />
                {event.venue_address}
              </dd>
            </dl>
          ))}
          <p>
            Reference dress code: strictly no batik; beige, brown, taupe and
            black. Or black suit for men.
          </p>
        </details>
        <details>
          <summary>Gallery, RSVP & closing</summary>
          <p>
            All ten supplied gallery photos, opening animation, live countdown,
            maps, photo viewer and footer.
          </p>
          <p>
            The reference RSVP can be filled in and submitted locally. Its
            confirmation explicitly says no response was sent.
          </p>
          <p>
            Three fictional wishes and a clearly marked dummy gift account
            complete the reference.
          </p>
        </details>
        <details>
          <summary>Differences in production</summary>
          <p>
            The current production preview uses the same sample inputs and all
            ten gallery photos. It uses the existing private RSVP flow.
          </p>
          <p>
            Separate full names, the illustrated dress-code block, per-event
            attendance, public wishes and the bank card are reference-only.
            Production photo crops also differ. These are visible comparison
            points for your feedback.
          </p>
        </details>
        <p>
          For feedback, name the section and screen size, then describe the
          text, spacing or crop you want changed.
        </p>
        <a
          href="https://www.figma.com/design/3C0yYAlzF44FnaevtIemRP/Wedding-Invitation?node-id=17-43"
          target="_blank"
          rel="noreferrer"
        >
          View Figma reference
        </a>
      </aside>
      <section className="content-review-stage" aria-label="Invitation preview">
        <p className="content-review-caption">
          {size.width} × {size.height} ·{" "}
          {mode === "reference"
            ? "Full Figma reference"
            : "Current production rendering"}
        </p>
        <p role="status" className="content-review-loading">
          {loaded ? "Ready to review" : "Loading invitation…"}
        </p>
        {mounted && (
          <iframe
            key={`${revision}-${size.width}-${mode}`}
            title="Populated coastal invitation"
            src={src}
            width={size.width}
            height={size.height}
            onLoad={() => setLoaded(true)}
          />
        )}
      </section>
    </main>
  );
}
