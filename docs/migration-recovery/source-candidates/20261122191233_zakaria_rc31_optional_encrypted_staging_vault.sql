
create table if not exists public.zakaria_encrypted_vaults (
 id uuid primary key default gen_random_uuid(),
 user_id uuid not null references auth.users(id) on delete cascade,
 slot text not null default 'primary' check (slot = 'primary'),
 envelope jsonb not null
   check (
      jsonb_typeof(envelope)='object'
      and envelope->>'kind'='zakaria-ai-local-encrypted-vault'
      and envelope->>'version'='1'
      and envelope->>'cipher'='AES-256-GCM'
      and envelope->>'kdf'='PBKDF2-SHA256'
      and envelope->>'iterations'='310000'
      and (envelope->>'salt') ~ '^[A-Za-z0-9+/]{22}==$'
      and (envelope->>'iv') ~ '^[A-Za-z0-9+/]{16}$'
      and (envelope->>'payload') ~ '^[A-Za-z0-9+/]+={0,2}$'
      and char_length(envelope->>'payload') between 24 and 4000000
      and octet_length(envelope::text) <= 4200000
   ),
 created_at timestamptz not null default now(),
 unique(user_id,slot)
);
alter table public.zakaria_encrypted_vaults enable row level security;
revoke all on public.zakaria_encrypted_vaults from public,anon,authenticated;
grant select, insert, delete on public.zakaria_encrypted_vaults to authenticated;
create policy zakaria_vault_owner_read on public.zakaria_encrypted_vaults
 for select to authenticated using (
 (select auth.uid())=user_id and coalesce((auth.jwt()->>'is_anonymous')::boolean,false)=false
 );
create policy zakaria_vault_owner_insert on public.zakaria_encrypted_vaults
 for insert to authenticated with check (
 (select auth.uid())=user_id and coalesce((auth.jwt()->>'is_anonymous')::boolean,false)=false
 );
create policy zakaria_vault_owner_delete on public.zakaria_encrypted_vaults
 for delete to authenticated using (
 (select auth.uid())=user_id and coalesce((auth.jwt()->>'is_anonymous')::boolean,false)=false
 );
comment on table public.zakaria_encrypted_vaults is 'Independent Zakaria AI staging ONLY. User-owned, insert-once AES-256-GCM envelope, no plaintext data, no automatic overwrites, no trustee approval.';