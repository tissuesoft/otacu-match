-- Match MVP schema + RLS

create extension if not exists "pgcrypto";

-- profiles
create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  nickname text,
  birthdate date,
  avatar_url text,
  region text,
  taste_openness text not null default 'balanced'
    check (taste_openness in ('strict', 'balanced', 'open')),
  chat_mode text not null default 'both'
    check (chat_mode in ('one_to_one', 'group', 'both')),
  meeting_purposes text[] not null default '{}',
  onboarding_completed boolean not null default false,
  created_at timestamptz not null default now(),
  constraint meeting_purposes_max check (cardinality(meeting_purposes) <= 2),
  constraint meeting_purposes_valid check (
    meeting_purposes <@ array['friend','event','watch','dating']::text[]
  )
);

create table public.taste_tags (
  id uuid primary key default gen_random_uuid(),
  label text not null,
  category text not null,
  is_preset boolean not null default true,
  created_by uuid references public.profiles (id) on delete set null,
  unique (label, category)
);

create table public.profile_tags (
  profile_id uuid not null references public.profiles (id) on delete cascade,
  tag_id uuid not null references public.taste_tags (id) on delete cascade,
  primary key (profile_id, tag_id)
);

create table public.likes (
  from_id uuid not null references public.profiles (id) on delete cascade,
  to_id uuid not null references public.profiles (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (from_id, to_id),
  check (from_id <> to_id)
);

create table public.passes (
  from_id uuid not null references public.profiles (id) on delete cascade,
  to_id uuid not null references public.profiles (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (from_id, to_id),
  check (from_id <> to_id)
);

create table public.conversations (
  id uuid primary key default gen_random_uuid(),
  type text not null check (type in ('dm', 'group')),
  purpose text check (purpose is null or purpose in ('friend','event','watch','dating')),
  created_at timestamptz not null default now()
);

create table public.conversation_members (
  conversation_id uuid not null references public.conversations (id) on delete cascade,
  profile_id uuid not null references public.profiles (id) on delete cascade,
  left_at timestamptz,
  joined_at timestamptz not null default now(),
  primary key (conversation_id, profile_id)
);

create table public.matches (
  id uuid primary key default gen_random_uuid(),
  user_a uuid not null references public.profiles (id) on delete cascade,
  user_b uuid not null references public.profiles (id) on delete cascade,
  conversation_id uuid references public.conversations (id) on delete set null,
  created_at timestamptz not null default now(),
  check (user_a < user_b),
  unique (user_a, user_b)
);

create table public.messages (
  id uuid primary key default gen_random_uuid(),
  conversation_id uuid not null references public.conversations (id) on delete cascade,
  sender_id uuid not null references public.profiles (id) on delete cascade,
  body text not null check (char_length(body) > 0 and char_length(body) <= 2000),
  created_at timestamptz not null default now()
);

create table public.group_queue (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid not null references public.profiles (id) on delete cascade,
  purpose text not null check (purpose in ('friend','event','watch')),
  region text,
  taste_openness text not null check (taste_openness in ('strict','balanced','open')),
  status text not null default 'waiting' check (status in ('waiting','matched','cancelled')),
  created_at timestamptz not null default now()
);

create unique index group_queue_one_waiting
  on public.group_queue (profile_id)
  where status = 'waiting';

create table public.group_proposals (
  id uuid primary key default gen_random_uuid(),
  status text not null default 'pending' check (status in ('pending','formed','cancelled')),
  purpose text not null check (purpose in ('friend','event','watch')),
  conversation_id uuid references public.conversations (id) on delete set null,
  created_at timestamptz not null default now()
);

create table public.group_proposal_members (
  proposal_id uuid not null references public.group_proposals (id) on delete cascade,
  profile_id uuid not null references public.profiles (id) on delete cascade,
  status text not null default 'pending' check (status in ('pending','accepted','declined')),
  primary key (proposal_id, profile_id)
);

create table public.blocks (
  blocker_id uuid not null references public.profiles (id) on delete cascade,
  blocked_id uuid not null references public.profiles (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (blocker_id, blocked_id),
  check (blocker_id <> blocked_id)
);

create table public.reports (
  id uuid primary key default gen_random_uuid(),
  reporter_id uuid not null references public.profiles (id) on delete cascade,
  target_user_id uuid references public.profiles (id) on delete set null,
  target_message_id uuid references public.messages (id) on delete set null,
  reason text not null,
  created_at timestamptz not null default now()
);

create index likes_from_created on public.likes (from_id, created_at desc);
create index messages_conv_created on public.messages (conversation_id, created_at);
create index conv_members_profile on public.conversation_members (profile_id);
create index profile_tags_tag on public.profile_tags (tag_id);

-- helper: is conversation member
create or replace function public.is_conversation_member(cid uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.conversation_members
    where conversation_id = cid
      and profile_id = auth.uid()
      and left_at is null
  );
$$;

create or replace function public.is_blocked(a uuid, b uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.blocks
    where (blocker_id = a and blocked_id = b)
       or (blocker_id = b and blocked_id = a)
  );
$$;

-- auto profile on signup
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, nickname)
  values (new.id, coalesce(
    nullif(trim(new.raw_user_meta_data->>'nickname'), ''),
    nullif(trim(new.raw_user_meta_data->>'full_name'), ''),
    nullif(trim(new.raw_user_meta_data->>'name'), ''),
    split_part(coalesce(new.email, 'user'), '@', 1)
  ))
  on conflict (id) do nothing;
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- RLS
alter table public.profiles enable row level security;
alter table public.taste_tags enable row level security;
alter table public.profile_tags enable row level security;
alter table public.likes enable row level security;
alter table public.passes enable row level security;
alter table public.matches enable row level security;
alter table public.conversations enable row level security;
alter table public.conversation_members enable row level security;
alter table public.messages enable row level security;
alter table public.group_queue enable row level security;
alter table public.group_proposals enable row level security;
alter table public.group_proposal_members enable row level security;
alter table public.blocks enable row level security;
alter table public.reports enable row level security;

-- profiles policies
create policy "profiles_select_authenticated"
  on public.profiles for select to authenticated
  using (true);

create policy "profiles_update_own"
  on public.profiles for update to authenticated
  using (id = auth.uid())
  with check (id = auth.uid());

create policy "profiles_insert_own"
  on public.profiles for insert to authenticated
  with check (id = auth.uid());

-- taste_tags
create policy "taste_tags_select"
  on public.taste_tags for select to authenticated
  using (true);

create policy "taste_tags_insert_custom"
  on public.taste_tags for insert to authenticated
  with check (is_preset = false and created_by = auth.uid());

-- profile_tags
create policy "profile_tags_select"
  on public.profile_tags for select to authenticated
  using (true);

create policy "profile_tags_manage_own"
  on public.profile_tags for all to authenticated
  using (profile_id = auth.uid())
  with check (profile_id = auth.uid());

-- likes
create policy "likes_select_own"
  on public.likes for select to authenticated
  using (from_id = auth.uid() or to_id = auth.uid());

create policy "likes_insert_own"
  on public.likes for insert to authenticated
  with check (from_id = auth.uid());

-- passes
create policy "passes_select_own"
  on public.passes for select to authenticated
  using (from_id = auth.uid());

create policy "passes_insert_own"
  on public.passes for insert to authenticated
  with check (from_id = auth.uid());

-- matches
create policy "matches_select_own"
  on public.matches for select to authenticated
  using (user_a = auth.uid() or user_b = auth.uid());

create policy "matches_insert_own"
  on public.matches for insert to authenticated
  with check (user_a = auth.uid() or user_b = auth.uid());

-- conversations
create policy "conversations_select_member"
  on public.conversations for select to authenticated
  using (public.is_conversation_member(id));

create policy "conversations_insert_auth"
  on public.conversations for insert to authenticated
  with check (true);

-- conversation_members
create policy "conv_members_select"
  on public.conversation_members for select to authenticated
  using (
    profile_id = auth.uid()
    or public.is_conversation_member(conversation_id)
  );

create policy "conv_members_insert"
  on public.conversation_members for insert to authenticated
  with check (true);

create policy "conv_members_update_own"
  on public.conversation_members for update to authenticated
  using (profile_id = auth.uid())
  with check (profile_id = auth.uid());

-- messages
create policy "messages_select_member"
  on public.messages for select to authenticated
  using (public.is_conversation_member(conversation_id));

create policy "messages_insert_member"
  on public.messages for insert to authenticated
  with check (
    sender_id = auth.uid()
    and public.is_conversation_member(conversation_id)
  );

-- group_queue
create policy "group_queue_select"
  on public.group_queue for select to authenticated
  using (true);

create policy "group_queue_insert_own"
  on public.group_queue for insert to authenticated
  with check (profile_id = auth.uid());

create policy "group_queue_update_own"
  on public.group_queue for update to authenticated
  using (profile_id = auth.uid() or true)
  with check (true);

-- group_proposals
create policy "group_proposals_select"
  on public.group_proposals for select to authenticated
  using (
    exists (
      select 1 from public.group_proposal_members m
      where m.proposal_id = id and m.profile_id = auth.uid()
    )
  );

create policy "group_proposals_insert"
  on public.group_proposals for insert to authenticated
  with check (true);

create policy "group_proposals_update"
  on public.group_proposals for update to authenticated
  using (
    exists (
      select 1 from public.group_proposal_members m
      where m.proposal_id = id and m.profile_id = auth.uid()
    )
  );

-- group_proposal_members
create policy "gpm_select"
  on public.group_proposal_members for select to authenticated
  using (
    profile_id = auth.uid()
    or exists (
      select 1 from public.group_proposal_members m2
      where m2.proposal_id = group_proposal_members.proposal_id
        and m2.profile_id = auth.uid()
    )
  );

create policy "gpm_insert"
  on public.group_proposal_members for insert to authenticated
  with check (true);

create policy "gpm_update_own"
  on public.group_proposal_members for update to authenticated
  using (profile_id = auth.uid())
  with check (profile_id = auth.uid());

-- blocks
create policy "blocks_select_own"
  on public.blocks for select to authenticated
  using (blocker_id = auth.uid() or blocked_id = auth.uid());

create policy "blocks_insert_own"
  on public.blocks for insert to authenticated
  with check (blocker_id = auth.uid());

create policy "blocks_delete_own"
  on public.blocks for delete to authenticated
  using (blocker_id = auth.uid());

-- reports
create policy "reports_insert_own"
  on public.reports for insert to authenticated
  with check (reporter_id = auth.uid());

create policy "reports_select_own"
  on public.reports for select to authenticated
  using (reporter_id = auth.uid());

-- storage bucket for avatars
insert into storage.buckets (id, name, public)
values ('avatars', 'avatars', true)
on conflict (id) do nothing;

create policy "avatar_public_read"
  on storage.objects for select
  using (bucket_id = 'avatars');

create policy "avatar_own_upload"
  on storage.objects for insert to authenticated
  with check (
    bucket_id = 'avatars'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

create policy "avatar_own_update"
  on storage.objects for update to authenticated
  using (
    bucket_id = 'avatars'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

create policy "avatar_own_delete"
  on storage.objects for delete to authenticated
  using (
    bucket_id = 'avatars'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

-- realtime
alter publication supabase_realtime add table public.messages;
alter publication supabase_realtime add table public.group_proposal_members;
alter publication supabase_realtime add table public.group_proposals;
