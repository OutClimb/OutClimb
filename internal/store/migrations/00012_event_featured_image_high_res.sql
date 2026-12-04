-- +goose Up
ALTER TABLE events ADD COLUMN IF NOT EXISTS featured_image_high_res_asset_id bigint REFERENCES assets (id);

-- +goose Down
ALTER TABLE events DROP COLUMN IF EXISTS featured_image_high_res_asset_id;
