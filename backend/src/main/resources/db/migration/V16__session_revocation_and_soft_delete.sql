-- Tokens issued before this moment are rejected (set when a password changes).
ALTER TABLE users ADD COLUMN IF NOT EXISTS tokens_valid_after TIMESTAMPTZ;

-- Soft delete for listings: keeps enquiries, views and history when a listing is removed.
ALTER TABLE properties ADD COLUMN IF NOT EXISTS deleted_at TIMESTAMPTZ;
CREATE INDEX IF NOT EXISTS idx_properties_not_deleted ON properties (id) WHERE deleted_at IS NULL;
