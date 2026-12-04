import { headers } from "next/headers";
import { PageHeader } from "@/components/page-header";
import { SignOut } from "@/components/dashboard/sidebar";
import { SettingsForm } from "@/components/dashboard/settings-form";
import { requireInvitation } from "@/lib/dashboard/session";

export default async function SettingsPage() {
  const { profile, invitation } = await requireInvitation();
  const headerList = await headers();
  const host = headerList.get("x-forwarded-host") ?? headerList.get("host");
  const protocol = headerList.get("x-forwarded-proto") ?? "http";
  const publicUrl = host
    ? `${protocol}://${host}/i/${invitation.slug}`
    : `/i/${invitation.slug}`;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Settings"
        description="Your account details and the address of your invitation."
      />
      <SettingsForm
        profile={profile}
        invitation={invitation}
        publicUrl={publicUrl}
      />
      {/* On larger screens this sits in the sidebar. */}
      <SignOut className="-ml-4 lg:hidden" />
    </div>
  );
}
