-- +goose Up
CREATE TABLE IF NOT EXISTS pages (
    id bigserial PRIMARY KEY,
    created_at timestamptz,
    updated_at timestamptz,
    deleted_at timestamptz,
    created_by text NOT NULL,
    updated_by text,
    deleted_by text,
    name text NOT NULL,
    slug varchar(255) NOT NULL,
    published_at timestamptz,
    og_title text NOT NULL DEFAULT '',
    og_description text NOT NULL DEFAULT '',
    og_image_asset_id bigint REFERENCES assets (id) ON DELETE SET NULL,
    og_image_alt_text text NOT NULL DEFAULT ''
);
CREATE UNIQUE INDEX IF NOT EXISTS uni_pages_slug ON pages (slug) WHERE deleted_at IS NULL;
CREATE INDEX IF NOT EXISTS idx_pages_deleted_at ON pages (deleted_at);
CREATE INDEX IF NOT EXISTS idx_pages_published_at ON pages (published_at);

CREATE TABLE IF NOT EXISTS page_sections (
    id bigserial PRIMARY KEY,
    page_id bigint NOT NULL REFERENCES pages (id) ON DELETE CASCADE,
    position integer NOT NULL,
    theme varchar(16) NOT NULL,
    layout varchar(32) NOT NULL,
    bottom_divider varchar(16) NOT NULL,
    UNIQUE (page_id, position)
);

CREATE TABLE IF NOT EXISTS page_blocks (
    id bigserial PRIMARY KEY,
    page_section_id bigint NOT NULL REFERENCES page_sections (id) ON DELETE CASCADE,
    column_index integer NOT NULL,
    type varchar(32) NOT NULL,
    asset_id bigint REFERENCES assets (id) ON DELETE SET NULL,
    high_res_asset_id bigint REFERENCES assets (id) ON DELETE SET NULL,
    form_id bigint REFERENCES forms (id) ON DELETE SET NULL,
    options jsonb NOT NULL DEFAULT '{}',
    UNIQUE (page_section_id, column_index)
);

INSERT INTO pages (created_at, updated_at, created_by, updated_by, name, slug, published_at)
SELECT NOW(), NOW(), 'system', 'system', 'Home', '', NOW()
WHERE NOT EXISTS (
    SELECT 1 FROM pages WHERE slug = '' AND deleted_at IS NULL
);

INSERT INTO permissions (role_id, level, entity)
SELECT r.id, 2, 'page'
FROM roles r
WHERE r.name = 'Admin'
  AND NOT EXISTS (
    SELECT 1 FROM permissions p
    WHERE p.role_id = r.id AND p.entity = 'page'
  );

-- +goose Down
DELETE FROM permissions WHERE entity = 'page';
DROP TABLE IF EXISTS page_blocks;
DROP TABLE IF EXISTS page_sections;
DROP TABLE IF EXISTS pages;
