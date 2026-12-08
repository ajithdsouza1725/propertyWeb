-- Removes the dummy data added on 2026-12-05 for demos.
-- Run: psql -h localhost -U postgres -d propertyweb -f scripts/remove-sample-data.sql
-- Sample listings are tagged extra_fields.sample = true; sample enquiries end with "(sample)".
-- Photo files stay in ~/.mangalorehomes/uploads (p_sample_*.jpg, p_photo_*.jpg); delete them by hand if wanted.
-- Note: existing listings also had their SVG placeholders replaced with stock photos (p_photo_*.jpg);
-- this script leaves those photos in place. Restore the full DB from
-- ~/Documents/Ajith/_backups/propertyweb-db-before-dummy-2026-12-05.sql.gz to undo everything.
-- Sample project details live in propertyweb/src/lib/project-samples.ts and public/projects/: delete or replace them.
BEGIN;
DELETE FROM enquiry_activities WHERE enquiry_id IN (SELECT id FROM enquiries WHERE message LIKE '%(sample)');
DELETE FROM enquiries WHERE message LIKE '%(sample)';
DELETE FROM enquiry_activities WHERE enquiry_id IN (
  SELECT e.id FROM enquiries e JOIN properties p ON p.id = e.property_id WHERE p.extra_fields->>'sample' = 'true');
DELETE FROM enquiries WHERE property_id IN (SELECT id FROM properties WHERE extra_fields->>'sample' = 'true');
DELETE FROM saved_properties WHERE property_id IN (SELECT id FROM properties WHERE extra_fields->>'sample' = 'true');
DELETE FROM property_views WHERE property_id IN (SELECT id FROM properties WHERE extra_fields->>'sample' = 'true');
DELETE FROM property_amenities WHERE property_id IN (SELECT id FROM properties WHERE extra_fields->>'sample' = 'true');
DELETE FROM property_images WHERE property_id IN (SELECT id FROM properties WHERE extra_fields->>'sample' = 'true');
DELETE FROM properties WHERE extra_fields->>'sample' = 'true';
COMMIT;
