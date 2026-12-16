-- Approved by the owner on 17 December 2026 ("you can do it all now including C").
-- Records when each guest first opens their personal link, so the guest list can
-- show Sent → Opened → Replied. Additive: one nullable column and one function.
-- The guest page calls it from the browser after the page loads, so link
-- previews (which don't run scripts) never count as an open.
begin;

alter table public.guests
  add column if not exists opened_at timestamptz;

-- Sets opened_at the first time; later calls change nothing. Needs the guest's
-- secret link token and a published invitation. Returns nothing either way, so
-- it reveals nothing about which links exist.
create or replace function invitation_private.guest_opened(p_slug text, p_token text)
returns void language plpgsql security definer set search_path = '' as $$
begin
  if p_token is null or p_token !~ '^[0-9a-f]{64}$' then return; end if;
  update public.guests g
     set opened_at = now()
    from public.invitations i
   where i.slug = p_slug
     and i.published
     and g.invitation_id = i.id
     and g.public_token = p_token
     and g.opened_at is null;
end $$;
revoke all on function invitation_private.guest_opened(text, text) from public;
grant execute on function invitation_private.guest_opened(text, text) to anon, authenticated;

create or replace function public.guest_opened(p_slug text, p_token text)
returns void language sql security invoker set search_path = '' as $$
  select invitation_private.guest_opened(p_slug, p_token)
$$;
revoke all on function public.guest_opened(text, text) from public;
grant execute on function public.guest_opened(text, text) to anon, authenticated;

-- Owners read opened_at through the existing guests_select_owner policy.
notify pgrst, 'reload schema';
commit;
