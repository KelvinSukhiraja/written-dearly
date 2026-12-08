-- LOCAL PROPOSAL ONLY. Requires the owner's approval before it is applied live.
-- Private invitations: a guest's personal link opens on at most one device per
-- person invited. Additive: existing links stay open (private_link defaults to false).
begin;

alter table public.guests
  add column if not exists private_link boolean not null default false,
  -- SHA-256 of each device's secret. The secret itself only lives in the guest's browser.
  add column if not exists device_keys text[] not null default '{}';
alter table public.guests drop constraint if exists guests_device_keys_valid;
alter table public.guests add constraint guests_device_keys_valid
  check (cardinality(device_keys) <= 100) not valid;

-- Returns one of:
--   'open'      the link is not private
--   'allowed'   this device has opened the link before (or has just claimed a place)
--   'unclaimed' a place is free, but p_claim was false
--   'full'      every place is taken by other devices
--   null        the link or invitation does not exist
-- Only a deliberate tap claims a place (p_claim), so link previews never do.
create or replace function invitation_private.invitation_device(
  p_slug text, p_token text, p_device text, p_claim boolean
) returns text language plpgsql security definer set search_path = '' as $$
declare i public.invitations; g public.guests; key text;
begin
  if p_token is null or p_token !~ '^[0-9a-f]{64}$' then return null; end if;
  if p_device is not null and p_device !~ '^[0-9a-f]{64}$' then return null; end if;
  select * into i from public.invitations where slug = p_slug and published;
  if not found then return null; end if;
  select * into g from public.guests where invitation_id = i.id and public_token = p_token for update;
  if not found then return null; end if;
  if not g.private_link then return 'open'; end if;
  if p_device is not null then
    key := encode(extensions.digest(p_device, 'sha256'), 'hex');
    if key = any(g.device_keys) then return 'allowed'; end if;
  end if;
  if cardinality(g.device_keys) >= g.invited_count then return 'full'; end if;
  if not coalesce(p_claim, false) or key is null then return 'unclaimed'; end if;
  update public.guests set device_keys = array_append(device_keys, key) where id = g.id;
  return 'allowed';
end $$;
revoke all on function invitation_private.invitation_device(text, text, text, boolean) from public;
grant execute on function invitation_private.invitation_device(text, text, text, boolean) to anon, authenticated;

create or replace function public.invitation_device(
  p_slug text, p_token text, p_device text, p_claim boolean
) returns text language sql security invoker set search_path = '' as $$
  select invitation_private.invitation_device(p_slug, p_token, p_device, p_claim)
$$;
revoke all on function public.invitation_device(text, text, text, boolean) from public;
grant execute on function public.invitation_device(text, text, text, boolean) to anon, authenticated;

-- Owners switch private_link and clear device_keys (Unlock) through the existing
-- guests_update_owner policy; no new grant is needed.
notify pgrst, 'reload schema';
commit;
