import type { RsvpStatus } from "@/lib/supabase/types";

const LABELS: Record<RsvpStatus, string> = {
  pending: "Awaiting reply",
  attending: "Attending",
  declined: "Can’t attend",
};

export function StatusBadge({ status }: { status: RsvpStatus }) {
  return (
    <span className={`guest-status-badge guest-status-${status}`}>
      {LABELS[status]}
    </span>
  );
}
