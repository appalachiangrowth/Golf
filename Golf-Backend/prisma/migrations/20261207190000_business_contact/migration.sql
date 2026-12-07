-- Salem Golf Zone business contact defaults.
-- Data-only: fills the phone, address, email and map link of the saved
-- "contact" section ONLY where they are still empty, so anything already
-- entered in the Admin Panel is kept. (Fresh databases get these values
-- from `npx prisma db seed`.)
UPDATE "SiteContent"
SET "data" = "data"
    || CASE WHEN COALESCE("data"->>'phone', '') = '' THEN '{"phone": "(540) 378-6402"}'::jsonb ELSE '{}'::jsonb END
    || CASE WHEN COALESCE("data"->>'address', '') = '' THEN '{"address": "200 E 4th St, Salem, VA 24153"}'::jsonb ELSE '{}'::jsonb END
    || CASE WHEN COALESCE("data"->>'email', '') = '' THEN '{"email": "info@salemgolfzone.com"}'::jsonb ELSE '{}'::jsonb END
    || CASE WHEN COALESCE("data"->>'mapUrl', '') = '' AND COALESCE("data"->>'address', '') = ''
            THEN '{"mapUrl": "https://www.google.com/maps/search/?api=1&query=200%20E%204th%20St%2C%20Salem%2C%20VA%2024153"}'::jsonb ELSE '{}'::jsonb END,
    "updatedAt" = NOW()
WHERE "key" = 'contact'
  AND (COALESCE("data"->>'phone', '') = '' OR COALESCE("data"->>'address', '') = '' OR COALESCE("data"->>'email', '') = '');
