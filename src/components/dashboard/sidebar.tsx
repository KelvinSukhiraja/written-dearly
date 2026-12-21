"use client";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { useFormStatus } from "react-dom";
import { usePathname } from "next/navigation";
import { signOut } from "@/app/dashboard/actions";
import { switchInvitation } from "@/app/dashboard/invitations-actions";
import { BrandLogo } from "@/components/brand";
import { editorialItalic, editorialSerif } from "@/lib/fonts";
import s from "./sidebar.module.css";

/** `also` lists other addresses that belong to the same section. */
const items = [
  { href: "/dashboard", label: "Home", icon: "home", also: [] },
  { href: "/dashboard/invitation", label: "Invitation", icon: "letter", also: ["/dashboard/invitation/", "/dashboard/preview"] },
  { href: "/dashboard/guests", label: "Guests", icon: "guests", also: ["/dashboard/seating", "/dashboard/messages", "/dashboard/emails"] },
  { href: "/dashboard/check-in", label: "Check-in", icon: "scan", also: [] },
  { href: "/dashboard/settings", label: "Settings", icon: "settings", also: [] },
] as const;

const icons = {
  home: <path d="M4 10.5 12 4l8 6.5V20H4ZM9.5 20v-4.5a2.5 2.5 0 0 1 5 0V20" />,
  letter: <path d="M3.5 5.5h17v13h-17ZM3.5 6.5 12 13l8.5-6.5" />,
  guests: <path d="M9 11.5a3.25 3.25 0 1 0 0-6.5 3.25 3.25 0 0 0 0 6.5ZM3 19.5c0-3.3 2.5-5.5 6-5.5s6 2.2 6 5.5M16 5.3a3.1 3.1 0 0 1 0 5.9M17.5 14.4c2.2.7 3.5 2.6 3.5 5.1" />,
  scan: <path d="M4 8.5V4h4.5M15.5 4H20v4.5M20 15.5V20h-4.5M8.5 20H4v-4.5M8.2 12.3l2.6 2.6 5-5.4" />,
  settings: <path d="M4 8h8M17 8h3M4 16h3M12 16h8M14.5 10.5a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5ZM9.5 18.5a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5Z" />,
  leave: <path d="M13 4H5v16h8M10 12h10M16.5 8.5 20 12l-3.5 3.5" />,
};

function Icon({ name }: { name: keyof typeof icons }) {
  return (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      {icons[name]}
    </svg>
  );
}

function Navigation({ className, checkin }: { className: string; checkin: boolean }) {
  const path = usePathname();
  return (
    <nav aria-label="Main navigation" className={className}>
      {items.filter((item) => checkin || item.href !== "/dashboard/check-in").map(({ href, label, icon, also }) => (
        <Link
          key={href}
          href={href}
          aria-current={path === href ? "page" : also.some((start) => path.startsWith(start)) ? "true" : undefined}
        >
          <Icon name={icon} />
          <span>{label}</span>
        </Link>
      ))}
    </nav>
  );
}

/** Small and faded: for the couple's own reference, easy to overlook. */
export function BuildLabel({ build, className }: { build: string; className?: string }) {
  return <p className={`${s.build} ${className ?? ""}`}>{build}</p>;
}

export function SignOut({ className }: { className?: string }) {
  return (
    <form action={signOut} className={`${s.signOut} ${className ?? ""}`}>
      <button><Icon name="leave" /> Sign out</button>
    </form>
  );
}

/** The couple's names and wedding date, set in the editorial serif. */
function Couple({ names, date }: { names: string[]; date?: string | null }) {
  const day = date
    ? new Date(`${date.slice(0, 10)}T00:00:00Z`).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" })
    : null;
  return (
    <div className={s.couple}>
      <p>
        {names.map((name, i) => (
          <span key={i}>{i > 0 && <i>&amp; </i>}{name}</span>
        ))}
      </p>
      {day && <small>{day}</small>}
    </div>
  );
}

export type SwitcherInvitation = { id: string; label: string; published: boolean };

function SwitchItem({ invitation }: { invitation: SwitcherInvitation }) {
  const { pending } = useFormStatus();
  return (
    <button role="menuitem" className={s.switchItem} disabled={pending}>
      <span className={s.switchDot} data-live={invitation.published || undefined} aria-hidden="true" />
      <span className={s.switchLabel}>{invitation.label}</span>
      <small>{pending ? "Opening…" : invitation.published ? "Live" : "Private"}</small>
    </button>
  );
}

/**
 * The open invitation, as a control that always looks like one: its name with
 * a ▾, opening a menu of the couple's invitations, New and Manage.
 */
function Switcher({
  invitations,
  currentId,
  compact = false,
  className,
}: {
  invitations: SwitcherInvitation[];
  currentId: string;
  compact?: boolean;
  className?: string;
}) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const path = usePathname();
  const current = invitations.find((i) => i.id === currentId) ?? invitations[0];
  // eslint-disable-next-line react-hooks/set-state-in-effect -- close when the page changes
  useEffect(() => setOpen(false), [path]);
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
  return (
    <div ref={ref} className={`${s.switcher} ${compact ? s.switcherCompact : ""} ${className ?? ""}`}>
      <button
        type="button"
        className={s.switchButton}
        aria-haspopup="menu"
        aria-expanded={open}
        onClick={() => setOpen((v) => !v)}
      >
        <span className={s.switchText}>
          {!compact && <small>Invitation</small>}
          <span>{current?.label ?? "Wedding invitation"}</span>
        </span>
        <svg className={s.chevron} viewBox="0 0 20 20" aria-hidden="true">
          <path d="M5.5 8 10 12.5 14.5 8" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </button>
      {open && (
        <div className={s.switchMenu} role="menu" aria-label="Your invitations">
          <span className={s.switchHeading}>Your invitations</span>
          {invitations.map((invitation) =>
            invitation.id === current?.id ? (
              <div key={invitation.id} className={`${s.switchItem} ${s.switchCurrent}`} aria-current="true">
                <span className={s.switchDot} data-live={invitation.published || undefined} aria-hidden="true" />
                <span className={s.switchLabel}>{invitation.label}</span>
                <small>Open ✓</small>
              </div>
            ) : (
              <form key={invitation.id} action={switchInvitation}>
                <input type="hidden" name="id" value={invitation.id} />
                <SwitchItem invitation={invitation} />
              </form>
            ),
          )}
          <hr />
          <Link role="menuitem" className={s.switchLink} href="/dashboard/invitations?new=1">
            + New invitation
          </Link>
          <Link role="menuitem" className={s.switchLink} href="/dashboard/invitations">
            Manage invitations
          </Link>
        </div>
      )}
    </div>
  );
}

export function Sidebar({
  names,
  date,
  checkin = true,
  label = "Wedding invitation",
  invitations,
  currentId = "",
  build,
}: {
  names: string[];
  date?: string | null;
  checkin?: boolean;
  label?: string;
  /** The couple's invitations, for the switcher. */
  invitations?: SwitcherInvitation[];
  currentId?: string;
  /** Which deployment this is, in small faded type under Sign out. */
  build?: string;
}) {
  const fonts = `${editorialSerif.variable} ${editorialItalic.variable}`;
  const list = invitations?.length ? invitations : [{ id: currentId, label, published: false }];
  return (
    <>
      <a href="#workspace-content" className={s.skip}>Skip to content</a>
      <header className={`${fonts} ${s.top}`}>
        <Link href="/dashboard" className={s.brand} aria-label="Written Dearly home"><BrandLogo /></Link>
        <div className={s.topText}>
          <p>{names.join(" & ")}</p>
          <Switcher invitations={list} currentId={currentId} compact />
        </div>
      </header>
      <Navigation className={s.tabbar} checkin={checkin} />
      <aside className={`${fonts} ${s.sidebar}`}>
        <Link href="/dashboard" className={s.brand} aria-label="Written Dearly home"><BrandLogo /></Link>
        <Couple names={names} date={date} />
        <Switcher invitations={list} currentId={currentId} />
        <Navigation className={s.list} checkin={checkin} />
        <SignOut className={s.foot} />
        {build && <BuildLabel build={build} />}
      </aside>
    </>
  );
}
