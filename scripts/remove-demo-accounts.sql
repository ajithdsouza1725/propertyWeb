-- Go-live: removes the demo/test accounts (…@rohanreality.test and …@test.local).
-- Listings they own are moved to the admin account (not deleted), so no live
-- listing disappears. Run AFTER a backup:
--   ./scripts/backup.sh && psql -d propertyweb -v admin_email=admin@mangalorehomes.local -f scripts/remove-demo-accounts.sql
\set ON_ERROR_STOP on
begin;
create temp table t_demo as
  select id from users where email like '%@rohanreality.test' or email like '%@test.local';
create temp table t_admin as select id from users where email = :'admin_email' and role = 'admin';
do $$ begin
  if (select count(*) from t_admin) <> 1 then raise exception 'admin account not found'; end if;
end $$;

update properties set user_id = (select id from t_admin) where user_id in (select id from t_demo);
update properties set verified_by = null where verified_by in (select id from t_demo);
update enquiries set assigned_sales_id = null where assigned_sales_id in (select id from t_demo);
update enquiries set assigned_seller_id = null where assigned_seller_id in (select id from t_demo);
update enquiries set user_id = null where user_id in (select id from t_demo);
update enquiry_activities set user_id = null where user_id in (select id from t_demo);
update property_views set user_id = null where user_id in (select id from t_demo);
delete from saved_properties where user_id in (select id from t_demo);
delete from saved_searches where user_id in (select id from t_demo);
delete from notifications where user_id in (select id from t_demo);
delete from push_subscriptions where user_id in (select id from t_demo);
delete from email_verification_tokens where user_id in (select id from t_demo);
delete from password_reset_tokens where user_id in (select id from t_demo);
delete from users where id in (select id from t_demo);
select count(*) as demo_accounts_removed from t_demo;
commit;
