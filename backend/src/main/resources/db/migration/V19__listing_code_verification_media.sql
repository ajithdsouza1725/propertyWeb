-- Listing code, verification record, availability date, video and floor plans.
-- Additive only: every column is nullable or has a default, existing rows are backfilled.

-- 1. Listing code: RR-<year>-<seq>, e.g. RR-2026-0042. One global sequence keeps codes unique.
CREATE SEQUENCE IF NOT EXISTS property_listing_code_seq START WITH 1;

CREATE OR REPLACE FUNCTION next_listing_code() RETURNS text
LANGUAGE plpgsql AS $$
DECLARE
  n bigint := nextval('property_listing_code_seq');
BEGIN
  RETURN 'RR-' || to_char(now() AT TIME ZONE 'Asia/Kolkata', 'YYYY') || '-'
      || lpad(n::text, greatest(4, length(n::text)), '0');
END;
$$;

ALTER TABLE properties ADD COLUMN IF NOT EXISTS listing_code text;

-- Backfill existing listings (including soft-deleted ones) in id order, year from created_at.
WITH numbered AS (
  SELECT id, created_at, nextval('property_listing_code_seq') AS n
    FROM (SELECT id, created_at FROM properties WHERE listing_code IS NULL ORDER BY id) ordered
)
UPDATE properties p
   SET listing_code = 'RR-' || to_char(numbered.created_at AT TIME ZONE 'Asia/Kolkata', 'YYYY') || '-'
                      || lpad(numbered.n::text, greatest(4, length(numbered.n::text)), '0')
  FROM numbered
 WHERE p.id = numbered.id;

ALTER TABLE properties ALTER COLUMN listing_code SET DEFAULT next_listing_code();
ALTER TABLE properties ALTER COLUMN listing_code SET NOT NULL;
CREATE UNIQUE INDEX IF NOT EXISTS properties_listing_code_key ON properties (listing_code);

-- 2. Verification record (notes are internal, never shown publicly).
ALTER TABLE properties ADD COLUMN IF NOT EXISTS verified_at timestamptz;
ALTER TABLE properties ADD COLUMN IF NOT EXISTS verified_by bigint REFERENCES users(id) ON DELETE SET NULL;
ALTER TABLE properties ADD COLUMN IF NOT EXISTS verification_docs jsonb;
ALTER TABLE properties ADD COLUMN IF NOT EXISTS verification_notes text;

-- 3. Rent availability date.
ALTER TABLE properties ADD COLUMN IF NOT EXISTS available_from date;

-- 4. Video walkthrough and floor plan images.
ALTER TABLE properties ADD COLUMN IF NOT EXISTS video_url text;
ALTER TABLE properties ADD COLUMN IF NOT EXISTS floor_plan_urls jsonb;
