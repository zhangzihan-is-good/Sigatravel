-- Merge the former airport Day 1 and East Coast Day 20 into Day 1,
-- then follow the newly requested nineteen-day order. Keep stable IDs,
-- insertion anchors, added-at values and every visit timestamp intact.
CREATE TABLE custom_places_v3 (
  id TEXT PRIMARY KEY NOT NULL,
  name TEXT NOT NULL,
  lat REAL NOT NULL,
  lng REAL NOT NULL,
  kind TEXT NOT NULL CHECK (kind IN ('restaurant', 'attraction')),
  day_number INTEGER NOT NULL CHECK (day_number BETWEEN 1 AND 19),
  after_place_id TEXT,
  source_url TEXT NOT NULL,
  osm_type TEXT NOT NULL CHECK (osm_type IN ('node', 'way', 'relation')),
  osm_id TEXT NOT NULL,
  added_at TEXT NOT NULL
);
INSERT INTO custom_places_v3
  (id, name, lat, lng, kind, day_number, after_place_id, source_url, osm_type, osm_id, added_at)
SELECT id, name, lat, lng, kind,
  CASE day_number
    WHEN 1 THEN 1
    WHEN 2 THEN 5
    WHEN 3 THEN 7
    WHEN 4 THEN 8
    WHEN 5 THEN 9
    WHEN 6 THEN 10
    WHEN 7 THEN 11
    WHEN 8 THEN 12
    WHEN 9 THEN 2
    WHEN 10 THEN 13
    WHEN 11 THEN 14
    WHEN 12 THEN 6
    WHEN 13 THEN 15
    WHEN 14 THEN 3
    WHEN 15 THEN 16
    WHEN 16 THEN 17
    WHEN 17 THEN 18
    WHEN 18 THEN 4
    WHEN 19 THEN 19
    WHEN 20 THEN 1
    ELSE day_number
  END,
  after_place_id, source_url, osm_type, osm_id, added_at
FROM custom_places;
DROP TABLE custom_places;
ALTER TABLE custom_places_v3 RENAME TO custom_places;

-- Recompute cached recommendations that refer to the former day numbers.
DELETE FROM search_results;
DELETE FROM search_cache;

-- Refresh existing shared snapshots, leaving an unused database unseeded.
UPDATE progress_state
SET revision = revision + 1,
    updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
WHERE id = 1;
