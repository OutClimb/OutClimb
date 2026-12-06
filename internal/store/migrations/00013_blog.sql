-- +goose Up
CREATE TABLE IF NOT EXISTS posts (
    id bigserial PRIMARY KEY,
    created_at timestamptz,
    updated_at timestamptz,
    deleted_at timestamptz,
    created_by text NOT NULL,
    updated_by text,
    deleted_by text,
    title text NOT NULL,
    slug varchar(255) NOT NULL,
    published_at timestamptz NOT NULL,
    featured_image_asset_id bigint REFERENCES assets (id) ON DELETE SET NULL,
    featured_image_high_res_asset_id bigint REFERENCES assets (id) ON DELETE SET NULL,
    featured_image_alt_text text NOT NULL,
    excerpt text NOT NULL,
    body text NOT NULL
);
CREATE UNIQUE INDEX IF NOT EXISTS uni_posts_slug ON posts (slug) WHERE deleted_at IS NULL;
CREATE INDEX IF NOT EXISTS idx_posts_deleted_at ON posts (deleted_at);
CREATE INDEX IF NOT EXISTS idx_posts_published_at ON posts (published_at);

CREATE TABLE IF NOT EXISTS post_tags (
    post_id bigint NOT NULL REFERENCES posts (id) ON DELETE CASCADE,
    tag_id bigint NOT NULL REFERENCES tags (id) ON DELETE CASCADE,
    PRIMARY KEY (post_id, tag_id)
);
CREATE INDEX IF NOT EXISTS idx_post_tags_tag_id ON post_tags (tag_id);

CREATE TABLE IF NOT EXISTS post_links (
    id bigserial PRIMARY KEY,
    post_id bigint NOT NULL REFERENCES posts (id) ON DELETE CASCADE,
    position integer NOT NULL,
    label text NOT NULL,
    url text NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_post_links_post_id ON post_links (post_id);

INSERT INTO permissions (role_id, level, entity)
SELECT r.id, 2, 'post'
FROM roles r
WHERE r.name = 'Admin'
  AND NOT EXISTS (
    SELECT 1 FROM permissions p
    WHERE p.role_id = r.id AND p.entity = 'post'
  );

-- +goose Down
DELETE FROM permissions WHERE entity = 'post';
DROP TABLE IF EXISTS post_links;
DROP TABLE IF EXISTS post_tags;
DROP TABLE IF EXISTS posts;
