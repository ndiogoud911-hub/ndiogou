alter table public.profiles
  add column if not exists prenom text,
  add column if not exists email text,
  add column if not exists consentement boolean not null default false;

update public.profiles
set email = coalesce(email, (select u.email from auth.users u where u.id = profiles.id));

alter table public.leave_requests
  add column if not exists heure_debut time,
  add column if not exists heure_fin time;

insert into public.leave_types (libelle, deduit, justificatif_obligatoire)
values
  ('Congé annuel', 'conges', false),
  ('Permission', 'permissions', false),
  ('Maladie', null, true),
  ('Maternité', null, true),
  ('Paternité', null, true)
on conflict (libelle) do update
set justificatif_obligatoire = excluded.justificatif_obligatoire;

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if nullif(trim(new.raw_user_meta_data->>'prenom'), '') is null
    or nullif(trim(new.raw_user_meta_data->>'nom'), '') is null
    or new.email is null then
    raise exception 'Le prénom, le nom et le courriel sont obligatoires.';
  end if;
  if coalesce((new.raw_user_meta_data->>'consentement')::boolean, false) is false then
    raise exception 'Le consentement est obligatoire pour créer un compte.';
  end if;

  insert into public.profiles (id, prenom, nom, service, role, consentement)
  values (
    new.id,
    nullif(trim(new.raw_user_meta_data->>'prenom'), ''),
    coalesce(nullif(trim(new.raw_user_meta_data->>'nom'), ''), new.email),
    null,
    'agent',
    coalesce((new.raw_user_meta_data->>'consentement')::boolean, false)
  )
  on conflict (id) do update
  set prenom = excluded.prenom,
      nom = excluded.nom,
      consentement = excluded.consentement;
  return new;
end;
$$;

create or replace function public.synchroniser_email_profil()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  update public.profiles set email = new.email where id = new.id;
  return new;
end;
$$;

drop trigger if exists synchroniser_email_profil on auth.users;
create trigger synchroniser_email_profil
  after update of email on auth.users
  for each row when (old.email is distinct from new.email)
  execute function public.synchroniser_email_profil();



create or replace function public.jours_ouvres(debut date, fin date)
returns integer
language sql
immutable
as $$
  select count(*)::integer
  from generate_series(debut, fin, interval '1 day') as jours(date_jour)
  where extract(isodow from date_jour) < 6;
$$;

create or replace function public.deduire_solde()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  type_solde text;
  nombre_jours integer;
begin
  if new.statut = 'valide' and old.statut <> 'valide' then
    select deduit into type_solde from public.leave_types where id = new.type_id;
    nombre_jours := public.jours_ouvres(new.date_debut, new.date_fin);

    if type_solde = 'conges' then
      update public.profiles
      set solde_conges = solde_conges - nombre_jours,
          conges_consomme = conges_consomme + nombre_jours
      where id = new.agent_id and solde_conges >= nombre_jours;
      if not found then raise exception 'Solde de congés insuffisant.'; end if;
    elsif type_solde = 'permissions' then
      update public.profiles
      set solde_permissions = solde_permissions - nombre_jours,
          permissions_consomme = permissions_consomme + nombre_jours
      where id = new.agent_id and solde_permissions >= nombre_jours;
      if not found then raise exception 'Solde de permissions insuffisant.'; end if;
    end if;
  end if;
  return new;
end;
$$;

drop trigger if exists on_request_validated on public.leave_requests;
create trigger on_request_validated
  after update on public.leave_requests
  for each row execute function public.deduire_solde();

create or replace function public.verifier_modification_demande()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if new.agent_id <> old.agent_id
    or new.type_id <> old.type_id
    or new.date_debut <> old.date_debut
    or new.date_fin <> old.date_fin
    or new.heure_debut is distinct from old.heure_debut
    or new.heure_fin is distinct from old.heure_fin
    or new.justificatif_path is distinct from old.justificatif_path then
    raise exception 'Les informations d’une demande envoyée ne peuvent pas être modifiées.';
  end if;

  if auth.uid() = old.agent_id then
    if old.statut <> 'en_attente' or new.statut <> 'annule'
      or new.etape <> 'termine'
      or (to_jsonb(new) - 'statut' - 'etape') is distinct from (to_jsonb(old) - 'statut' - 'etape') then
      raise exception 'Vous pouvez uniquement annuler une demande en attente.';
    end if;
  elsif public.my_role() = 'manager' and public.est_chef_de(old.agent_id) then
    if old.statut <> 'en_attente' or new.statut not in ('valide', 'rejete')
      or (to_jsonb(new) - 'statut' - 'etape' - 'manager_visa_at' - 'rejete_etape')
        is distinct from (to_jsonb(old) - 'statut' - 'etape' - 'manager_visa_at' - 'rejete_etape') then
      raise exception 'Décision Manager invalide.';
    end if;
  elsif public.my_role() = 'rh' then
    if old.statut <> 'en_attente' or new.statut not in ('valide', 'rejete')
      or (to_jsonb(new) - 'statut' - 'etape' - 'rh_visa_at' - 'rejete_etape')
        is distinct from (to_jsonb(old) - 'statut' - 'etape' - 'rh_visa_at' - 'rejete_etape') then
      raise exception 'Décision RH invalide.';
    end if;
  else
    raise exception 'Vous ne pouvez pas traiter cette demande.';
  end if;

  return new;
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
  from public.leave_types where id = new.type_id;

  if libelle_type not in ('Congé annuel', 'Permission', 'Maladie', 'Maternité', 'Paternité', 'Télétravail') then
    raise exception 'Ce type de demande n’est plus disponible.';
  end if;
  if justificatif_requis and new.justificatif_path is null then
    raise exception 'Un justificatif est obligatoire pour ce type de demande.';
  end if;
  if libelle_type = 'Permission' then
    if new.date_fin <> new.date_debut or new.heure_debut is null or new.heure_fin is null
      or new.heure_fin <= new.heure_debut then
      raise exception 'La date et les heures de la permission sont obligatoires.';
    end if;
  elsif new.heure_debut is not null or new.heure_fin is not null then
    raise exception 'Les heures sont réservées aux permissions.';
  end if;
  if not exists (
    select 1 from public.profiles p
    where p.id = new.agent_id and p.role in ('agent', 'manager') and p.manager_id is not null
  ) then
    raise exception 'Votre Manager doit être associé à votre compte avant l’envoi.';
  end if;
  return new;
end;
$$;

drop trigger if exists valider_nouvelle_demande on public.leave_requests;
create trigger valider_nouvelle_demande
  before insert on public.leave_requests
  for each row execute function public.valider_nouvelle_demande();

drop trigger if exists verifier_modification_demande on public.leave_requests;
create trigger verifier_modification_demande
  before update on public.leave_requests
  for each row execute function public.verifier_modification_demande();

create or replace function public.est_chef_de(agent uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.profiles p
    where p.id = agent
      and p.manager_id = auth.uid()
      and public.my_role() = 'manager'
  );
$$;

drop policy if exists "profils: soi, équipe, RH" on public.profiles;
drop policy if exists "RH modifie les profils" on public.profiles;
drop policy if exists "profils visibles selon rôle" on public.profiles;
create policy "profils visibles selon rôle" on public.profiles
  for select using (
    id = auth.uid()
    or public.est_chef_de(id)
    or public.my_role() = 'rh'
  );
create policy "RH modifie les profils" on public.profiles
  for update using (public.my_role() = 'rh')
  with check (public.my_role() = 'rh');

drop policy if exists "demandes: soi, équipe, RH" on public.leave_requests;
drop policy if exists "agent crée sa demande" on public.leave_requests;
drop policy if exists "manager traite l'étape N+1" on public.leave_requests;
drop policy if exists "RH traite l'étape RH" on public.leave_requests;
drop policy if exists "agent annule sa demande" on public.leave_requests;
drop policy if exists "demandes visibles selon rôle" on public.leave_requests;
drop policy if exists "employé crée ses demandes" on public.leave_requests;
drop policy if exists "équipe ou RH traite les demandes" on public.leave_requests;
create policy "demandes visibles selon rôle" on public.leave_requests
  for select using (
    agent_id = auth.uid()
    or public.est_chef_de(agent_id)
    or public.my_role() = 'rh'
  );
create policy "employé crée ses demandes" on public.leave_requests
  for insert with check (
    agent_id = auth.uid()
    and statut = 'en_attente'
    and etape = 'manager'
    and exists (select 1 from public.profiles p where p.id = auth.uid() and p.role in ('agent', 'manager'))
  );
create policy "équipe ou RH traite les demandes" on public.leave_requests
  for update using (
    (public.my_role() = 'manager' and public.est_chef_de(agent_id))
    or public.my_role() = 'rh'
    or agent_id = auth.uid()
  )
  with check (
    (public.my_role() = 'manager' and public.est_chef_de(agent_id))
    or public.my_role() = 'rh'
    or agent_id = auth.uid()
  );

drop function if exists public.get_planning();
create function public.get_planning()
returns table(nom text, libelle text, date_debut date, date_fin date)
language sql
stable
security definer
set search_path = public
as $$
  select concat_ws(' ', p.prenom, p.nom), t.libelle, r.date_debut, r.date_fin
  from public.leave_requests r
  join public.profiles p on p.id = r.agent_id
  join public.leave_types t on t.id = r.type_id
  where r.statut = 'valide'
    and r.date_fin >= current_date
    and (
      public.my_role() = 'rh'
      or public.est_chef_de(p.id)
      or p.id = auth.uid()
    )
  order by r.date_debut;
$$;

drop policy if exists "lecture: soi, manager, RH" on storage.objects;
drop policy if exists "justificatifs visibles par manager et RH" on storage.objects;
create policy "justificatifs visibles par manager et RH" on storage.objects
  for select to authenticated
  using (
    bucket_id = 'justificatifs'
    and exists (
      select 1
      from public.leave_requests r
      join public.profiles p on p.id = r.agent_id
      where r.justificatif_path = storage.objects.name
        and (public.my_role() = 'rh' or public.est_chef_de(r.agent_id))
    )
  );

notify pgrst, 'reload schema';
