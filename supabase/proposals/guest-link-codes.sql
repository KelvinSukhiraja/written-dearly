-- LOCAL PROPOSAL ONLY. Requires approval before it runs on the live database.
-- Short personal links: /i/<invitation>/<guest-name>-<code>. Additive: every
-- existing guest gets a code, and the long ?guest= links already sent keep working.
begin;

-- Ten characters from 32, without the lookalikes 0, 1, i and l: about 1,100
-- trillion codes, too many to find one by guessing.
create or replace function invitation_private.new_link_code()
returns text language sql volatile set search_path = '' as $$
  select string_agg(
    substr('23456789abcdefghjkmnopqrstuvwxyz', (get_byte(r.bytes, n) & 31) + 1, 1), '' order by n)
  from (select extensions.gen_random_bytes(10) as bytes) r, generate_series(0, 9) n
$$;
revoke all on function invitation_private.new_link_code() from public;
grant execute on function invitation_private.new_link_code() to authenticated;

alter table public.guests
  add column if not exists link_code text not null default invitation_private.new_link_code();
alter table public.guests drop constraint if exists guests_link_code_valid;
alter table public.guests add constraint guests_link_code_valid
  check (link_code ~ '^[2-9a-hjkm-z]{10}$');
create unique index if not exists guests_link_code_idx on public.guests(link_code);

-- Turns a code into the guest's existing secret, for a live invitation only.
-- Private links, RSVPs and QR passes then work exactly as before.
create or replace function invitation_private.guest_link(p_slug text, p_code text)
returns text language sql stable security definer set search_path = '' as $$
  select g.public_token from public.guests g
  join public.invitations i on i.id = g.invitation_id
  where i.slug = p_slug and i.published and g.link_code = p_code
$$;
revoke all on function invitation_private.guest_link(text, text) from public;
grant execute on function invitation_private.guest_link(text, text) to anon, authenticated;

create or replace function public.guest_link(p_slug text, p_code text)
returns text language sql stable security invoker set search_path = '' as $$
  select invitation_private.guest_link(p_slug, p_code)
$$;
revoke all on function public.guest_link(text, text) from public;
grant execute on function public.guest_link(text, text) to anon, authenticated;

notify pgrst, 'reload schema';
commit;
