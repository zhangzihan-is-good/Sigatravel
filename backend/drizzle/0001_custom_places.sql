CREATE TABLE custom_places (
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
