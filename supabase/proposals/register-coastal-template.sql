-- Applied live on 22 October 2026 with explicit user approval.
-- No changes to existing invitations or their selected template.
insert into public.templates (name, component_key, thumbnail_url, is_active)
values ('Coastal', 'coastal', '/invitation-art/coastal/cover.png', true)
on conflict (component_key) do nothing;
