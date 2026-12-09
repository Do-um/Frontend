-- Expand step: members can reserve through the RPC while the old direct insert path still works.
grant execute on function public.create_rental(bigint, integer, date, date, text) to authenticated;
