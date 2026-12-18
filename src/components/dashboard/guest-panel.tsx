"use client";
import type { ReactNode } from "react";
import { Dialog } from "@/components/ui/dialog";
import s from "./guest-panel.module.css";

export type GuestPanelTab = "send" | "details";

/**
 * One place for everything about a guest: a full-height panel from the side
 * (full screen on phones), titled with their name, with Send invitation and
 * Details as tabs. "Send invite" and "Details" in the list open the same panel.
 */
export function GuestPanel({
  title,
  meta,
  status,
  tab,
  onTab,
  onClose,
  children,
}: {
  title: string;
  /** One line under the name: side, places, number. */
  meta?: ReactNode;
  /** Pills: sent/opened and reply. */
  status?: ReactNode;
  /** Leave out for a new guest, which has only details. */
  tab?: GuestPanelTab;
  onTab?: (tab: GuestPanelTab) => void;
  onClose: () => void;
  children: ReactNode;
}) {
  return (
    <Dialog title={title} onClose={onClose} className="guest-sheet">
      <div className={s.body}>
        {(meta || status) && (
          <div className={s.summary}>
            {meta && <p className={s.meta}>{meta}</p>}
            {status && <div className={s.status}>{status}</div>}
          </div>
        )}
        {tab && onTab && (
          <div className={s.tabs} role="tablist" aria-label="Guest">
            {(
              [
                ["send", "Send invitation"],
                ["details", "Details"],
              ] as const
            ).map(([id, label]) => (
              <button
                key={id}
                type="button"
                role="tab"
                aria-selected={tab === id}
                className={s.tab}
                onClick={() => onTab(id)}
              >
                {label}
              </button>
            ))}
          </div>
        )}
        <div className={s.content} role={tab ? "tabpanel" : undefined}>
          {children}
        </div>
      </div>
    </Dialog>
  );
}
