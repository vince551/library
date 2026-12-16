ALTER TABLE library_posts ADD COLUMN IF NOT EXISTS category VARCHAR(80) NOT NULL DEFAULT 'General';
ALTER TABLE library_posts ADD COLUMN IF NOT EXISTS excerpt VARCHAR(280);
ALTER TABLE library_posts ADD COLUMN IF NOT EXISTS image_url TEXT;
ALTER TABLE library_posts ADD COLUMN IF NOT EXISTS is_featured BOOLEAN NOT NULL DEFAULT FALSE;
ALTER TABLE library_posts ADD COLUMN IF NOT EXISTS updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW();
CREATE INDEX IF NOT EXISTS idx_library_posts_featured_published ON library_posts (is_featured DESC, published_at DESC) WHERE status = 'published';
