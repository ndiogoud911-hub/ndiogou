alter table public.leave_types
  add column if not exists justificatif_obligatoire boolean not null default false;

update public.leave_types
set justificatif_obligatoire = true
where lower(libelle) in ('congé maladie', 'maladie / médical', 'congé maternité');