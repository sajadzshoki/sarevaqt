-- Booking-mode public `address` is the city/neighborhood label. Keep any street
-- text in `address_text` when that column is still empty.
UPDATE businesses
SET address_text = address
WHERE address_text = '' AND address <> '';

UPDATE businesses AS b
SET address = (
  SELECT CASE
    WHEN n.name IS NOT NULL AND n.name <> '' THEN c.name || '، ' || n.name
    ELSE c.name
  END
  FROM cities AS c
  LEFT JOIN neighborhoods AS n ON n.id = b.neighborhood_id
  WHERE c.id = b.city_id
)
WHERE b.mode = 'booking';
