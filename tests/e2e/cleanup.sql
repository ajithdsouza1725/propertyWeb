-- Removes data created by the e2e suites. Pass the last real property id and
-- listing-code value:  psql -d propertyweb -v keep_max_id=92 -v keep_seq=42 -f cleanup.sql
begin;
create temp table t_props as select id from properties where id > :keep_max_id;
create temp table t_users as select id from users
  where email like 'deep.%@rohanreality.test' or email like 'e2e.%@rohanreality.test'
     or email like 'flow.%@rohanreality.test' or email like 'test.%@rohanreality.test';
delete from enquiry_activities where enquiry_id in (select id from enquiries where property_id in (select id from t_props) or user_id in (select id from t_users));
delete from enquiry_activities where enquiry_id in (select id from enquiries where email = 'visitor@rohanreality.test');
delete from enquiries where property_id in (select id from t_props) or user_id in (select id from t_users) or email = 'visitor@rohanreality.test';
delete from contact_messages where email = 'visitor@rohanreality.test';
delete from property_amenities where property_id in (select id from t_props);
delete from property_images where property_id in (select id from t_props);
delete from property_views where property_id in (select id from t_props);
delete from saved_properties where property_id in (select id from t_props) or user_id in (select id from t_users);
delete from properties where id in (select id from t_props);
delete from notifications where user_id in (select id from t_users);
delete from email_verification_tokens where user_id in (select id from t_users);
delete from password_reset_tokens where user_id in (select id from t_users);
delete from push_subscriptions where user_id in (select id from t_users);
delete from users where id in (select id from t_users);
delete from otp_codes;
select setval('property_listing_code_seq', :keep_seq);
commit;
