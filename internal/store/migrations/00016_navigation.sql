-- +goose Up
CREATE TABLE IF NOT EXISTS navigation_links (
    id bigserial PRIMARY KEY,
    created_at timestamptz,
    created_by text NOT NULL,
    menu varchar(32) NOT NULL,
    position integer NOT NULL,
    label text NOT NULL,
    url text NOT NULL
);

INSERT INTO navigation_links (created_at, created_by, menu, position, label, url)
VALUES
    (NOW(), 'system', 'header', 0, 'Events', 'https://events.outclimb.gay'),
    (NOW(), 'system', 'header', 1, 'About Us', 'https://outclimb.gay/about-us'),
    (NOW(), 'system', 'header', 2, 'Community', 'https://outclimb.gay/community'),
    (NOW(), 'system', 'header', 3, 'Blog', 'https://blog.outclimb.gay'),
    (NOW(), 'system', 'header', 4, 'Contact', 'https://outclimb.gay/contact'),
    (NOW(), 'system', 'explore', 0, 'Events', 'https://events.outclimb.gay'),
    (NOW(), 'system', 'explore', 1, 'About Us', 'https://outclimb.gay/about-us'),
    (NOW(), 'system', 'explore', 2, 'Community', 'https://outclimb.gay/community'),
    (NOW(), 'system', 'explore', 3, 'Blog', 'https://blog.outclimb.gay'),
    (NOW(), 'system', 'explore', 4, 'Donate', 'https://donate.outclimb.gay'),
    (NOW(), 'system', 'social', 0, 'Instagram', 'https://www.instagram.com/outclimbmn'),
    (NOW(), 'system', 'social', 1, 'Discord', 'https://discord.gg/tf76tqW8Ae');

INSERT INTO permissions (role_id, level, entity)
SELECT r.id, 2, 'navigation'
FROM roles r
WHERE r.name = 'Admin'
  AND NOT EXISTS (
    SELECT 1 FROM permissions p
    WHERE p.role_id = r.id AND p.entity = 'navigation'
  );

-- +goose Down
DELETE FROM permissions WHERE entity = 'navigation';
DROP TABLE IF EXISTS navigation_links;
