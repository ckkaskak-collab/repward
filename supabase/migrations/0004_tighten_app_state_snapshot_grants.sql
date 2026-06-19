revoke all on public.app_state_snapshots from anon;
revoke all on public.app_state_snapshots from authenticated;

grant select, insert, update, delete on public.app_state_snapshots to authenticated;
