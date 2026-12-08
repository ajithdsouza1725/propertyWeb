-- Price-drop alerts: the last price people who saved a listing were told about.
alter table properties add column if not exists alerted_price bigint;
update properties set alerted_price = price where alerted_price is null;

-- Paid/limited featured placement: featured ends automatically after this time (null = no end).
alter table properties add column if not exists featured_until timestamptz;
