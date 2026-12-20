-- Follow Lau Pa Sat from the former Day 5 lunch to the Day 3 dinner.
-- Only its saved Day 5 descendants move; their IDs, anchors and visits stay intact.
WITH RECURSIVE moved_places(id) AS (
  SELECT id
  FROM custom_places
  WHERE day_number = 5
    AND after_place_id = 'custom_way_45098520'
  UNION
  SELECT child.id
  FROM custom_places AS child
  JOIN moved_places AS parent ON child.after_place_id = parent.id
  WHERE child.day_number = 5
)
UPDATE custom_places
SET day_number = 3
WHERE id IN (SELECT id FROM moved_places);

-- Search results contain route recommendations from before the dinner move.
DELETE FROM search_results;
DELETE FROM search_cache;

-- Refresh existing shared snapshots without creating state in a new database.
UPDATE progress_state
SET revision = revision + 1,
    updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
WHERE id = 1;
