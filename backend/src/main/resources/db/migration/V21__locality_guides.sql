-- Area guide shown on each public locality page. All columns are optional; list fields hold one
-- item per line. Additive and nullable so older backend builds on the same database keep working.
ALTER TABLE localities ADD COLUMN IF NOT EXISTS guide_intro TEXT;
ALTER TABLE localities ADD COLUMN IF NOT EXISTS schools TEXT;
ALTER TABLE localities ADD COLUMN IF NOT EXISTS hospitals TEXT;
ALTER TABLE localities ADD COLUMN IF NOT EXISTS commute TEXT;
ALTER TABLE localities ADD COLUMN IF NOT EXISTS upcoming TEXT;

-- Starter text for three central areas, limited to widely known landmarks. Everything else is left
-- empty for the team to fill in (and check) from Admin -> Locations. Never overwrites edits.
UPDATE localities SET
  guide_intro = 'A largely residential area in central Mangalore, known for Kadri Park and the historic Kadri Manjunath Temple.',
  commute = E'Served by Mangalore city bus routes\nA short drive to Hampankatta and the city centre'
WHERE slug = 'kadri' AND guide_intro IS NULL AND commute IS NULL;

UPDATE localities SET
  guide_intro = 'The commercial heart of Mangalore, with shops, banks and government offices around the Hampankatta junction.',
  schools = 'University College Mangalore',
  hospitals = 'Government Wenlock Hospital',
  commute = E'Close to the State Bank city bus stand\nMangalore Central railway station nearby'
WHERE slug = 'hampankatta' AND guide_intro IS NULL AND schools IS NULL AND hospitals IS NULL AND commute IS NULL;

UPDATE localities SET
  guide_intro = 'A residential and commercial area in central Mangalore, home to the city''s KSRTC bus station.',
  commute = E'KSRTC bus station at Bejai for intercity and interstate buses\nServed by Mangalore city bus routes'
WHERE slug = 'bejai' AND guide_intro IS NULL AND commute IS NULL;
