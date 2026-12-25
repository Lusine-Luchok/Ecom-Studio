alter table public.academy_gift_cards alter column gift_code set default ('ECOM-' || upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 10)));
