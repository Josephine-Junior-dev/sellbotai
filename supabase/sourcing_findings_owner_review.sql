-- TruckParts AI: allow the owner/admin to update candidate verification states.
-- Run after create_sourcing_findings.sql in Supabase SQL Editor.
drop policy if exists sb_sourcing_findings_admin_update on public.sb_sourcing_findings;
create policy sb_sourcing_findings_admin_update
  on public.sb_sourcing_findings
  for update to authenticated
  using (coalesce(auth.jwt()->'app_metadata'->>'role' = 'admin', false))
  with check (coalesce(auth.jwt()->'app_metadata'->>'role' = 'admin', false));

grant update on public.sb_sourcing_findings to authenticated;
