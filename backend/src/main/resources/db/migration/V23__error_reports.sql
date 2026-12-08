-- Built-in error monitoring: crashes seen by visitors' browsers and unexpected server errors.
-- Identical errors are grouped by fingerprint and counted instead of stored again.
create table if not exists error_reports (
  id          bigserial primary key,
  fingerprint varchar(64) not null unique,
  source      varchar(16) not null,          -- 'browser' or 'server'
  message     text not null,
  detail      text,                          -- stack trace (trimmed)
  url         text,
  user_agent  text,
  count       integer not null default 1,
  first_seen  timestamptz not null default now(),
  last_seen   timestamptz not null default now()
);
create index if not exists error_reports_last_seen_idx on error_reports (last_seen desc);
