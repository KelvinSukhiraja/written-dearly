import type { SupabaseClient } from "@supabase/supabase-js";

/** Remembers this browser for private invitations. The database keeps only its hash. */
export const DEVICE_COOKIE = "wd_device";
export const DEVICE_PATTERN = /^[a-f0-9]{64}$/;

export type DeviceAccess = "open" | "allowed" | "unclaimed" | "full";

/**
 * Whether this browser may open a guest's link. A place is only taken when
 * `claim` is true, which happens after the guest taps "Open my invitation".
 * Before the database update, every link stays open as it was.
 */
export async function deviceAccess(
  supabase: SupabaseClient,
  slug: string,
  token: string,
  device: string | undefined,
  claim = false,
): Promise<DeviceAccess | null> {
  const { data, error } = await supabase.rpc("invitation_device", {
    p_slug: slug,
    p_token: token,
    p_device: device && DEVICE_PATTERN.test(device) ? device : null,
    p_claim: claim,
  });
  if (error) {
    if (["PGRST202", "42883"].includes(error.code)) return "open";
    throw new Error("Private invitations are temporarily unavailable.");
  }
  return ["open", "allowed", "unclaimed", "full"].includes(data)
    ? (data as DeviceAccess)
    : null;
}

export const canOpen = (access: DeviceAccess | null) =>
  access === "open" || access === "allowed";
