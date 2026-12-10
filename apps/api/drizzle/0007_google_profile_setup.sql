ALTER TABLE users ADD COLUMN profile_setup_complete INTEGER NOT NULL DEFAULT 1 CHECK (profile_setup_complete IN (0, 1));

-- Older Google signups could enter the app before supplying these choices.
UPDATE users SET profile_setup_complete = 0
WHERE auth_provider = 'google' AND role = 'student' AND (gender IS NULL OR birth_year IS NULL);
