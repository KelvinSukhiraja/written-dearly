"use client";
import { useMemo, useState } from "react";
import { Dialog } from "@/components/ui/dialog";
import { checkGuestCsv, CSV_EXAMPLE, type CsvGuest, type CsvLine } from "@/lib/guests/csv";
import { GUEST_SIDES } from "@/lib/guests/side";
import type { Guest } from "@/lib/supabase/types";
import s from "./guest-import.module.css";

const COLUMNS = [
  ["name", true, "The guest or family, as it should read on the invitation.", "The Wibowo family"],
  ["side", true, "Who invited them: bride, groom or both.", "groom"],
  ["phone", true, "WhatsApp number, starting with the country code.", "+62 812 3456 7890"],
  ["invited_count", false, "How many people this invitation is for, including the guest. Leave empty for 1.", "4"],
  ["email", false, "Only needed if you will send by email.", "amara@example.com"],
  ["group", false, "Your own label, to sort and search later.", "Family"],
] as const;

const MAX_ROWS = 500;

function downloadExample() {
  const url = URL.createObjectURL(new Blob([CSV_EXAMPLE + "\n"], { type: "text/csv" }));
  const a = document.createElement("a");
  a.href = url;
  a.download = "written-dearly-guest-list.csv";
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function GuestImport({
  guests,
  pending,
  error,
  onImport,
  onClose,
}: {
  guests: Guest[];
  pending: boolean;
  error: string;
  onImport: (rows: CsvGuest[]) => void;
  onClose: () => void;
}) {
  const [lines, setLines] = useState<CsvLine[] | null>(null);
  const [fileName, setFileName] = useState("");
  const [readError, setReadError] = useState("");
  const [skipDuplicates, setSkipDuplicates] = useState(true);
  const [dragging, setDragging] = useState(false);

  const review = useMemo(() => {
    if (!lines) return null;
    const known = new Set(guests.map((g) => g.phone).filter(Boolean));
    const duplicate = new Set<number>();
    for (const line of lines) {
      if (!line.guest) continue;
      if (known.has(line.guest.phone)) duplicate.add(line.row);
      known.add(line.guest.phone);
    }
    const ready = lines.filter((l) => l.guest && !(skipDuplicates && duplicate.has(l.row)));
    return {
      duplicate,
      problems: lines.filter((l) => !l.guest),
      valid: lines.filter((l) => l.guest),
      ready: ready.map((l) => l.guest!),
      people: ready.reduce((n, l) => n + l.guest!.invited_count, 0),
    };
  }, [lines, guests, skipDuplicates]);

  async function read(file: File | undefined) {
    if (!file) return;
    setReadError("");
    try {
      if (!/\.csv$/i.test(file.name) && file.type !== "text/csv")
        throw new Error("Please choose a .csv file. In Excel or Google Sheets, use File → Download or Save as → CSV.");
      if (file.size > 1024 * 1024) throw new Error("Please keep CSV files under 1 MB.");
      const result = checkGuestCsv(await file.text());
      if (!result.length) throw new Error("This file has column names but no guests yet.");
      if (result.length > MAX_ROWS)
        throw new Error(`This file has ${result.length} rows. Please import up to ${MAX_ROWS} at a time.`);
      setFileName(file.name);
      setLines(result);
    } catch (e) {
      setReadError(e instanceof Error ? e.message : "Could not read that file.");
    }
  }

  return (
    <Dialog title="Import guests" className={s.dialog} onClose={() => { if (!pending) onClose(); }}>
      <ol className={s.stepper} aria-label="Import steps">
        <li aria-current={!review ? "step" : undefined}>Prepare your file</li>
        <li aria-current={review ? "step" : undefined}>Check and import</li>
      </ol>

      {!review ? (
        <div className={s.body}>
          <p className={s.lead}>
            Use a spreadsheet with one row per invitation: a single guest or a
            whole family. Nothing is added until you confirm on the next step.
          </p>

          <section className={s.block}>
            <h3><span className={s.num}>1</span>Start from our example</h3>
            <p>It already has the right columns. Open it in Excel, Numbers or Google Sheets and replace the sample rows.</p>
            <button type="button" className="btn btn-secondary" onClick={downloadExample}>
              Download example CSV
            </button>
          </section>

          <section className={s.block}>
            <h3><span className={s.num}>2</span>Fill in your guests</h3>
            <div className={s.tableWrap}>
              <table className={s.columns}>
                <thead>
                  <tr><th scope="col">Column</th><th scope="col">What to write</th><th scope="col">Example</th></tr>
                </thead>
                <tbody>
                  {COLUMNS.map(([key, required, text, example]) => (
                    <tr key={key}>
                      <th scope="row">
                        <code>{key}</code>
                        <span className={required ? s.required : s.optional}>{required ? "Required" : "Optional"}</span>
                      </th>
                      <td>{text}</td>
                      <td className={s.example}>{example}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          <section className={s.block}>
            <h3><span className={s.num}>3</span>Save as CSV and choose it</h3>
            <p>In your spreadsheet app choose File → Download or Save as → CSV. Up to {MAX_ROWS} invitations per file.</p>
            <label
              className={s.drop}
              data-dragging={dragging || undefined}
              onDragOver={(e) => { e.preventDefault(); setDragging(true); }}
              onDragLeave={() => setDragging(false)}
              onDrop={(e) => { e.preventDefault(); setDragging(false); void read(e.dataTransfer.files[0]); }}
            >
              <input
                className="sr-only"
                type="file"
                accept=".csv,text/csv"
                onChange={(e) => { const input = e.currentTarget; void read(input.files?.[0]); input.value = ""; }}
              />
              <strong>Choose CSV file</strong>
              <span>or drop it here</span>
            </label>
            {readError && <p className="notice notice-error mt-3" role="alert">{readError}</p>}
          </section>
        </div>
      ) : (
        <div className={s.body}>
          <p className={s.lead}>
            <strong>{fileName}</strong> · {lines!.length} {lines!.length === 1 ? "row" : "rows"} checked.
          </p>
          <ul className={s.summary}>
            <li className={s.ok}><strong>{review.ready.length}</strong> ready to import · {review.people} {review.people === 1 ? "person" : "people"}</li>
            {review.problems.length > 0 && <li className={s.bad}><strong>{review.problems.length}</strong> {review.problems.length === 1 ? "row needs" : "rows need"} attention</li>}
            {review.duplicate.size > 0 && <li className={s.warn}><strong>{review.duplicate.size}</strong> may already be on your list</li>}
          </ul>

          {review.problems.length > 0 && (
            <section className={s.block}>
              <h3>Rows that will be left out</h3>
              <p>Fix these in your spreadsheet and import them again later. The other rows can go in now.</p>
              <ul className={s.rows}>
                {review.problems.map((l) => (
                  <li key={l.row} className={s.problem}>
                    <span className={s.rowNo}>Row {l.row}</span>
                    <span>
                      <strong>{l.name || "No name"}</strong>
                      {l.problems.map((p) => <span key={p} className={s.issue}>{p}</span>)}
                    </span>
                  </li>
                ))}
              </ul>
            </section>
          )}

          {review.duplicate.size > 0 && (
            <label className={s.check}>
              <input type="checkbox" checked={skipDuplicates} onChange={(e) => setSkipDuplicates(e.target.checked)} />
              <span>Skip rows whose WhatsApp number is already on your list or appears earlier in this file</span>
            </label>
          )}

          {review.valid.length > 0 && (
            <section className={s.block}>
              <h3>Guests to add</h3>
              <ul className={`${s.rows} ${s.scroll}`}>
                {review.valid.map((l) => {
                  const g = l.guest!;
                  const dup = review.duplicate.has(l.row);
                  return (
                    <li key={l.row} data-skipped={(dup && skipDuplicates) || undefined}>
                      <span className={s.rowNo}>Row {l.row}</span>
                      <span>
                        <strong>{g.name}</strong>
                        <span className={s.meta}>
                          {g.phone} · {GUEST_SIDES[g.side]} · {g.invited_count} {g.invited_count === 1 ? "person" : "people"}
                          {g.group && ` · ${g.group}`}
                        </span>
                        {dup && <span className={s.dupTag}>{skipDuplicates ? "Skipped · possible duplicate" : "Possible duplicate"}</span>}
                      </span>
                    </li>
                  );
                })}
              </ul>
            </section>
          )}

          {error && <p role="alert" className="notice notice-error">{error}</p>}
          <div className={s.footer}>
            <button type="button" className="btn btn-secondary" disabled={pending} onClick={() => { setLines(null); setReadError(""); }}>
              Choose a different file
            </button>
            <button
              type="button"
              className="btn btn-primary"
              disabled={pending || !review.ready.length}
              onClick={() => onImport(review.ready)}
            >
              {pending
                ? "Importing…"
                : review.ready.length
                  ? `Import ${review.ready.length} ${review.ready.length === 1 ? "invitation" : "invitations"}`
                  : "Nothing to import"}
            </button>
          </div>
        </div>
      )}
    </Dialog>
  );
}
