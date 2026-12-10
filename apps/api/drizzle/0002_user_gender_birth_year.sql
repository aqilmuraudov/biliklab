-- =============================================================================
-- Tusi — şagird profilinə cins və doğum ili (qeydiyyatda, ixtiyari)
-- =============================================================================

ALTER TABLE users ADD COLUMN gender TEXT CHECK (gender IN ('male', 'female'));
ALTER TABLE users ADD COLUMN birth_year INTEGER;
