-- +goose Up
ALTER TABLE posts ADD COLUMN IF NOT EXISTS authored_by text;

-- +goose Down
ALTER TABLE posts DROP COLUMN IF EXISTS authored_by;
