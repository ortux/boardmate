-- BoardMate Seed Script: Supported Examination Boards & Editable Sample Presets
-- NOTE: All exam dates in presets are clearly marked as SAMPLE schedules (is_verified = FALSE).
-- Students must verify official board timetables and edit dates accordingly.

INSERT INTO boards (name, country, is_active) VALUES
  ('CBSE', 'India', TRUE),
  ('ICSE', 'India', TRUE),
  ('ISC', 'India', TRUE),
  ('State Board', 'India', TRUE),
  ('Other', 'International', TRUE)
ON CONFLICT (name) DO NOTHING;
