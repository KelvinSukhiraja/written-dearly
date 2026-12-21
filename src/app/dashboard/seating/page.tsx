import { ArrowIcon } from "@/components/arrow-icon";
import Link from "next/link";
import { GuestSections } from "@/components/dashboard/guest-sections";
import { PageHeader } from "@/components/page-header";

/** Seating plans are on the way. Table names can already be set on each guest. */
export default function SeatingPage() {
  return (
    <div className="space-y-6">
      <PageHeader divider={false} title="Seating" />
      <GuestSections />
      <div className="card empty-state">
        <p className="eyebrow-label">Coming soon</p>
        <h2>A seating plan, drawn table by table</h2>
        <p>
          Soon you’ll be able to arrange your guests around each table and share
          the plan with your venue. Until then, you can note a table on any
          guest from the guest list.
        </p>
        <Link className="btn btn-secondary mt-6" href="/dashboard/guests">
          Back to guest list <ArrowIcon />
        </Link>
      </div>
    </div>
  );
}
