-- Add provenance to the existing attendance event ledger.
-- Safe and additive: existing visits remain attributed to the librarian scanner.
BEGIN;
ALTER TABLE attendance_records
  ADD COLUMN IF NOT EXISTS source TEXT NOT NULL DEFAULT 'librarian-scanner';
ALTER TABLE attendance_records
  DROP CONSTRAINT IF EXISTS attendance_records_source_check;
ALTER TABLE attendance_records
  ADD CONSTRAINT attendance_records_source_check
  CHECK (source IN ('librarian-scanner', 'member-portal'));
CREATE INDEX IF NOT EXISTS attendance_records_member_source_scanned_idx
  ON attendance_records (member_id, source, scanned_at DESC);
COMMIT;
