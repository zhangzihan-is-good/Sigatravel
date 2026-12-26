-- Move former Days 7-10 to Days 6-9 and put former Day 6 at Day 10.
-- Apply the cycle once, keeping saved metadata, anchors and visit times intact.
UPDATE custom_places
SET day_number = CASE day_number
  WHEN 6 THEN 10
  WHEN 7 THEN 6
  WHEN 8 THEN 7
  WHEN 9 THEN 8
  WHEN 10 THEN 9
  ELSE day_number
END;

-- Move saved additions anchored after the rescheduled meals and evening stop. Only
-- descendants on the meal's preceding day follow it; unrelated or cross-day
-- branches keep their place. UNION terminates malformed cycles safely.
WITH RECURSIVE
meal_moves(place_id, from_day, to_day) AS (
  VALUES
    ('tanjong_beach_club', 15, 3),
    ('scissors_cut_vivocity', 3, 4),
    ('yy_kafei_dian', 16, 8),
    ('chin_chin_eating_house', 16, 10),
    ('tiong_bahru_yong_tao_hu', 17, 6),
    ('keng_eng_kee_alexandra', 17, 7),
    ('nutmeg_clove', 16, 2)
),
meal_descendants(id, from_day, to_day) AS MATERIALIZED (
  SELECT place.id, move.from_day, move.to_day
  FROM custom_places AS place
  JOIN meal_moves AS move ON place.after_place_id = move.place_id
  WHERE place.day_number = move.from_day
  UNION
  SELECT child.id, parent.from_day, parent.to_day
  FROM custom_places AS child
  JOIN meal_descendants AS parent ON child.after_place_id = parent.id
  WHERE child.day_number = parent.from_day
)
UPDATE custom_places
SET day_number = (SELECT moved.to_day FROM meal_descendants AS moved WHERE moved.id = custom_places.id)
WHERE id IN (SELECT id FROM meal_descendants);

-- Invalidate recommendations computed for the preceding day order.
DELETE FROM search_results;
DELETE FROM search_cache;

-- Refresh existing snapshots without creating state in unused storage.
UPDATE progress_state
SET revision = revision + 1,
    updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
WHERE id = 1;
