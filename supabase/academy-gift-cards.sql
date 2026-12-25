-- Applied migration: academy_gift_cards
create table public.academy_gift_cards (
 id uuid primary key default gen_random_uuid(),
 token uuid unique not null default gen_random_uuid(),
 gift_code text unique not null default ('ECOM-' || upper(replace(gen_random_uuid()::text,'-',''))),
 recipient text not null check (char_length(recipient) between 1 and 120),
 sender text not null check (char_length(sender) between 1 and 120),
 greeting text not null default '' check(char_length(greeting)<=1000),
 course text not null check(course in ('group','individual','workshop')),
 amount_amd integer not null check(amount_amd>=0),
 valid_until date,
 status text not null default 'active' check(status in ('active','redeemed','cancelled')),
 is_test boolean not null default false,
 created_at timestamptz not null default now(),
 redeemed_at timestamptz,
 check ((status='redeemed')=(redeemed_at is not null))
);
alter table public.academy_gift_cards enable row level security;
revoke all on public.academy_gift_cards from public, anon, authenticated;
grant select, insert, update on public.academy_gift_cards to authenticated;
grant select (recipient,sender,greeting,course,gift_code,valid_until,status,is_test) on public.academy_gift_cards to anon;
create policy gift_admin_read on public.academy_gift_cards for select to authenticated using ((select academy_private.is_admin()));
create policy gift_admin_insert on public.academy_gift_cards for insert to authenticated with check ((select academy_private.is_admin()));
create policy gift_admin_update on public.academy_gift_cards for update to authenticated using ((select academy_private.is_admin())) with check ((select academy_private.is_admin()));
create policy gift_recipient_read on public.academy_gift_cards for select to anon using (
 (select coalesce(current_setting('request.headers',true),'{}')::jsonb->>'x-client-info') = 'ecom-gift/' || token::text
);
