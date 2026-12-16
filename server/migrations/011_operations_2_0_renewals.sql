-- AMG Library Operations 2.0: loan renewals and reservation lifecycle metadata.
ALTER TABLE loans ADD COLUMN IF NOT EXISTS renewals_used integer NOT NULL DEFAULT 0;
ALTER TABLE loans ADD COLUMN IF NOT EXISTS renewed_at timestamptz;
ALTER TABLE loans ADD CONSTRAINT loans_renewals_used_check CHECK (renewals_used >= 0 AND renewals_used <= 2);
ALTER TABLE reservations ADD COLUMN IF NOT EXISTS expires_at timestamptz;
ALTER TABLE reservations ADD COLUMN IF NOT EXISTS fulfilled_at timestamptz;
CREATE INDEX IF NOT EXISTS loans_member_active_due_idx ON loans (member_id, due_at) WHERE status IN ('active', 'overdue');
CREATE INDEX IF NOT EXISTS reservations_book_queue_idx ON reservations (book_id, created_at) WHERE status = 'pending';
