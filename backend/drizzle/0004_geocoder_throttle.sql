CREATE TABLE geocoder_throttle (id INTEGER PRIMARY KEY CHECK (id = 1), next_allowed_at INTEGER NOT NULL, lock_token TEXT);
