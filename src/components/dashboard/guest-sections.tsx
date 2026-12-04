"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import s from "./sidebar.module.css";

const sections = [
  ["/dashboard/guests", "Guest list"],
  ["/dashboard/seating", "Seating"],
  ["/dashboard/messages", "Messages"],
  ["/dashboard/emails", "Email"],
] as const;

/** Everything about guests lives together, one tab each. */
export function GuestSections() {
  const path = usePathname();
  return (
    <nav aria-label="Guests" className={s.sections}>
      {sections.map(([href, label]) => (
        <Link key={href} href={href} aria-current={path === href ? "page" : undefined}>{label}</Link>
      ))}
    </nav>
  );
}
