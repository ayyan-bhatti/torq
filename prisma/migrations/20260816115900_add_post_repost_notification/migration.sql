-- Adds the 'post_repost' notification kind.
--
-- Kept in its own migration on purpose: `ALTER TYPE ... ADD VALUE` may not be
-- used by any statement in the transaction that added it. Isolating it here
-- guarantees the following migration (and the app) sees a committed value.
alter type "notification_type" add value if not exists 'post_repost';
