-- These two candidates were explicitly removed from the shared itinerary.
DELETE FROM visits
WHERE place_id IN ('custom_relation_10231144', 'custom_node_6815349305');

-- Lau Pa Sat and Skyline Luge now belong to the formal plan under their SAME
-- IDs, so remove only their candidate rows and preserve their visit records.
-- The other two rows are the removed Gardens by the Bay / old Ya Kun candidates.
DELETE FROM custom_places
WHERE id IN (
  'custom_relation_10231144',
  'custom_node_6815349305',
  'custom_way_45098520',
  'custom_way_478355767'
);

-- Lookup recommendations are derived from the plan and can be recomputed.
DELETE FROM search_results;
DELETE FROM search_cache;

-- Invalidate stale snapshots without seeding progress for a fresh database.
UPDATE progress_state
SET revision = revision + 1,
    updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
WHERE id = 1;
