import type { Metadata } from "next";
import { AuthShell } from "@/components/auth/auth-shell";
import { NewPasswordForm } from "@/components/auth/password-reset";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Choose a new password · Written Dearly" };

/** Reached from the reset email, after /auth/callback has signed the person in. */
export default async function ResetPasswordPage() {
  const supabase = await createClient();
  const { data } = await supabase.auth.getUser();
  return (
    <AuthShell>
      <NewPasswordForm email={data.user?.email ?? null} />
    </AuthShell>
  );
}
