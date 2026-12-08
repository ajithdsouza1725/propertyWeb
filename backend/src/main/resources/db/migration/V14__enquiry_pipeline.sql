-- Sales pipeline on top of the routing status (NEW/ASSIGNED/CLOSED).
-- stage tracks how far the lead got; deal_value records commission/revenue on WON.
alter table enquiries
  add column if not exists stage varchar(20) not null default 'NEW',
  add column if not exists admin_notes text,
  add column if not exists follow_up_on date,
  add column if not exists deal_value numeric(14,2),
  add column if not exists visit_date date,
  add column if not exists visit_slot varchar(20);

alter table enquiries drop constraint if exists enquiries_stage_check;
alter table enquiries add constraint enquiries_stage_check
  check (stage in ('NEW','CONTACTED','VISIT_SCHEDULED','NEGOTIATION','WON','LOST'));

update enquiries set stage = 'LOST' where status = 'CLOSED' and stage = 'NEW';

create index if not exists idx_enquiries_stage on enquiries(stage);
create index if not exists idx_enquiries_follow_up on enquiries(follow_up_on) where stage not in ('WON','LOST');

alter table enquiries drop constraint if exists enquiries_source_check;
alter table enquiries add constraint enquiries_source_check
  check (source in ('website','whatsapp','call','site-visit'));
