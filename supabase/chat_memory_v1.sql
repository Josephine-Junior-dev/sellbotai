-- TruckParts AI persistent multi-turn conversations. Additive migration.
alter table public.sb_ai_conversations
  add column if not exists conversation_id uuid;
update public.sb_ai_conversations
set conversation_id = id
where conversation_id is null;
alter table public.sb_ai_conversations
  alter column conversation_id set default gen_random_uuid();
create index if not exists sb_ai_conversations_thread_idx
  on public.sb_ai_conversations(user_id, conversation_id, created_at);
grant select, insert on public.sb_ai_conversations to authenticated;
