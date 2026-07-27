-- Allow the fire-vote RPC to be called with the public anon key.
--
-- The serverless /api/vote endpoint (service_role) remains the preferred path
-- because it derives the voter identity server-side. But that endpoint needs
-- SUPABASE_SERVICE_ROLE_KEY and VOTE_HASH_SECRET to be configured. When only
-- the public VITE_SUPABASE_URL / VITE_SUPABASE_ANON_KEY are set, the client
-- falls back to calling this RPC directly, so voting still works.
--
-- Safety: the function is SECURITY DEFINER and only ever inserts into
-- fire_vote_events / fire_votes, deduping on (player_id, voter_hash, vote_day).
-- It cannot read or mutate anything else, so exposing it to anon is limited to
-- incrementing public fire counters.

grant execute on function public.cast_fire_vote(text, text) to anon, authenticated;
