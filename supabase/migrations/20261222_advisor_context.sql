-- Cipher: remember what the member's profile said when the conversation started (current role, experience, target role,
-- certs), so every turn and the final plan are grounded in it. Written by the career-advisor edge function.
alter table public.advisor_sessions add column if not exists context jsonb;
