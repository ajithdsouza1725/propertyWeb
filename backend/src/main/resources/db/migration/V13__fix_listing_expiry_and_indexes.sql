-- V11 tried to drop "properties_listing_status_check", but V1 named the original constraint
-- "properties_listing_check". That old constraint still rejects 'expired', so the nightly
-- ListingExpiryJob rolled back and no listing ever expired.
ALTER TABLE properties DROP CONSTRAINT IF EXISTS properties_listing_check;

-- Default public listing query: approved + active, newest first.
CREATE INDEX IF NOT EXISTS idx_properties_public_feed
  ON properties (approval_status, listing_status, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_password_reset_tokens_user
  ON password_reset_tokens (user_id);
