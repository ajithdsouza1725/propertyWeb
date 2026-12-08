-- Sales team: a "sales" staff role, one sales owner per lead, first-reply time
-- and an activity log (calls, WhatsApp, notes, stage moves) per lead.
alter table users drop constraint if exists users_role_check;
alter table users add constraint users_role_check
  check (role in ('buyer','owner','agent','admin','sales'));

alter table enquiries
  add column if not exists assigned_sales_id bigint references users(id) on delete set null,
  add column if not exists sales_assigned_at timestamptz,
  add column if not exists first_contacted_at timestamptz;

create index if not exists idx_enquiries_assigned_sales on enquiries(assigned_sales_id);

create table if not exists enquiry_activities (
  id bigserial primary key,
  enquiry_id bigint not null references enquiries(id) on delete cascade,
  user_id bigint references users(id) on delete set null,
  kind varchar(20) not null,
  body text,
  created_at timestamptz not null default now(),
  constraint enquiry_activities_kind_check
    check (kind in ('NOTE','CALL','WHATSAPP','EMAIL','STAGE','ASSIGN','VISIT'))
);

create index if not exists idx_enquiry_activities_enquiry on enquiry_activities(enquiry_id, created_at desc);

-- Buyers: saved searches with alerts when new or updated listings match.
create table if not exists saved_searches (
  id bigserial primary key,
  user_id bigint not null references users(id) on delete cascade,
  name varchar(120) not null,
  query varchar(1000) not null,
  alerts boolean not null default true,
  last_checked_at timestamptz not null default now(),
  created_at timestamptz not null default now()
);

create index if not exists idx_saved_searches_user on saved_searches(user_id);
