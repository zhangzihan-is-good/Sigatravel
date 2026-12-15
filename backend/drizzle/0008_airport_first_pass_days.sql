-- Move each saved place with its original day when the airport becomes Day 1
-- and the three Mandai visits become consecutive Days 6, 7 and 8.
-- Keep place IDs, visit timestamps and insertion anchors unchanged.
UPDATE custom_places
SET day_number = CASE day_number
  WHEN 1 THEN 2
  WHEN 2 THEN 3
  WHEN 3 THEN 4
  WHEN 4 THEN 5
  WHEN 5 THEN 6
  WHEN 6 THEN 10
  WHEN 7 THEN 11
  WHEN 8 THEN 12
  WHEN 9 THEN 7
  WHEN 10 THEN 13
  WHEN 11 THEN 14
  WHEN 12 THEN 15
  WHEN 13 THEN 8
  WHEN 14 THEN 16
  WHEN 15 THEN 17
  WHEN 16 THEN 18
  WHEN 17 THEN 19
  WHEN 18 THEN 20
  WHEN 19 THEN 9
  WHEN 20 THEN 1
  ELSE day_number
END;

-- Search recommendations contain day numbers from the old route order.
DELETE FROM search_results;
DELETE FROM search_cache;

-- Refresh existing shared snapshots without seeding progress in a new DB.
UPDATE progress_state
SET revision = revision + 1,
    updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
WHERE id = 1;
