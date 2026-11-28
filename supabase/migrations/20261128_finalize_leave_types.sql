insert into public.leave_types (libelle, deduit, justificatif_obligatoire)
values
  ('Maternité', null, true),
  ('Télétravail', null, false)
on conflict (libelle) do update
set
  deduit = excluded.deduit,
  justificatif_obligatoire = excluded.justificatif_obligatoire;

do $$
declare
  ancien_id integer;
  nouveau_id integer;
begin
  select id into ancien_id
  from public.leave_types
  where libelle = 'Congé Maternité';

  select id into nouveau_id
  from public.leave_types
  where libelle = 'Maternité';

  if ancien_id is not null and nouveau_id is not null and ancien_id <> nouveau_id then
    update public.leave_requests
    set type_id = nouveau_id
    where type_id = ancien_id;

    delete from public.leave_types
    where id = ancien_id;
  end if;
end;
$$;

create or replace function public.valider_nouvelle_demande()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  libelle_type text;
  justificatif_requis boolean;
begin
  select libelle, justificatif_obligatoire
  into libelle_type, justificatif_requis
  from public.leave_types
  where id = new.type_id;

  if libelle_type not in (
    'Congé annuel',
    'Permission',
    'Maladie',
    'Maternité',
    'Paternité',
    'Télétravail'
  ) then
    raise exception 'Ce type de demande n’est plus disponible.';
  end if;

  if justificatif_requis and new.justificatif_path is null then
    raise exception 'Un justificatif est obligatoire pour ce type de demande.';
  end if;

  if libelle_type = 'Permission' then
    if new.date_fin <> new.date_debut
      or new.heure_debut is null
      or new.heure_fin is null
      or new.heure_fin <= new.heure_debut then
      raise exception 'La date et les heures de la permission sont obligatoires.';
    end if;
  elsif new.heure_debut is not null or new.heure_fin is not null then
    raise exception 'Les heures sont réservées aux permissions.';
  end if;

  if not exists (
    select 1
    from public.profiles p
    where p.id = new.agent_id
      and p.role in ('agent', 'manager')
      and p.manager_id is not null
  ) then
    raise exception 'Votre Manager doit être associé à votre compte avant l’envoi.';
  end if;

  return new;
end;
$$;

drop policy if exists "lecture: soi, manager, RH" on storage.objects;
drop policy if exists "justificatifs visibles par manager et RH" on storage.objects;
drop policy if exists "justificatifs réservés au RH" on storage.objects;
create policy "justificatifs réservés au RH" on storage.objects
  for select to authenticated
  using (
    bucket_id = 'justificatifs'
    and public.my_role() = 'rh'
  );

notify pgrst, 'reload schema';
