-- Allow unrestricted librarian-entered text for e-book metadata.
-- Existing values are preserved; only the storage types are widened.
ALTER TABLE books
  ALTER COLUMN title TYPE TEXT,
  ALTER COLUMN author TYPE TEXT;

ALTER TABLE categories
  ALTER COLUMN name TYPE TEXT;
