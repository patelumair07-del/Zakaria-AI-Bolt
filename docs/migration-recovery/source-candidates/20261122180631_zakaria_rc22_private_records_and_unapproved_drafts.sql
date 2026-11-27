create table if not exists public.zakaria_personal_records (
 id uuid primary key default gen_random_uuid(),
 user_id uuid not null references auth.users(id) on delete cascade,
 record_key text not null check (record_key in ('zakaria_revision_session_v1_hifz','zakaria_revision_session_v1_alim','zakaria_revision_session_v1_sanatayn','zakaria_revision_session_v1_naazirah','zakaria_revision_session_v1_arabic','zakaria_dawah_prep_v1')),
 payload jsonb not null check (jsonb_typeof(payload)='object' and (payload->>'version')='1' and octet_length(payload::text) <= 30000),
 created_at timestamptz not null default now(),
 unique (user_id,record_key)
);
alter table public.zakaria_personal_records enable row level security;
revoke all on public.zakaria_personal_records from public,anon,authenticated;
grant select,insert,delete on public.zakaria_personal_records to authenticated;
create policy zakaria_owner_read on public.zakaria_personal_records for select to authenticated
 using ((select auth.uid())=user_id and coalesce((auth.jwt()->>'is_anonymous')::boolean,false)=false);
create policy zakaria_owner_insert on public.zakaria_personal_records for insert to authenticated
 with check ((select auth.uid())=user_id and coalesce((auth.jwt()->>'is_anonymous')::boolean,false)=false);
create policy zakaria_owner_delete on public.zakaria_personal_records for delete to authenticated
 using ((select auth.uid())=user_id and coalesce((auth.jwt()->>'is_anonymous')::boolean,false)=false);

create table if not exists public.zakaria_review_drafts (
 id uuid primary key default gen_random_uuid(),
 user_id uuid not null references auth.users(id) on delete cascade,
 category text not null check (category in ('community','learning','volunteer')),
 title text not null check (char_length(title) between 5 and 90),
 body text not null check (char_length(body) between 20 and 1400),
 source_url text not null default '' check (char_length(source_url)<=350),
 approval_state text not null default 'not_requested' check(approval_state='not_requested'),
 publication_state text not null default 'not_published' check(publication_state='not_published'),
 mosque_authorisation text not null default 'not_confirmed' check(mosque_authorisation='not_confirmed'),
 created_at timestamptz not null default now()
);
alter table public.zakaria_review_drafts enable row level security;
revoke all on public.zakaria_review_drafts from public,anon,authenticated;
grant select,insert,delete on public.zakaria_review_drafts to authenticated;
create policy zakaria_draft_owner_read on public.zakaria_review_drafts for select to authenticated
 using ((select auth.uid())=user_id and coalesce((auth.jwt()->>'is_anonymous')::boolean,false)=false);
create policy zakaria_draft_owner_insert on public.zakaria_review_drafts for insert to authenticated
 with check ((select auth.uid())=user_id and approval_state='not_requested' and publication_state='not_published' and mosque_authorisation='not_confirmed' and coalesce((auth.jwt()->>'is_anonymous')::boolean,false)=false);
create policy zakaria_draft_owner_delete on public.zakaria_review_drafts for delete to authenticated
 using ((select auth.uid())=user_id and coalesce((auth.jwt()->>'is_anonymous')::boolean,false)=false);
comment on table public.zakaria_review_drafts is 'Independent prototype. Drafts only. No authority to approve or publish Zakaria Masjid notices.';
