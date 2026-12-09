import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/env";

function getSafeRedirectPath(next: string | null) {
  if (!next || !next.startsWith("/") || next.startsWith("//")) {
    return "/dashboard";
  }

  return next;
}

export async function GET(request: Request) {
  const { searchParams, origin } = new URL(request.url);
  const code = searchParams.get("code");
  const next = getSafeRedirectPath(searchParams.get("next"));

  if (!isSupabaseConfigured() || !code) {
    return NextResponse.redirect(
      next === "/reset-password" ? `${origin}/forgot-password?error=expired` : `${origin}/login?error=auth`,
    );
  }

  const supabase = await createClient();
  const { error } = await supabase.auth.exchangeCodeForSession(code);

  if (error) {
    // A reset link that no longer works goes back to the reset form with an explanation.
    return NextResponse.redirect(
      next === "/reset-password" ? `${origin}/forgot-password?error=expired` : `${origin}/login?error=auth`,
    );
  }

  return NextResponse.redirect(`${origin}${next}`);
}
