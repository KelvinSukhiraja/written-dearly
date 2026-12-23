// Runs the short-link database change on a throwaway local database.
import { PGlite } from "@electric-sql/pglite";
import { readFile } from "node:fs/promises";
import assert from "node:assert/strict";
const db = new PGlite();
const q = async (sql, params) => (await db.query(sql, params)).rows;
try {
  await db.exec(`
create role anon; create role authenticated;
create schema auth; create schema extensions;
create table auth.users(id uuid primary key,email text,raw_user_meta_data jsonb default '{}');
create function auth.uid() returns uuid language sql stable as $$select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid$$;
grant usage on schema auth,extensions to anon,authenticated; grant execute on function auth.uid() to anon,authenticated;
create function extensions.gen_random_bytes(n integer) returns bytea language sql volatile as $$select decode(replace(gen_random_uuid()::text,'-','')||replace(gen_random_uuid()::text,'-',''),'hex')$$;
`);
  await db.exec(await readFile("supabase/schema.sql", "utf8"));
  const owner = "00000000-0000-4000-8000-000000000001";
  const live = "00000000-0000-4000-8000-000000000003";
  const draft = "00000000-0000-4000-8000-000000000005";
  await db.exec(`
insert into auth.users(id,email) values('${owner}','owner@example.invalid');
insert into public.invitations(id,user_id,slug,template_id,published) select '${live}','${owner}','live-one',id,true from public.templates limit 1;
insert into public.invitations(id,user_id,slug,template_id,published) select '${draft}','${owner}','draft-one',id,false from public.templates limit 1;
insert into public.guests(id,invitation_id,name,side,invited_count) select gen_random_uuid(),'${live}','Guest '||n,'both',2 from generate_series(1,200) n;
insert into public.guests(id,invitation_id,name,side,invited_count) values(gen_random_uuid(),'${draft}','Draft guest','bride',2);
`);
  await db.exec(await readFile("supabase/guest_workflow.proposal.sql", "utf8"));
  const before = await q("select id,name,public_token from public.guests order by id");
  const change = await readFile("supabase/proposals/guest-link-codes.sql", "utf8");
  await db.exec(change);
  const codes = await q("select id,link_code from public.guests order by id");
  assert.deepEqual(await q("select id,name,public_token from public.guests order by id"), before);
  assert.equal(new Set(codes.map((g) => g.link_code)).size, 201);
  assert.ok(codes.every((g) => /^[2-9a-hjkm-z]{10}$/.test(g.link_code)));
  // Running it twice keeps every code.
  await db.exec(change);
  assert.deepEqual(await q("select id,link_code from public.guests order by id"), codes);

  const [guest] = await q("select link_code,public_token from public.guests where invitation_id=$1 limit 1", [live]);
  const [hidden] = await q("select link_code from public.guests where invitation_id=$1", [draft]);
  const open = async (slug, code) => (await q("select public.guest_link($1,$2) as token", [slug, code]))[0].token;
  await db.exec("grant usage on schema public to anon,authenticated; set role anon");
  assert.equal(await open("live-one", guest.link_code), guest.public_token);
  assert.equal(await open("live-one", "2222222222"), null);
  assert.equal(await open("live-one", "guest-1"), null);
  assert.equal(await open("live-one", null), null);
  assert.equal(await open("draft-one", guest.link_code), null);
  assert.equal(await open("draft-one", hidden.link_code), null);
  assert.equal(await open("live-one", hidden.link_code), null);
  await assert.rejects(q("select link_code from public.guests"), /permission denied/);
  await assert.rejects(q("select invitation_private.new_link_code()"), /permission denied/);

  // The couple adding a guest gets a code without doing anything.
  await db.exec(`reset role; grant select on public.invitations to authenticated; grant select,insert,update on public.guests to authenticated; set role authenticated; select set_config('request.jwt.claim.sub','${owner}',false)`);
  const [added] = await q("insert into public.guests(id,invitation_id,name,side,invited_count) values(gen_random_uuid(),$1,'New guest','groom',1) returning link_code", [live]);
  assert.match(added.link_code, /^[2-9a-hjkm-z]{10}$/);
  await assert.rejects(q("update public.guests set link_code='short'"), /guests_link_code_valid/);
  console.log("Short guest links: all database checks pass");
} finally {
  await db.close();
}
