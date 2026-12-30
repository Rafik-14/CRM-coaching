-- Deliberately empty since 24 Dec 2026 (audit). This was the one-time cleanup before delivery: it deleted every CRM
-- contact except « Test Livraison ». Databases that already ran it are not affected (a migration never runs twice);
-- any other database could hold real contacts, which a deployment must never delete.
SELECT 1;
