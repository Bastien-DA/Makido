-- Status times of the demo commands (01-commands.sql), for the stats export.
-- Re-runnable: existing rows are kept.

INSERT INTO command_stats
  ("commandId", "paidAt", "ticketSentAt", "readyAt", "collectedAt")
VALUES
  -- Paid, ticket printed, cooked in 6 minutes, collected 2 minutes later
  ('22222222-2222-4222-8222-222222222201',
   '2026-01-15T11:59:02.000Z', '2026-01-15T11:59:05.000Z',
   '2026-01-15T12:05:02.000Z', '2026-01-15T12:07:10.000Z'),
  -- Paid, ticket not sent yet, still in the kitchen
  ('22222222-2222-4222-8222-222222222202',
   '2026-01-15T12:05:31.000Z', NULL, NULL, NULL)
ON CONFLICT ("commandId") DO NOTHING;
