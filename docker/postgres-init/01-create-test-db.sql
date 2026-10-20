-- Separate database for integration tests.
-- Runs only when the data volume is first initialized. If the volume already
-- exists, create it by hand:
--   docker compose exec db psql -U postgres -c "CREATE DATABASE naticake_test;"
CREATE DATABASE naticake_test;