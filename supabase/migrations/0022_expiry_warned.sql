-- Marca cuándo se le avisó al prestador que su plan está por vencer.
-- Así el aviso sale una sola vez aunque el mail falle un día y se reintente al siguiente.
alter table subscriptions add column if not exists expiry_warned_at timestamptz;
