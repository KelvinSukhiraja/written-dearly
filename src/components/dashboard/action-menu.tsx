"use client";

import { useEffect, useRef, useState } from "react";
import s from "./action-menu.module.css";

export type MenuIcon = "message" | "import" | "copy" | "events" | "remove" | "edit" | "person" | "plus";

export type ActionMenuItem = {
  label: string;
  /** A short line under the label saying what it does. */
  hint?: string;
  icon?: MenuIcon;
  onSelect: () => void;
  /** Destructive: shown last, in red, after a divider. */
  danger?: boolean;
};

const PATHS: Record<MenuIcon, string> = {
  message: "M4 5.5A1.5 1.5 0 0 1 5.5 4h13A1.5 1.5 0 0 1 20 5.5v9a1.5 1.5 0 0 1-1.5 1.5H9l-4 3.5V16H5.5A1.5 1.5 0 0 1 4 14.5z M8 8.5h8 M8 11.5h5",
  import: "M12 4v10 M8 10l4 4 4-4 M5 16v2.5A1.5 1.5 0 0 0 6.5 20h11a1.5 1.5 0 0 0 1.5-1.5V16",
  copy: "M9 9h9.5A1.5 1.5 0 0 1 20 10.5v8a1.5 1.5 0 0 1-1.5 1.5h-8A1.5 1.5 0 0 1 9 18.5z M15 9V5.5A1.5 1.5 0 0 0 13.5 4h-8A1.5 1.5 0 0 0 4 5.5v8A1.5 1.5 0 0 0 5.5 15H9",
  events: "M5.5 5h13A1.5 1.5 0 0 1 20 6.5v12a1.5 1.5 0 0 1-1.5 1.5h-13A1.5 1.5 0 0 1 4 18.5v-12A1.5 1.5 0 0 1 5.5 5z M4 10h16 M8 3v4 M16 3v4 M9 14.5l2 2 4-4",
  remove: "M5 7h14 M10 4h4 M7 7l.8 11.6A1.5 1.5 0 0 0 9.3 20h5.4a1.5 1.5 0 0 0 1.5-1.4L17 7 M10 11v5 M14 11v5",
  person: "M12 11.5a3.75 3.75 0 1 0 0-7.5 3.75 3.75 0 0 0 0 7.5z M4.5 20a7.5 7.5 0 0 1 15 0",
  plus: "M12 5v14 M5 12h14",
  edit: "M5 19h3.5L18.2 9.3a1.7 1.7 0 0 0 0-2.5l-1-1a1.7 1.7 0 0 0-2.5 0L5 15.5z M13.5 7l3.5 3.5",
};

export function MenuGlyph({ name, className }: { name: MenuIcon; className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d={PATHS[name]} />
    </svg>
  );
}

/** One button for a few ways of doing the same thing, such as adding guests. */
export function ActionMenu({
  items,
  label,
  icon,
  primary = false,
  disabled = false,
  align = "end",
}: {
  items: ActionMenuItem[];
  label: string;
  icon?: MenuIcon;
  primary?: boolean;
  disabled?: boolean;
  align?: "start" | "end";
}) {
  const [open, setOpen] = useState(false);
  // Opens toward the side with room, so it never runs off a phone screen.
  const [side, setSide] = useState(align);
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const close = (e: Event) => {
      if (e instanceof KeyboardEvent && e.key !== "Escape") return;
      if (e instanceof MouseEvent && ref.current?.contains(e.target as Node)) return;
      setOpen(false);
    };
    document.addEventListener("mousedown", close);
    document.addEventListener("keydown", close);
    return () => {
      document.removeEventListener("mousedown", close);
      document.removeEventListener("keydown", close);
    };
  }, [open]);
  if (!items.length) return null;
  const safe = items.filter((i) => !i.danger);
  const risky = items.filter((i) => i.danger);
  const row = (item: ActionMenuItem) => (
    <button
      key={item.label}
      type="button"
      role="menuitem"
      className={item.danger ? s.danger : undefined}
      onClick={() => {
        setOpen(false);
        item.onSelect();
      }}
    >
      {item.icon && <MenuGlyph name={item.icon} className={s.icon} />}
      <span className={s.text}>
        <span className={s.label}>{item.label}</span>
        {item.hint && <small>{item.hint}</small>}
      </span>
    </button>
  );
  return (
    <div className={s.more} ref={ref}>
      <button
        type="button"
        className={`btn ${primary ? "btn-primary" : "btn-secondary"} ${s.trigger}`}
        aria-haspopup="menu"
        aria-expanded={open}
        disabled={disabled}
        onClick={() => {
          const box = ref.current?.getBoundingClientRect();
          if (box) {
            const roomRight = window.innerWidth - box.left;
            setSide(align === "end" ? (box.right < 320 && roomRight > box.right ? "start" : "end") : roomRight < 320 && box.right > roomRight ? "end" : "start");
          }
          setOpen((v) => !v);
        }}
      >
        {icon && <MenuGlyph name={icon} className={s.lead} />}
        {label}
        <svg className={s.chevron} viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="m6 8 4 4 4-4" />
        </svg>
      </button>
      {open && (
        <div className={s.menu} role="menu" data-align={side}>
          {safe.map(row)}
          {safe.length > 0 && risky.length > 0 && <hr className={s.divider} />}
          {risky.map(row)}
        </div>
      )}
    </div>
  );
}
