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
      exit when not exists (select 1 from public.players where player_code = v_code)
            and not exists (
              select 1 from public.legacy_firebase_migrations
              where player_code = v_code and claimed_uid is null
            );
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
-- 11d. Private Legacy Firebase Migration Staging Table & Auto-Claim RPCs
-- ============================================================================
-- Zero direct client access (RLS enabled with no client policies & no table grants).
create table if not exists public.legacy_firebase_migrations (
  email text primary key check (email = lower(email)),
  legacy_firebase_uid text not null unique,
  player_code text not null unique check (player_code ~ '^B10-[A-Z0-9]{6}$'),
  nickname text not null check (char_length(nickname) between 1 and 20),
  avatar_color text not null check (avatar_color ~ '^#[0-9a-fA-F]{6}$'),
  best_score integer not null default 0,
  total_merit integer not null default 0,
  total_crowns integer not null default 0,
  legacy_created_at timestamptz not null default now(),
  avatar_data_url text null,
  user_save jsonb null,
  user_sync jsonb null,
  scores jsonb not null default '[]'::jsonb,
  friend_emails text[] not null default '{}',
  account_meta jsonb null,
  claimed_uid uuid null references auth.users(id) on delete set null,
  claimed_at timestamptz null
);

alter table public.legacy_firebase_migrations enable row level security;

-- Internal helper (NOT granted to anon/authenticated) to apply one legacy row to a Supabase auth uid
create or replace function public._apply_legacy_firebase_migration(
  p_email text,
  p_uid uuid
)
returns public.players
language plpgsql
security definer
set search_path = public, auth
as $$
declare
  v_mig public.legacy_firebase_migrations;
  v_player public.players;
  v_save jsonb;
  v_sync jsonb;
  v_score jsonb;
  v_meta jsonb;
  v_femail text;
  v_friend_uid uuid;
  v_uid_a uuid;
  v_uid_b uuid;
  v_is_dev boolean;
  v_score_id text;
begin
  select * into v_mig
  from public.legacy_firebase_migrations
  where email = lower(btrim(p_email))
    and claimed_uid is null
  for update;

  if not found then
    return null;
  end if;

  v_is_dev := (lower(btrim(p_email)) = 'henry80717630@gmail.com');

  insert into public.players (
    uid, player_code, nickname, avatar_color,
    best_score, total_merit, total_crowns, created_at, updated_at
  )
  values (
    p_uid,
    case when v_is_dev then 'B10-000000' else v_mig.player_code end,
    v_mig.nickname,
    v_mig.avatar_color,
    case when v_is_dev then 0 else greatest(0, least(100000000, coalesce(v_mig.best_score, 0))) end,
    greatest(0, least(100000000, coalesce(v_mig.total_merit, 0))),
    case when v_is_dev then greatest(300, coalesce(v_mig.total_crowns, 300)) else greatest(0, least(450, coalesce(v_mig.total_crowns, 0))) end,
    coalesce(v_mig.legacy_created_at, now()),
    now()
  )
  on conflict (uid) do nothing;

  if v_mig.avatar_data_url is not null
     and char_length(v_mig.avatar_data_url) between 30 and 24000
     and v_mig.avatar_data_url ~ '^data:image/(jpeg|webp|png);base64,[A-Za-z0-9+/=]+$' then
    insert into public.player_avatars (uid, avatar_data_url, updated_at)
    values (p_uid, v_mig.avatar_data_url, now())
    on conflict (uid) do update
      set avatar_data_url = excluded.avatar_data_url,
          updated_at = now();
  end if;

  if v_mig.user_save is not null then
    v_save := v_mig.user_save;
    insert into public.user_saves (
      uid, coins, hints, undos, refreshes, rotators, revives,
      online_active_seconds, online_claimed_milestones, online_reward_date,
      total_merit, level_progress, unlocked_souvenirs, claimed_level_rewards,
      check_in_history, last_check_in, updated_at
    )
    values (
      p_uid,
      greatest(0, least(100000000, coalesce((v_save ->> 'coins')::integer, 0))),
      greatest(0, least(9999, coalesce((v_save ->> 'hints')::integer, 0))),
      greatest(0, least(9999, coalesce((v_save ->> 'undos')::integer, 0))),
      greatest(0, least(9999, coalesce((v_save ->> 'refreshes')::integer, 0))),
      greatest(0, least(9999, coalesce((v_save ->> 'rotators')::integer, 0))),
      greatest(0, least(9999, coalesce((v_save ->> 'revives')::integer, 0))),
      greatest(0, least(7200, coalesce((v_save ->> 'onlineActiveSeconds')::integer, 0))),
      coalesce(
        (select array_agg(x::integer) from jsonb_array_elements_text(coalesce(v_save -> 'onlineClaimedMilestones', '[]'::jsonb)) as x),
        '{}'::integer[]
      ),
      left(coalesce(v_save ->> 'onlineRewardDate', ''), 40),
      greatest(0, least(100000000, coalesce((v_save ->> 'totalMerit')::integer, v_mig.total_merit, 0))),
      coalesce(v_save -> 'levelProgress', '{}'::jsonb),
      coalesce(
        (select array_agg(left(x, 40)) from jsonb_array_elements_text(coalesce(v_save -> 'unlockedSouvenirs', '[]'::jsonb)) as x),
        '{}'::text[]
      ),
      coalesce(
        (select array_agg(left(x, 40)) from jsonb_array_elements_text(coalesce(v_save -> 'claimedLevelRewards', '[]'::jsonb)) as x),
        '{}'::text[]
      ),
      coalesce(
        (select array_agg(left(x, 40)) from jsonb_array_elements_text(coalesce(v_save -> 'checkInHistory', '[]'::jsonb)) as x),
        '{}'::text[]
      ),
      left(coalesce(v_save ->> 'lastCheckIn', ''), 40),
      now()
    )
    on conflict (uid) do nothing;
  end if;

  if v_mig.user_sync is not null then
    v_sync := v_mig.user_sync;
    insert into public.user_sync (
      uid, device_id, updated_at_ms, ui_theme, equipped_title,
      cosmetic_loadout_json, unlocked_cosmetics_json, gacha_store_json,
      daily_store_json, active_session_json, updated_at
    )
    values (
      p_uid,
      left(coalesce(nullif(v_sync ->> 'deviceId', ''), 'migrated'), 64),
      greatest(0, least(4102444800000, coalesce((v_sync ->> 'updatedAtMs')::bigint, (extract(epoch from now()) * 1000)::bigint))),
      case when (v_sync ->> 'uiTheme') = 'dark' then 'dark' else 'light' end,
      left(coalesce(v_sync ->> 'equippedTitle', ''), 40),
      left(coalesce(v_sync ->> 'cosmeticLoadoutJson', '{}'), 2000),
      left(coalesce(v_sync ->> 'unlockedCosmeticsJson', '{}'), 8000),
      left(coalesce(v_sync ->> 'gachaStoreJson', '{}'), 12000),
      left(coalesce(v_sync ->> 'dailyStoreJson', '{}'), 32000),
      left(coalesce(v_sync ->> 'activeSessionJson', ''), 64000),
      now()
    )
    on conflict (uid) do nothing;
  end if;

  if not v_is_dev and v_mig.scores is not null and jsonb_typeof(v_mig.scores) = 'array' then
    for v_score in select * from jsonb_array_elements(v_mig.scores)
    loop
      v_score_id := left(coalesce(nullif(v_score ->> 'id', ''), 'mig_' || replace(p_uid::text, '-', '')), 128);
      insert into public.scores (
        id, uid, player_code, nickname, avatar_color, score, mode,
        lines_cleared, max_combo, max_single_clear, moves_played,
        blocks_placed, duration_sec, style_theme, timestamp_ms, created_at
      )
      values (
        v_score_id,
        p_uid,
        v_mig.player_code,
        left(coalesce(nullif(v_score ->> 'nickname', ''), v_mig.nickname), 20),
        case when coalesce(v_score ->> 'avatarColor', '') ~ '^#[0-9a-fA-F]{6}$' then v_score ->> 'avatarColor' else v_mig.avatar_color end,
        greatest(0, least(100000000, coalesce((v_score ->> 'score')::integer, 0))),
        case when (v_score ->> 'mode') = 'level' then 'level' else 'infinite' end,
        greatest(0, least(100000, coalesce((v_score ->> 'linesCleared')::integer, 0))),
        greatest(0, least(9999, coalesce((v_score ->> 'maxCombo')::integer, 0))),
        greatest(0, least(20, coalesce((v_score ->> 'maxSingleClear')::integer, 0))),
        greatest(0, least(100000, coalesce((v_score ->> 'movesPlayed')::integer, 0))),
        greatest(0, least(500000, coalesce((v_score ->> 'blocksPlaced')::integer, 0))),
        greatest(0, least(86400, coalesce((v_score ->> 'durationSec')::integer, 0))),
        nullif(left(coalesce(v_score ->> 'styleTheme', ''), 40), ''),
        greatest(0, least(4102444800000, coalesce((v_score ->> 'timestampMs')::bigint, (extract(epoch from now()) * 1000)::bigint))),
        coalesce(v_mig.legacy_created_at, now())
      )
      on conflict (id) do nothing;
    end loop;
  end if;

  if v_mig.account_meta is not null then
    v_meta := v_mig.account_meta;
    insert into public.account_registry (
      uid, email, display_name, nickname, player_code, avatar_color,
      provider, platform, app_version, created_at_ms, last_login_at_ms, login_count, last_login_at
    )
    values (
      p_uid,
      left(v_mig.email, 160),
      left(coalesce(v_meta ->> 'displayName', v_mig.nickname), 80),
      left(v_mig.nickname, 30),
      left(case when v_is_dev then 'B10-000000' else v_mig.player_code end, 16),
      v_mig.avatar_color,
      left(coalesce(v_meta ->> 'provider', 'google'), 40),
      left(coalesce(v_meta ->> 'platform', 'Web'), 60),
      left(coalesce(v_meta ->> 'appVersion', 'v0.7.7-alpha'), 32),
      greatest(0, coalesce((v_meta ->> 'createdAtMs')::bigint, (extract(epoch from v_mig.legacy_created_at) * 1000)::bigint)),
      greatest(0, coalesce((v_meta ->> 'lastLoginAtMs')::bigint, (extract(epoch from now()) * 1000)::bigint)),
      greatest(1, coalesce((v_meta ->> 'loginCount')::integer, 1)),
      now()
    )
    on conflict (uid) do nothing;
  end if;

  if v_mig.friend_emails is not null and array_length(v_mig.friend_emails, 1) > 0 then
    foreach v_femail in array v_mig.friend_emails
    loop
      select claimed_uid into v_friend_uid
      from public.legacy_firebase_migrations
      where email = lower(btrim(v_femail))
        and claimed_uid is not null;

      if v_friend_uid is not null and v_friend_uid <> p_uid then
        if p_uid::text < v_friend_uid::text then
          v_uid_a := p_uid;
          v_uid_b := v_friend_uid;
        else
          v_uid_a := v_friend_uid;
          v_uid_b := p_uid;
        end if;
        insert into public.friendships (id, uid_a, uid_b, members, created_at)
        values (v_uid_a::text || '_' || v_uid_b::text, v_uid_a, v_uid_b, array[v_uid_a, v_uid_b], now())
        on conflict (id) do nothing;
      end if;
    end loop;
  end if;

  update public.legacy_firebase_migrations
  set claimed_uid = p_uid,
      claimed_at = now()
  where email = v_mig.email;

  select * into v_player from public.players where uid = p_uid;
  return v_player;
end;
$$;

revoke all on function public._apply_legacy_firebase_migration(text, uuid) from public, anon, authenticated;

-- Publicly callable by signed-in user on first Supabase login to claim their migrated Firebase account
create or replace function public.claim_legacy_firebase_account()
returns public.players
language plpgsql
security definer
set search_path = public, auth
as $$
declare
  v_uid uuid := auth.uid();
  v_email text;
begin
  if v_uid is null or not public.is_verified_user() then
    return null;
  end if;

  select lower(coalesce(email, '')) into v_email
  from auth.users
  where id = v_uid;

  if v_email is null or v_email = '' then
    return null;
  end if;

  return public._apply_legacy_firebase_migration(v_email, v_uid);
end;
$$;

grant execute on function public.claim_legacy_firebase_account() to authenticated;

-- Non-PII preview of unclaimed legacy leaderboard scores (seamlessly replaced once player claims)
create or replace function public.get_unclaimed_legacy_scores()
returns table (
  id text,
  uid text,
  player_code text,
  nickname text,
  avatar_color text,
  score integer,
  mode text,
  lines_cleared integer,
  max_combo integer,
  max_single_clear integer,
  moves_played integer,
  blocks_placed integer,
  duration_sec integer,
  style_theme text,
  timestamp_ms bigint
)
language sql
stable
security definer
set search_path = public
as $$
  select
    coalesce(nullif(s ->> 'id', ''), 'legacy_' || m.legacy_firebase_uid) as id,
    m.legacy_firebase_uid as uid,
    m.player_code,
    coalesce(nullif(s ->> 'nickname', ''), m.nickname) as nickname,
    coalesce(nullif(s ->> 'avatarColor', ''), m.avatar_color) as avatar_color,
    coalesce((s ->> 'score')::integer, 0) as score,
    case when (s ->> 'mode') = 'level' then 'level' else 'infinite' end as mode,
    coalesce((s ->> 'linesCleared')::integer, 0) as lines_cleared,
    coalesce((s ->> 'maxCombo')::integer, 0) as max_combo,
    coalesce((s ->> 'maxSingleClear')::integer, 0) as max_single_clear,
    coalesce((s ->> 'movesPlayed')::integer, 0) as moves_played,
    coalesce((s ->> 'blocksPlaced')::integer, 0) as blocks_placed,
    coalesce((s ->> 'durationSec')::integer, 0) as duration_sec,
    nullif(s ->> 'styleTheme', '') as style_theme,
    coalesce((s ->> 'timestampMs')::bigint, 0) as timestamp_ms
  from public.legacy_firebase_migrations m,
       lateral jsonb_array_elements(coalesce(m.scores, '[]'::jsonb)) as s
  where m.claimed_uid is null
    and m.player_code <> 'B10-000000';
$$;

grant execute on function public.get_unclaimed_legacy_scores() to anon, authenticated;

-- ============================================================================
-- 12. Explicit PostgreSQL Role Grants (Required for Supabase PostgREST + RLS)
-- ============================================================================
grant usage on schema public to anon, authenticated;

grant select on public.players to anon, authenticated;
grant update on public.players to authenticated;

grant select on public.scores to anon, authenticated;
grant insert, update, delete on public.scores to authenticated;

grant select on public.player_avatars to anon, authenticated;
grant insert, update, delete on public.player_avatars to authenticated;

grant select, insert, update on public.user_saves to authenticated;
grant select, insert, update on public.user_sync to authenticated;
grant select, insert, update on public.account_registry to authenticated;

grant select, insert, delete on public.friend_requests to authenticated;
grant select, delete on public.friendships to authenticated;

grant insert on public.bug_reports to anon, authenticated;
grant select, update, delete on public.bug_reports to authenticated;

-- ============================================================================
-- 13. Realtime Publication & Replica Identity (Leaderboard, Sync & Friends)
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

-- Immediately reload PostgREST schema cache so new tables, grants & RPCs are live
notify pgrst, 'reload schema';
