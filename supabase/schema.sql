-- ============================================================================
-- Block10 · Supabase PostgreSQL Schema, RLS Policies, Triggers, RPCs & Realtime
-- ============================================================================
-- Usage:
--   1. Open Supabase Dashboard -> SQL Editor -> New query
--   2. Paste the ENTIRE contents of this file and click "Run"
--   3. Safe to re-run (idempotent)
-- ============================================================================

-- 1. Verified User & Developer Identity Helpers (Authoritative via auth.users)
create or replace function public.is_verified_user()
returns boolean
language sql
stable
security definer
set search_path = public, auth
as $$
  select auth.uid() is not null
    and exists (
      select 1
      from auth.users u
      where u.id = auth.uid()
        and u.email_confirmed_at is not null
    );
$$;

create or replace function public.is_developer()
returns boolean
language sql
stable
security definer
set search_path = public, auth
as $$
  select auth.uid() is not null
    and exists (
      select 1
      from auth.users u
      where u.id = auth.uid()
        and lower(coalesce(u.email, '')) = 'henry80717630@gmail.com'
        and u.email_confirmed_at is not null
    );
$$;

grant execute on function public.is_verified_user() to anon, authenticated;
grant execute on function public.is_developer() to anon, authenticated;

-- 2. Sequential Player Code Generator (B10-000001, B10-000002, ...)
create sequence if not exists public.player_code_seq
  start with 1
  increment by 1
  minvalue 1
  maxvalue 999999;

-- ============================================================================
-- 3. Public Player Profiles (Zero PII)
-- ============================================================================
create table if not exists public.players (
  uid uuid primary key references auth.users(id) on delete cascade,
  player_code text not null unique check (player_code ~ '^B10-[A-Z0-9]{6}$'),
  nickname text not null check (char_length(nickname) between 1 and 20),
  avatar_color text not null check (avatar_color ~ '^#[0-9a-fA-F]{6}$'),
  best_score integer not null default 0 check (best_score between 0 and 100000000),
  total_merit integer not null default 0 check (total_merit between 0 and 100000000),
  total_crowns integer not null default 0 check (total_crowns between 0 and 450),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_players_best_score on public.players (best_score desc);

create or replace function public.enforce_players_update_guard()
returns trigger
language plpgsql
security definer
set search_path = public, auth
as $$
begin
  if new.uid <> old.uid then
    raise exception 'Cannot change uid';
  end if;
  if new.created_at <> old.created_at then
    raise exception 'Cannot change created_at';
  end if;

  if not public.is_developer() then
    if new.player_code <> old.player_code then
      raise exception 'Cannot change player_code';
    end if;
    if new.best_score < old.best_score
       or new.total_merit < old.total_merit
       or new.total_crowns < old.total_crowns then
      raise exception 'Player stats cannot decrease';
    end if;
  end if;

  new.updated_at := now();
  return new;
end;
$$;

drop trigger if exists trg_players_update_guard on public.players;
create trigger trg_players_update_guard
  before update on public.players
  for each row
  execute function public.enforce_players_update_guard();

alter table public.players enable row level security;

drop policy if exists "players_select_public" on public.players;
create policy "players_select_public"
  on public.players for select
  to anon, authenticated
  using (true);

drop policy if exists "players_update_owner" on public.players;
create policy "players_update_owner"
  on public.players for update
  to authenticated
  using (auth.uid() = uid and public.is_verified_user())
  with check (auth.uid() = uid and public.is_verified_user());

-- Direct INSERT/DELETE are intentionally omitted: profiles are created atomically via create_player_profile() RPC.

-- ============================================================================
-- 4. Global Cross-Device Scores & Leaderboard (Zero PII)
-- ============================================================================
create table if not exists public.scores (
  id text primary key check (char_length(id) between 1 and 128 and id ~ '^[a-zA-Z0-9_\-]+$'),
  uid uuid not null references public.players(uid) on delete cascade,
  player_code text not null check (player_code ~ '^B10-[A-Z0-9]{6}$'),
  nickname text not null check (char_length(nickname) between 1 and 20),
  avatar_color text not null check (avatar_color ~ '^#[0-9a-fA-F]{6}$'),
  score integer not null check (score between 0 and 100000000),
  mode text not null check (mode in ('infinite', 'level')),
  lines_cleared integer not null default 0 check (lines_cleared between 0 and 100000),
  max_combo integer not null default 0 check (max_combo between 0 and 9999),
  max_single_clear integer not null default 0 check (max_single_clear between 0 and 20),
  moves_played integer not null default 0 check (moves_played between 0 and 100000),
  blocks_placed integer not null default 0 check (blocks_placed between 0 and 500000),
  duration_sec integer not null default 0 check (duration_sec between 0 and 86400),
  style_theme text null check (style_theme is null or char_length(style_theme) <= 40),
  timestamp_ms bigint not null check (timestamp_ms between 0 and 4102444800000),
  created_at timestamptz not null default now()
);

create index if not exists idx_scores_score_desc on public.scores (score desc);
create index if not exists idx_scores_timestamp_desc on public.scores (timestamp_ms desc);
create index if not exists idx_scores_uid_mode_score on public.scores (uid, mode, score desc);

alter table public.scores enable row level security;

drop policy if exists "scores_select_public" on public.scores;
create policy "scores_select_public"
  on public.scores for select
  to anon, authenticated
  using (true);

drop policy if exists "scores_insert_owner" on public.scores;
create policy "scores_insert_owner"
  on public.scores for insert
  to authenticated
  with check (
    auth.uid() = uid
    and public.is_verified_user()
    and not public.is_developer()
    and exists (
      select 1
      from public.players p
      where p.uid = auth.uid()
        and p.player_code = scores.player_code
    )
  );

drop policy if exists "scores_update_dev" on public.scores;
create policy "scores_update_dev"
  on public.scores for update
  to authenticated
  using (public.is_developer())
  with check (public.is_developer());

drop policy if exists "scores_delete_owner_or_dev" on public.scores;
create policy "scores_delete_owner_or_dev"
  on public.scores for delete
  to authenticated
  using (
    (auth.uid() = uid and public.is_verified_user())
    or public.is_developer()
  );

-- ============================================================================
-- 5. Private Owner-Only Cloud Save (Inventory, Levels, Souvenirs, Check-In)
-- ============================================================================
create table if not exists public.user_saves (
  uid uuid primary key references auth.users(id) on delete cascade,
  coins integer not null default 0 check (coins between 0 and 100000000),
  hints integer not null default 0 check (hints between 0 and 9999),
  undos integer not null default 0 check (undos between 0 and 9999),
  refreshes integer not null default 0 check (refreshes between 0 and 9999),
  rotators integer not null default 0 check (rotators between 0 and 9999),
  revives integer not null default 0 check (revives between 0 and 9999),
  online_active_seconds integer not null default 0 check (online_active_seconds between 0 and 7200),
  online_claimed_milestones integer[] not null default '{}',
  online_reward_date text not null default '' check (char_length(online_reward_date) <= 40),
  total_merit integer not null default 0 check (total_merit between 0 and 100000000),
  level_progress jsonb not null default '{}'::jsonb,
  unlocked_souvenirs text[] not null default '{}',
  claimed_level_rewards text[] not null default '{}',
  check_in_history text[] not null default '{}',
  last_check_in text not null default '' check (char_length(last_check_in) <= 40),
  updated_at timestamptz not null default now()
);

alter table public.user_saves enable row level security;

drop policy if exists "user_saves_select_owner" on public.user_saves;
create policy "user_saves_select_owner"
  on public.user_saves for select
  to authenticated
  using (auth.uid() = uid and public.is_verified_user());

drop policy if exists "user_saves_insert_owner" on public.user_saves;
create policy "user_saves_insert_owner"
  on public.user_saves for insert
  to authenticated
  with check (auth.uid() = uid and public.is_verified_user());

drop policy if exists "user_saves_update_owner" on public.user_saves;
create policy "user_saves_update_owner"
  on public.user_saves for update
  to authenticated
  using (auth.uid() = uid and public.is_verified_user())
  with check (auth.uid() = uid and public.is_verified_user());

-- ============================================================================
-- 6. Private Owner-Only Cross-Device Sync (Cosmetics, Gacha, Daily, Active Match)
-- ============================================================================
create table if not exists public.user_sync (
  uid uuid primary key references auth.users(id) on delete cascade,
  device_id text not null check (char_length(device_id) between 1 and 64),
  updated_at_ms bigint not null default 0 check (updated_at_ms between 0 and 4102444800000),
  ui_theme text not null default 'light' check (ui_theme in ('light', 'dark')),
  equipped_title text not null default '' check (char_length(equipped_title) <= 40),
  cosmetic_loadout_json text not null default '{}' check (char_length(cosmetic_loadout_json) <= 2000),
  unlocked_cosmetics_json text not null default '{}' check (char_length(unlocked_cosmetics_json) <= 8000),
  gacha_store_json text not null default '{}' check (char_length(gacha_store_json) <= 12000),
  daily_store_json text not null default '{}' check (char_length(daily_store_json) <= 32000),
  active_session_json text not null default '' check (char_length(active_session_json) <= 64000),
  updated_at timestamptz not null default now()
);

alter table public.user_sync enable row level security;

drop policy if exists "user_sync_select_owner" on public.user_sync;
create policy "user_sync_select_owner"
  on public.user_sync for select
  to authenticated
  using (auth.uid() = uid and public.is_verified_user());

drop policy if exists "user_sync_insert_owner" on public.user_sync;
create policy "user_sync_insert_owner"
  on public.user_sync for insert
  to authenticated
  with check (auth.uid() = uid and public.is_verified_user());

drop policy if exists "user_sync_update_owner" on public.user_sync;
create policy "user_sync_update_owner"
  on public.user_sync for update
  to authenticated
  using (auth.uid() = uid and public.is_verified_user())
  with check (auth.uid() = uid and public.is_verified_user());

-- ============================================================================
-- 7. Compact Custom Player Avatars (Public Read, Strict Base64 Validation)
-- ============================================================================
create table if not exists public.player_avatars (
  uid uuid primary key references public.players(uid) on delete cascade,
  avatar_data_url text not null check (
    char_length(avatar_data_url) between 30 and 24000
    and avatar_data_url ~ '^data:image/(jpeg|webp|png);base64,[A-Za-z0-9+/=]+$'
  ),
  updated_at timestamptz not null default now()
);

alter table public.player_avatars enable row level security;

drop policy if exists "player_avatars_select_public" on public.player_avatars;
create policy "player_avatars_select_public"
  on public.player_avatars for select
  to anon, authenticated
  using (true);

drop policy if exists "player_avatars_insert_owner" on public.player_avatars;
create policy "player_avatars_insert_owner"
  on public.player_avatars for insert
  to authenticated
  with check (auth.uid() = uid and public.is_verified_user());

drop policy if exists "player_avatars_update_owner" on public.player_avatars;
create policy "player_avatars_update_owner"
  on public.player_avatars for update
  to authenticated
  using (auth.uid() = uid and public.is_verified_user())
  with check (auth.uid() = uid and public.is_verified_user());

drop policy if exists "player_avatars_delete_owner" on public.player_avatars;
create policy "player_avatars_delete_owner"
  on public.player_avatars for delete
  to authenticated
  using (auth.uid() = uid and public.is_verified_user());

-- ============================================================================
-- 8. Friend System (Pending Requests + Mutual Friendships)
-- ============================================================================
create table if not exists public.friendships (
  id text primary key,
  uid_a uuid not null references public.players(uid) on delete cascade,
  uid_b uuid not null references public.players(uid) on delete cascade,
  members uuid[] not null,
  created_at timestamptz not null default now(),
  check (
    uid_a::text < uid_b::text
    and id = uid_a::text || '_' || uid_b::text
    and members = array[uid_a, uid_b]
  )
);

create index if not exists idx_friendships_members on public.friendships using gin (members);

alter table public.friendships enable row level security;

drop policy if exists "friendships_select_member" on public.friendships;
create policy "friendships_select_member"
  on public.friendships for select
  to authenticated
  using (public.is_verified_user() and (auth.uid() = uid_a or auth.uid() = uid_b));

drop policy if exists "friendships_delete_member" on public.friendships;
create policy "friendships_delete_member"
  on public.friendships for delete
  to authenticated
  using (public.is_verified_user() and (auth.uid() = uid_a or auth.uid() = uid_b));

-- Direct INSERT/UPDATE on friendships are omitted: created atomically via accept_friend_request() RPC.

create table if not exists public.friend_requests (
  id text primary key,
  from_uid uuid not null references public.players(uid) on delete cascade,
  to_uid uuid not null references public.players(uid) on delete cascade,
  from_code text not null check (from_code ~ '^B10-[A-Z0-9]{6}$'),
  to_code text not null check (to_code ~ '^B10-[A-Z0-9]{6}$'),
  from_nickname text not null check (char_length(from_nickname) between 1 and 20),
  from_avatar_color text not null check (from_avatar_color ~ '^#[0-9a-fA-F]{6}$'),
  to_nickname text not null check (char_length(to_nickname) between 1 and 20),
  to_avatar_color text not null check (to_avatar_color ~ '^#[0-9a-fA-F]{6}$'),
  status text not null default 'pending' check (status = 'pending'),
  created_at timestamptz not null default now(),
  check (
    from_uid <> to_uid
    and id = from_uid::text || '_' || to_uid::text
  )
);

create index if not exists idx_friend_requests_to_uid on public.friend_requests (to_uid);
create index if not exists idx_friend_requests_from_uid on public.friend_requests (from_uid);

alter table public.friend_requests enable row level security;

drop policy if exists "friend_requests_select_involved" on public.friend_requests;
create policy "friend_requests_select_involved"
  on public.friend_requests for select
  to authenticated
  using (public.is_verified_user() and (auth.uid() = from_uid or auth.uid() = to_uid));

drop policy if exists "friend_requests_insert_sender" on public.friend_requests;
create policy "friend_requests_insert_sender"
  on public.friend_requests for insert
  to authenticated
  with check (
    public.is_verified_user()
    and auth.uid() = from_uid
    and from_uid <> to_uid
    and status = 'pending'
    and exists (
      select 1 from public.players p
      where p.uid = from_uid and p.player_code = friend_requests.from_code
    )
    and exists (
      select 1 from public.players p
      where p.uid = to_uid and p.player_code = friend_requests.to_code
    )
    and not exists (
      select 1 from public.friendships f
      where (f.uid_a = from_uid and f.uid_b = to_uid)
         or (f.uid_a = to_uid and f.uid_b = from_uid)
    )
  );

drop policy if exists "friend_requests_delete_involved" on public.friend_requests;
create policy "friend_requests_delete_involved"
  on public.friend_requests for delete
  to authenticated
  using (public.is_verified_user() and (auth.uid() = from_uid or auth.uid() = to_uid));

-- ============================================================================
-- 9. Developer-Readable Google Login & Account Registry
-- ============================================================================
create table if not exists public.account_registry (
  uid uuid primary key references auth.users(id) on delete cascade,
  email text not null default '' check (char_length(email) <= 160),
  display_name text not null default '' check (char_length(display_name) <= 80),
  nickname text not null default '' check (char_length(nickname) <= 30),
  player_code text not null default '' check (char_length(player_code) <= 16),
  avatar_color text not null default '#4f46e5' check (avatar_color ~ '^#[0-9a-fA-F]{6}$'),
  provider text not null default 'google' check (char_length(provider) <= 40),
  platform text not null default 'Web' check (char_length(platform) <= 60),
  app_version text not null default '' check (char_length(app_version) <= 32),
  created_at_ms bigint not null default 0 check (created_at_ms between 0 and 4102444800000),
  last_login_at_ms bigint not null default 0 check (last_login_at_ms between 0 and 4102444800000),
  login_count integer not null default 1 check (login_count between 1 and 1000000),
  last_login_at timestamptz not null default now()
);

create index if not exists idx_account_registry_last_login on public.account_registry (last_login_at_ms desc);

alter table public.account_registry enable row level security;

drop policy if exists "account_registry_select_owner_or_dev" on public.account_registry;
create policy "account_registry_select_owner_or_dev"
  on public.account_registry for select
  to authenticated
  using (
    (auth.uid() = uid and public.is_verified_user())
    or public.is_developer()
  );

drop policy if exists "account_registry_insert_owner" on public.account_registry;
create policy "account_registry_insert_owner"
  on public.account_registry for insert
  to authenticated
  with check (auth.uid() = uid and public.is_verified_user());

drop policy if exists "account_registry_update_owner" on public.account_registry;
create policy "account_registry_update_owner"
  on public.account_registry for update
  to authenticated
  using (auth.uid() = uid and public.is_verified_user())
  with check (auth.uid() = uid and public.is_verified_user());

-- ============================================================================
-- 10. Player Bug Reports & Developer Admin Inbox
-- ============================================================================
create table if not exists public.bug_reports (
  id text primary key check (char_length(id) between 1 and 128 and id ~ '^[a-zA-Z0-9_\-]+$'),
  category text not null check (category in ('visual_ui', 'gameplay_feel', 'theme_gacha', 'level_record', 'suggestion')),
  title text not null check (char_length(title) between 1 and 80),
  description text not null check (char_length(description) between 1 and 1200),
  status text not null default 'open' check (status in ('open', 'in_progress', 'resolved')),
  reporter_uid text not null default 'guest' check (char_length(reporter_uid) between 1 and 128),
  reporter_code text not null default 'GUEST' check (char_length(reporter_code) between 1 and 16),
  reporter_nickname text not null default 'Guest' check (char_length(reporter_nickname) between 1 and 30),
  contact text null check (contact is null or char_length(contact) <= 80),
  diagnostics jsonb not null default '{}'::jsonb,
  dev_note text null check (dev_note is null or char_length(dev_note) <= 500),
  created_at_ms bigint not null check (created_at_ms >= 1700000000000),
  updated_at_ms bigint null,
  created_at timestamptz not null default now()
);

create index if not exists idx_bug_reports_created_ms on public.bug_reports (created_at_ms desc);

alter table public.bug_reports enable row level security;

drop policy if exists "bug_reports_insert_anyone" on public.bug_reports;
create policy "bug_reports_insert_anyone"
  on public.bug_reports for insert
  to anon, authenticated
  with check (
    status = 'open'
    and dev_note is null
    and (
      reporter_uid = 'guest'
      or (auth.uid() is not null and reporter_uid = auth.uid()::text)
    )
  );

drop policy if exists "bug_reports_select_dev" on public.bug_reports;
create policy "bug_reports_select_dev"
  on public.bug_reports for select
  to authenticated
  using (public.is_developer());

drop policy if exists "bug_reports_update_dev" on public.bug_reports;
create policy "bug_reports_update_dev"
  on public.bug_reports for update
  to authenticated
  using (public.is_developer())
  with check (public.is_developer());

drop policy if exists "bug_reports_delete_dev" on public.bug_reports;
create policy "bug_reports_delete_dev"
  on public.bug_reports for delete
  to authenticated
  using (public.is_developer());

-- ============================================================================
-- 11. Atomic Server-Side RPC Functions (SECURITY DEFINER)
-- ============================================================================

-- 11a. Atomically create (or return existing) player profile with sequential B10-XXXXXX code
create or replace function public.create_player_profile(
  p_nickname text,
  p_avatar_color text,
  p_best_score integer default 0,
  p_total_merit integer default 0,
  p_total_crowns integer default 0
)
returns public.players
language plpgsql
security definer
set search_path = public, auth
as $$
declare
  v_uid uuid := auth.uid();
  v_existing public.players;
  v_created public.players;
  v_is_dev boolean;
  v_nickname text;
  v_color text;
  v_code text;
  v_seq bigint;
  v_best integer;
  v_merit integer;
  v_crowns integer;
begin
  if v_uid is null or not public.is_verified_user() then
    raise exception 'Verified authentication required';
  end if;

  select * into v_existing from public.players where uid = v_uid;
  if found then
    return v_existing;
  end if;

  v_is_dev := public.is_developer();
  v_nickname := left(regexp_replace(btrim(coalesce(p_nickname, '')), '\s+', ' ', 'g'), 20);
  if char_length(v_nickname) = 0 then
    v_nickname := 'BlockPlayer';
  end if;

  v_color := case
    when coalesce(p_avatar_color, '') ~ '^#[0-9a-fA-F]{6}$' then p_avatar_color
    else '#4f46e5'
  end;

  if v_is_dev then
    v_code := 'B10-000000';
    v_best := 0;
    v_merit := 0;
    v_crowns := 300;
  else
    loop
      v_seq := nextval('public.player_code_seq');
      v_code := 'B10-' || lpad(v_seq::text, 6, '0');
      exit when not exists (select 1 from public.players where player_code = v_code);
    end loop;
    v_best := greatest(0, least(100000000, coalesce(p_best_score, 0)));
    v_merit := greatest(0, least(100000000, coalesce(p_total_merit, 0)));
    v_crowns := greatest(0, least(450, coalesce(p_total_crowns, 0)));
  end if;

  insert into public.players (
    uid, player_code, nickname, avatar_color,
    best_score, total_merit, total_crowns, created_at, updated_at
  )
  values (
    v_uid, v_code, v_nickname, v_color,
    v_best, v_merit, v_crowns, now(), now()
  )
  returning * into v_created;

  return v_created;
end;
$$;

grant execute on function public.create_player_profile(text, text, integer, integer, integer) to authenticated;

-- 11b. Ensure developer account holds B10-000000, 300 crowns, and zero leaderboard scores
create or replace function public.ensure_developer_zero_account()
returns public.players
language plpgsql
security definer
set search_path = public, auth
as $$
declare
  v_uid uuid := auth.uid();
  v_updated public.players;
begin
  if v_uid is null or not public.is_developer() then
    return null;
  end if;

  update public.players
  set player_code = 'B10-000000',
      total_crowns = greatest(total_crowns, 300),
      best_score = 0,
      updated_at = now()
  where uid = v_uid
  returning * into v_updated;

  delete from public.scores where uid = v_uid;

  return v_updated;
end;
$$;

grant execute on function public.ensure_developer_zero_account() to authenticated;

-- 11c. Atomically accept a pending friend request and create mutual friendship
create or replace function public.accept_friend_request(p_request_id text)
returns boolean
language plpgsql
security definer
set search_path = public, auth
as $$
declare
  v_uid uuid := auth.uid();
  v_req public.friend_requests;
  v_uid_a uuid;
  v_uid_b uuid;
  v_friendship_id text;
  v_reciprocal_id text;
begin
  if v_uid is null or not public.is_verified_user() then
    raise exception 'Verified authentication required';
  end if;

  select * into v_req
  from public.friend_requests
  where id = p_request_id
  for update;

  if not found then
    return false;
  end if;

  if v_req.to_uid <> v_uid then
    raise exception 'Only the recipient can accept a friend request';
  end if;

  if v_req.from_uid::text < v_req.to_uid::text then
    v_uid_a := v_req.from_uid;
    v_uid_b := v_req.to_uid;
  else
    v_uid_a := v_req.to_uid;
    v_uid_b := v_req.from_uid;
  end if;

  v_friendship_id := v_uid_a::text || '_' || v_uid_b::text;
  v_reciprocal_id := v_req.to_uid::text || '_' || v_req.from_uid::text;

  insert into public.friendships (id, uid_a, uid_b, members, created_at)
  values (v_friendship_id, v_uid_a, v_uid_b, array[v_uid_a, v_uid_b], now())
  on conflict (id) do nothing;

  delete from public.friend_requests
  where id in (p_request_id, v_reciprocal_id);

  return true;
end;
$$;

grant execute on function public.accept_friend_request(text) to authenticated;

-- ============================================================================
-- 12. Realtime Publication & Replica Identity (Leaderboard, Sync & Friends)
-- ============================================================================
alter table public.scores replica identity full;
alter table public.user_saves replica identity full;
alter table public.user_sync replica identity full;
alter table public.friend_requests replica identity full;
alter table public.friendships replica identity full;

do $$
begin
  begin
    alter publication supabase_realtime add table public.scores;
  exception when duplicate_object then null;
  end;
  begin
    alter publication supabase_realtime add table public.user_saves;
  exception when duplicate_object then null;
  end;
  begin
    alter publication supabase_realtime add table public.user_sync;
  exception when duplicate_object then null;
  end;
  begin
    alter publication supabase_realtime add table public.friend_requests;
  exception when duplicate_object then null;
  end;
  begin
    alter publication supabase_realtime add table public.friendships;
  exception when duplicate_object then null;
  end;
end $$;
