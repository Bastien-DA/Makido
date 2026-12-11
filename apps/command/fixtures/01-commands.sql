-- Demo commands, inserted by `pnpm fixtures` once the service has created
-- the schema (TypeORM migrations). Their lines are those of the article
-- fixtures (apps/article/fixtures), priced at command time. The request
-- hashes are fake: these commands were never sent by a kiosk.
-- Re-runnable: existing rows are kept.

INSERT INTO commands
  (id, "idempotencyKey", "requestHash", reference, "shortReference", "createdAt", "totalCents", items, "paymentConfirmed", "ticketSent")
VALUES
  -- Paid, ticket printed: a burger with a paid sauce
  ('22222222-2222-4222-8222-222222222201',
   'fixture-command-1',
   'fixture-hash-1',
   '2026-01-15-000000001', '000000001',
   '2026-01-15T11:58:12.000Z', 780,
   '[{"articleId": "11111111-1111-4111-8111-111111111101", "name": "Classic Cheese Burger", "quantity": 1, "unitPrice": 780, "ingredients": ["pain brioché", "steak haché", "cheddar", "oignons caramélisés", "sauce maison"], "customizations": [{"groupName": "Sauces", "optionName": "Ketchup", "quantity": 1, "includedQuantity": 0}]}]'::jsonb,
   true, true),
  -- Paid, ticket not sent yet (ticket service down): a menu, side and drink included
  ('22222222-2222-4222-8222-222222222202',
   'fixture-command-2',
   'fixture-hash-2',
   '2026-01-15-000000002', '000000002',
   '2026-01-15T12:04:40.000Z', 1090,
   '[{"articleId": "11111111-1111-4111-8111-111111111103", "name": "Menu Classic Cheese", "quantity": 1, "unitPrice": 1090, "ingredients": ["pain brioché", "steak haché", "cheddar", "oignons caramélisés", "sauce maison"], "customizations": [{"groupName": "Accompagnement", "optionName": "Frites maison", "quantity": 1, "includedQuantity": 1}, {"groupName": "Boisson", "optionName": "Cola zéro", "quantity": 1, "includedQuantity": 1}]}]'::jsonb,
   true, false),
  -- Waiting for its payment: two fries without sauce
  ('22222222-2222-4222-8222-222222222203',
   'fixture-command-3',
   'fixture-hash-3',
   '2026-01-15-000000003', '000000003',
   '2026-01-15T12:10:05.000Z', 640,
   '[{"articleId": "11111111-1111-4111-8111-111111111104", "name": "Frites Maison", "quantity": 2, "unitPrice": 320, "ingredients": ["pommes de terre", "sel"], "customizations": []}]'::jsonb,
   false, false)
ON CONFLICT (id) DO NOTHING;

-- The next command of that day gets 000000004
INSERT INTO command_counters (day, value) VALUES ('2026-01-15', 3)
ON CONFLICT (day) DO NOTHING;
