-- When the "is this listing still available?" reminder was last sent to the owner.
ALTER TABLE properties ADD COLUMN IF NOT EXISTS expiry_reminded_at TIMESTAMPTZ;
