-- SapaChat / FP-NCC Relational Schema for Supabase Postgres
-- Jalankan seluruh script ini di Supabase Dashboard -> SQL Editor -> New Query -> Run.
-- Semua tabel mengaktifkan Row Level Security (RLS) tanpa policy publik (default-deny),
-- sehingga browser dengan anon key tidak dapat membaca/mengubah data secara langsung.
-- Hanya backend Deno yang memegang SUPABASE_SERVICE_ROLE_KEY yang boleh mengakses data.

create table if not exists public.chat_users (
  username text primary key,
  display_name text not null,
  password_hash text not null,
  password_salt text not null,
  avatar_url text,
  avatar_color text not null,
  created_at bigint not null
);

create table if not exists public.chat_user_aliases (
  owner_username text not null references public.chat_users(username) on delete cascade,
  target_username text not null,
  alias text not null,
  primary key (owner_username, target_username)
);

create table if not exists public.chat_rooms (
  name text primary key,
  kind text not null default 'group' check (kind in ('group', 'dm')),
  created_at bigint not null
);

create table if not exists public.chat_room_participants (
  room_name text not null references public.chat_rooms(name) on delete cascade,
  username text not null,
  primary key (room_name, username)
);

create table if not exists public.chat_polls (
  id text primary key,
  room_name text not null references public.chat_rooms(name) on delete cascade,
  question text not null,
  options jsonb not null,
  allow_multiple boolean not null default false,
  created_by text not null,
  status text not null default 'open' check (status in ('open', 'closed')),
  created_at bigint not null,
  closed_at bigint
);

create table if not exists public.chat_poll_votes (
  poll_id text not null references public.chat_polls(id) on delete cascade,
  option_text text not null,
  username text not null,
  primary key (poll_id, option_text, username)
);

create table if not exists public.chat_messages (
  id text primary key,
  room_name text not null references public.chat_rooms(name) on delete cascade,
  username text not null,
  message text not null default '',
  timestamp bigint not null,
  type text not null default 'chat' check (type in ('chat', 'system')),
  image jsonb,
  reply_to jsonb,
  poll_id text references public.chat_polls(id) on delete set null
);

create table if not exists public.chat_sessions (
  token text primary key,
  kind text not null check (kind in ('page', 'user')),
  username text,
  expires_at bigint not null
);

-- Indexes for fast hydration and lookups
create index if not exists idx_chat_messages_room_ts
  on public.chat_messages (room_name, timestamp asc);

create index if not exists idx_chat_room_participants_user
  on public.chat_room_participants (username);

create index if not exists idx_chat_polls_room_created
  on public.chat_polls (room_name, created_at asc);

create index if not exists idx_chat_sessions_expires
  on public.chat_sessions (expires_at);

-- Enable Row Level Security on every table (default-deny for anon & authenticated)
alter table public.chat_users enable row level security;
alter table public.chat_user_aliases enable row level security;
alter table public.chat_rooms enable row level security;
alter table public.chat_room_participants enable row level security;
alter table public.chat_polls enable row level security;
alter table public.chat_poll_votes enable row level security;
alter table public.chat_messages enable row level security;
alter table public.chat_sessions enable row level security;

-- Revoke direct PostgREST access from anon & authenticated roles (defense-in-depth)
revoke all on table public.chat_users from anon, authenticated;
revoke all on table public.chat_user_aliases from anon, authenticated;
revoke all on table public.chat_rooms from anon, authenticated;
revoke all on table public.chat_room_participants from anon, authenticated;
revoke all on table public.chat_polls from anon, authenticated;
revoke all on table public.chat_poll_votes from anon, authenticated;
revoke all on table public.chat_messages from anon, authenticated;
revoke all on table public.chat_sessions from anon, authenticated;

-- Grant explicit table privileges to service_role (backend Deno)
grant usage on schema public to service_role;
grant select, insert, update, delete on table public.chat_users to service_role;
grant select, insert, update, delete on table public.chat_user_aliases to service_role;
grant select, insert, update, delete on table public.chat_rooms to service_role;
grant select, insert, update, delete on table public.chat_room_participants to service_role;
grant select, insert, update, delete on table public.chat_polls to service_role;
grant select, insert, update, delete on table public.chat_poll_votes to service_role;
grant select, insert, update, delete on table public.chat_messages to service_role;
grant select, insert, update, delete on table public.chat_sessions to service_role;

-- Seed default global room
insert into public.chat_rooms (name, kind, created_at)
values ('global', 'group', (extract(epoch from now()) * 1000)::bigint)
on conflict (name) do nothing;
