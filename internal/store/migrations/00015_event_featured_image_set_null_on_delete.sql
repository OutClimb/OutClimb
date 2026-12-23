-- +goose Up
ALTER TABLE events DROP CONSTRAINT IF EXISTS events_featured_image_asset_id_fkey;
ALTER TABLE events ADD CONSTRAINT events_featured_image_asset_id_fkey
    FOREIGN KEY (featured_image_asset_id) REFERENCES assets (id) ON DELETE SET NULL;

ALTER TABLE events DROP CONSTRAINT IF EXISTS events_featured_image_high_res_asset_id_fkey;
ALTER TABLE events ADD CONSTRAINT events_featured_image_high_res_asset_id_fkey
    FOREIGN KEY (featured_image_high_res_asset_id) REFERENCES assets (id) ON DELETE SET NULL;

-- +goose Down
ALTER TABLE events DROP CONSTRAINT IF EXISTS events_featured_image_high_res_asset_id_fkey;
ALTER TABLE events ADD CONSTRAINT events_featured_image_high_res_asset_id_fkey
    FOREIGN KEY (featured_image_high_res_asset_id) REFERENCES assets (id);

ALTER TABLE events DROP CONSTRAINT IF EXISTS events_featured_image_asset_id_fkey;
ALTER TABLE events ADD CONSTRAINT events_featured_image_asset_id_fkey
    FOREIGN KEY (featured_image_asset_id) REFERENCES assets (id);
