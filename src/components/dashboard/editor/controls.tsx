"use client";
import { useId, type ReactNode } from "react";

const paths = {
  up: "m6 15 6-6 6 6",
  down: "m6 9 6 6 6-6",
  left: "m15 6-6 6 6 6",
  right: "m9 6 6 6-6 6",
  trash: "M4 7h16M9 7V4h6v3m3 0-1 13H7L6 7m4 4v5m4-5v5",
  edit: "m4 20 1-5L16 4l4 4L9 19l-5 1Zm10-14 4 4",
  plus: "M12 5v14M5 12h14",
  photo: "M4 5h16v14H4zM4 16l5-5 4 4 3-3 4 4M15.5 9.5h.01",
  check: "m5 12 5 5 9-10",
};
export function Icon({ name }: { name: keyof typeof paths }) {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d={paths[name]} />
    </svg>
  );
}

export function IconButton({
  icon,
  label,
  onClick,
  disabled,
}: {
  icon: keyof typeof paths;
  label: string;
  onClick: () => void;
  disabled?: boolean;
}) {
  return (
    <button type="button" className="icon-button" aria-label={label} title={label} disabled={disabled} onClick={onClick}>
      <Icon name={icon} />
    </button>
  );
}

export function Field({
  label,
  value,
  onChange,
  area = false,
  rows = 4,
  type = "text",
  hint,
  required = false,
  placeholder,
  maxLength,
  wide = false,
  unavailableIn,
  id: fixedId,
}: {
  /** A stable id, so the editor's "Before you can send" list can jump here. */
  id?: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
  area?: boolean;
  rows?: number;
  type?: string;
  hint?: string;
  /** Needed before the invitation can go live (its first send). */
  required?: boolean;
  placeholder?: string;
  maxLength?: number;
  wide?: boolean;
  /** Name of the chosen design when it does not show this field to guests. */
  unavailableIn?: string;
}) {
  const autoId = useId();
  const id = fixedId ?? autoId;
  const empty = required && !value.trim();
  const common = {
    id,
    className: "input",
    value,
    placeholder,
    maxLength,
    "aria-describedby":
      [required && `${id}-required`, unavailableIn && `${id}-unavailable`, hint && `${id}-hint`].filter(Boolean).join(" ") || undefined,
    "aria-required": required || undefined,
  };
  return (
    <div
      className={`edit-field ${wide ? "edit-wide" : ""}`}
      data-unavailable={unavailableIn ? "" : undefined}
      data-missing={empty || undefined}
    >
      <label htmlFor={id}>
        {label}
        {required && (
          <span className="edit-required" id={`${id}-required`}>
            {empty ? "Missing · needed to send" : "Required"}
          </span>
        )}
      </label>
      {area ? (
        <textarea {...common} rows={rows} onChange={(e) => onChange(e.target.value)} />
      ) : (
        <input {...common} type={type} onChange={(e) => onChange(e.target.value)} />
      )}
      {unavailableIn && (
        <p id={`${id}-unavailable`} className="edit-unavailable">
          Not available in the {unavailableIn} design
        </p>
      )}
      {hint && <p id={`${id}-hint`} className="edit-hint">{hint}</p>}
    </div>
  );
}

export function Toggle({
  label,
  hint,
  checked,
  onChange,
  disabled,
}: {
  label: string;
  hint?: ReactNode;
  checked: boolean;
  onChange: (checked: boolean) => void;
  disabled?: boolean;
}) {
  const id = useId();
  return (
    <div className="edit-toggle">
      <div>
        <label htmlFor={id}>{label}</label>
        {hint && <p id={`${id}-hint`} className="edit-hint">{hint}</p>}
      </div>
      <input
        id={id}
        type="checkbox"
        role="switch"
        checked={checked}
        disabled={disabled}
        aria-describedby={hint ? `${id}-hint` : undefined}
        onChange={(e) => onChange(e.target.checked)}
      />
    </div>
  );
}

/** A titled group of related fields inside a section. */
export function Group({ title, children }: { title?: string; children: ReactNode }) {
  return (
    <section className="edit-group">
      {title && <h3>{title}</h3>}
      {children}
    </section>
  );
}

export type ListItem = { title: string; detail?: string; problem?: string };

/** Reorderable accordion used for events, milestones and guest information. */
export function CardList<T>({
  items,
  describe,
  noun,
  open,
  onOpen,
  onChange,
  onRemove,
  create,
  addLabel,
  empty,
  children,
}: {
  items: T[];
  describe: (item: T, index: number) => ListItem;
  noun: string;
  open: number | null;
  onOpen: (index: number | null) => void;
  onChange: (items: T[]) => void;
  onRemove: (index: number) => void;
  create: () => T;
  addLabel: string;
  empty: string;
  children: (item: T, update: (change: Partial<T>) => void) => ReactNode;
}) {
  const id = useId();
  const move = (from: number, to: number) => {
    const next = [...items];
    [next[from], next[to]] = [next[to], next[from]];
    onChange(next);
    if (open === from) onOpen(to);
    else if (open === to) onOpen(from);
  };
  return (
    <div className="edit-list">
      {!items.length && <p className="edit-empty">{empty}</p>}
      {items.map((item, i) => {
        const info = describe(item, i);
        const expanded = open === i;
        const title = info.title || `Untitled ${noun}`;
        return (
          <article className="edit-card" key={i} data-open={expanded || undefined}>
            <header>
              <button
                type="button"
                className="edit-card-toggle"
                aria-expanded={expanded}
                aria-controls={`${id}-${i}`}
                onClick={() => onOpen(expanded ? null : i)}
              >
                <span>
                  <strong>{title}</strong>
                  {info.problem ? (
                    <small className="edit-problem">{info.problem}</small>
                  ) : (
                    info.detail && <small>{info.detail}</small>
                  )}
                </span>
                <Icon name={expanded ? "up" : "down"} />
              </button>
            </header>
            {expanded && (
              <div className="edit-card-body" id={`${id}-${i}`}>
                {children(item, (change) =>
                  onChange(items.map((v, n) => (n === i ? { ...v, ...change } : v))),
                )}
                <div className="edit-card-actions">
                  <button type="button" className="btn btn-secondary" disabled={i === 0} onClick={() => move(i, i - 1)}>
                    <Icon name="up" /> Move up
                  </button>
                  <button type="button" className="btn btn-secondary" disabled={i === items.length - 1} onClick={() => move(i, i + 1)}>
                    <Icon name="down" /> Move down
                  </button>
                  <button type="button" className="btn edit-remove" onClick={() => onRemove(i)}>
                    <Icon name="trash" /> Remove {noun}
                  </button>
                </div>
              </div>
            )}
          </article>
        );
      })}
      <button
        type="button"
        className="btn btn-secondary edit-add"
        disabled={items.length >= 30}
        onClick={() => {
          onChange([...items, create()]);
          onOpen(items.length);
        }}
      >
        <Icon name="plus" /> {addLabel}
      </button>
    </div>
  );
}

/** Says that the chosen design does not show a whole section or setting to guests. */
export function Unavailable({ design, children }: { design: string; children?: ReactNode }) {
  return (
    <p className="edit-unavailable-note" role="note">
      <strong>Not available in the {design} design.</strong>{" "}
      {children ??
        "Guests won’t see this. Anything you fill in is kept and appears if you switch to a design that has it."}
    </p>
  );
}
