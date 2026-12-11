-- Keep custom places with their original itinerary: the former airport day
-- moves from Day 19 to Day 20 when the NTU campus half-day is inserted.
CREATE TABLE custom_places_v2 (
  id TEXT PRIMARY KEY NOT NULL,
  name TEXT NOT NULL,
  lat REAL NOT NULL,
  lng REAL NOT NULL,
  kind TEXT NOT NULL CHECK (kind IN ('restaurant', 'attraction')),
  day_number INTEGER NOT NULL CHECK (day_number BETWEEN 1 AND 20),
  after_place_id TEXT,
  source_url TEXT NOT NULL,
  osm_type TEXT NOT NULL CHECK (osm_type IN ('node', 'way', 'relation')),
  osm_id TEXT NOT NULL,
  added_at TEXT NOT NULL
);
INSERT INTO custom_places_v2
  (id, name, lat, lng, kind, day_number, after_place_id, source_url, osm_type, osm_id, added_at)
SELECT id, name, lat, lng, kind,
  CASE WHEN day_number = 19 THEN 20 ELSE day_number END,
  after_place_id, source_url, osm_type, osm_id, added_at
FROM custom_places;
DROP TABLE custom_places;
ALTER TABLE custom_places_v2 RENAME TO custom_places;

-- Recommendations are derived from the route and must be recomputed for
-- the new campus day. This does not delete visits or saved custom places.
DELETE FROM search_results;
DELETE FROM search_cache;
