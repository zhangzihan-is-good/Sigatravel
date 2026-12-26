-- Swap Days 4/9 and 6/13, then move the former Days 10-12
-- forward two positions. A single CASE update prevents swap collisions.
-- Keep all stable IDs, insertion anchors, place metadata and visit times.
UPDATE custom_places
SET day_number = CASE day_number
  WHEN 4 THEN 12
  WHEN 6 THEN 13
  WHEN 8 THEN 11
  WHEN 9 THEN 4
  WHEN 10 THEN 8
  WHEN 11 THEN 9
  WHEN 12 THEN 10
  WHEN 13 THEN 6
  ELSE day_number
END;

-- Cached search recommendations refer to the preceding day order.
DELETE FROM search_results;
DELETE FROM search_cache;

-- Existing clients must refresh their shared snapshots; unused storage stays empty.
UPDATE progress_state
SET revision = revision + 1,
    updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
WHERE id = 1;
