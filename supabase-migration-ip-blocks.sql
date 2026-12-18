-- Automatic IP blocking (shared across all servers).
-- Safe to run more than once.
create table if not exists ip_blocks (
  ip            text primary key,
  reason        text not null,
  blocked_at    timestamptz not null default now(),
  blocked_until timestamptz not null,
  hits          int not null default 1
);

create index if not exists ip_blocks_until on ip_blocks (blocked_until);

-- RLS on with no policy: only the service role key can read or write.
alter table ip_blocks enable row level security;
