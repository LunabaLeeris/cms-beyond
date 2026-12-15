-- Provision an isolated PostgreSQL test database for automated integration tests
-- so running tests never modifies or wipes local development data.
SELECT 'CREATE DATABASE beyond_ai_cms_test'
WHERE NOT EXISTS (
  SELECT FROM pg_database WHERE datname = 'beyond_ai_cms_test'
)\gexec
