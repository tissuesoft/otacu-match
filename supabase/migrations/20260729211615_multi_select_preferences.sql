-- Multi-select preferences: openness / chat modes arrays, remove purpose max=2

alter table public.profiles
  add column if not exists taste_opennesses text[] not null default array['balanced']::text[],
  add column if not exists chat_modes text[] not null default array['one_to_one','group']::text[];

do $$
begin
  if exists (
    select 1 from information_schema.columns
    where table_schema = 'public' and table_name = 'profiles' and column_name = 'taste_openness'
  ) then
    update public.profiles
    set taste_opennesses = array[taste_openness]
    where taste_openness is not null;
  end if;

  if exists (
    select 1 from information_schema.columns
    where table_schema = 'public' and table_name = 'profiles' and column_name = 'chat_mode'
  ) then
    update public.profiles
    set chat_modes = case
      when chat_mode = 'both' then array['one_to_one','group']::text[]
      when chat_mode = 'group' then array['group']::text[]
      when chat_mode = 'one_to_one' then array['one_to_one']::text[]
      else array['one_to_one','group']::text[]
    end;
  end if;
end $$;

alter table public.profiles drop constraint if exists meeting_purposes_max;
alter table public.profiles drop column if exists taste_openness;
alter table public.profiles drop column if exists chat_mode;

alter table public.profiles drop constraint if exists taste_opennesses_valid;
alter table public.profiles drop constraint if exists taste_opennesses_nonempty;
alter table public.profiles drop constraint if exists chat_modes_valid;
alter table public.profiles drop constraint if exists chat_modes_nonempty;

alter table public.profiles
  add constraint taste_opennesses_valid
    check (taste_opennesses <@ array['strict','balanced','open']::text[]),
  add constraint taste_opennesses_nonempty
    check (cardinality(taste_opennesses) >= 1),
  add constraint chat_modes_valid
    check (chat_modes <@ array['one_to_one','group']::text[]),
  add constraint chat_modes_nonempty
    check (cardinality(chat_modes) >= 1);
