insert into public.leave_types (libelle, deduit)
values
  ('Maternité', null),
  ('Télétravail', null)
on conflict (libelle) do update
set deduit = excluded.deduit;