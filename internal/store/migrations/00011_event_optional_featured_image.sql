-- +goose Up
ALTER TABLE events ALTER COLUMN featured_image_asset_id DROP NOT NULL;

-- +goose Down
ALTER TABLE events ALTER COLUMN featured_image_asset_id SET NOT NULL;
