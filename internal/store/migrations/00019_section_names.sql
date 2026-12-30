-- +goose Up
ALTER TABLE page_sections ADD COLUMN IF NOT EXISTS name text NOT NULL DEFAULT '';

-- +goose Down
ALTER TABLE page_sections DROP COLUMN IF EXISTS name;
