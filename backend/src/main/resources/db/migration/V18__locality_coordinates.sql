-- Approximate centre of each area, used to place listings without their own coordinates on the map.
ALTER TABLE localities ADD COLUMN IF NOT EXISTS latitude DOUBLE PRECISION;
ALTER TABLE localities ADD COLUMN IF NOT EXISTS longitude DOUBLE PRECISION;

UPDATE localities l SET latitude = v.lat, longitude = v.lng
FROM (VALUES
  ('kadri', 12.8862, 74.8560), ('bejai', 12.8893, 74.8418), ('kottara', 12.9095, 74.8435),
  ('attavar', 12.8640, 74.8520), ('surathkal', 13.0080, 74.7960), ('lalbagh', 12.8826, 74.8395),
  ('derebail', 12.9010, 74.8490), ('bondel', 12.9160, 74.8620), ('valencia', 12.8580, 74.8580),
  ('kulur', 12.9260, 74.8330), ('mg-road', 12.8890, 74.8410), ('moodbidri', 13.0670, 74.9950),
  ('kulshekar', 12.8800, 74.8780), ('pumpwell', 12.8650, 74.8640), ('kavoor', 12.9300, 74.8580),
  ('bantwal', 12.8900, 75.0350), ('balmatta', 12.8690, 74.8490), ('hampankatta', 12.8680, 74.8420)
) AS v(slug, lat, lng)
WHERE l.slug = v.slug AND l.latitude IS NULL;
