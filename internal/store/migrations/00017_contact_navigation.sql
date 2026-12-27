-- +goose Up
INSERT INTO navigation_links (created_at, created_by, menu, position, label, url)
VALUES
    (NOW(), 'system', 'contact', 0, '(612) 440-9209', 'tel:+16124409209'),
    (NOW(), 'system', 'contact', 1, 'info@outclimb.gay', 'mailto:info@outclimb.gay'),
    (NOW(), 'system', 'footer', 0, 'Privacy Policy', 'https://outclimb.gay/privacy-policy');

-- +goose Down
DELETE FROM navigation_links WHERE menu = 'contact' OR menu = 'footer';
