-- Schéma de première installation uniquement.
-- Pour une base existante, appliquer les migrations sans supprimer les tables.

create table profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  nom text not null,
  service text,
  poste text,
  role text not null default 'agent' check (role in ('agent','manager','rh')),
  manager_id uuid references profiles(id),
  solde_conges numeric not null default 30,
  solde_permissions numeric not null default 4,
  conges_consomme numeric not null default 0,
  permissions_consomme numeric not null default 0
);

create table leave_types (
  id serial primary key,
  libelle text not null unique,
  deduit text check (deduit in ('conges','permissions')),
  justificatif_obligatoire boolean not null default false
);
insert into leave_types (libelle, deduit, justificatif_obligatoire) values
  ('Congé annuel','conges',false), ('Permission','permissions',false),
  ('Maladie',null,true), ('Maternité',null,true),
  ('Paternité',null,true), ('Télétravail',null,false);

create table leave_requests (
  id serial primary key,
  agent_id uuid not null references profiles(id) on delete cascade,
  type_id int not null references leave_types(id),
  date_debut date not null,
  date_fin date not null check (date_fin >= date_debut),
  motif text,
  justificatif_path text,
  statut text not null default 'en_attente' check (statut in ('en_attente','valide','rejete','annule')),
  etape text not null default 'manager' check (etape in ('manager','rh','termine')),
  manager_visa_at timestamptz,
  rh_visa_at timestamptz,
  rejete_etape text check (rejete_etape in ('manager','rh')),
  motif_rejet text,
  created_at timestamptz default now()
);

create function handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into profiles (id, nom, service)
  values (new.id, coalesce(new.raw_user_meta_data->>'nom', new.email), new.raw_user_meta_data->>'service');
  return new;
end $$;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function handle_new_user();

create function my_role() returns text
language sql stable security definer set search_path = public as $$
  select role from profiles where id = auth.uid() $$;

create function est_chef_de(agent uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from profiles where id = agent and manager_id = auth.uid()) $$;

-- Décompte du solde quand la RH valide
create function deduire_solde() returns trigger
language plpgsql security definer set search_path = public as $$
declare d text; n int;
begin
  if new.statut = 'valide' and old.statut <> 'valide' then
    select deduit into d from leave_types where id = new.type_id;
    n := new.date_fin - new.date_debut + 1;
    if d = 'conges' then update profiles
      set solde_conges = solde_conges - n, conges_consomme = conges_consomme + n
      where id = new.agent_id;
    elsif d = 'permissions' then update profiles
      set solde_permissions = solde_permissions - n, permissions_consomme = permissions_consomme + n
      where id = new.agent_id;
    end if;
  end if;
  return new;
end $$;
create trigger on_request_validated after update on leave_requests
  for each row execute function deduire_solde();

-- Planning : absences validées du même service (toute l'entreprise pour la RH)
create function get_planning()
returns table(nom text, libelle text, date_debut date, date_fin date)
language sql stable security definer set search_path = public as $$
  select p.nom, t.libelle, r.date_debut, r.date_fin
  from leave_requests r
  join profiles p on p.id = r.agent_id
  join leave_types t on t.id = r.type_id
  where r.statut = 'valide' and r.date_fin >= current_date
    and (my_role() = 'rh'
         or p.service is not distinct from (select service from profiles where id = auth.uid()))
  order by r.date_debut $$;

alter table profiles enable row level security;
alter table leave_types enable row level security;
alter table leave_requests enable row level security;

create policy "profils: soi, équipe, RH" on profiles for select
  using (id = auth.uid() or manager_id = auth.uid() or my_role() = 'rh');
create policy "RH modifie les profils" on profiles for update using (my_role() = 'rh');
create policy "types visibles" on leave_types for select using (auth.uid() is not null);

create policy "demandes: soi, équipe, RH" on leave_requests for select
  using (agent_id = auth.uid() or my_role() = 'rh' or est_chef_de(agent_id));
create policy "agent crée sa demande" on leave_requests for insert
  with check (agent_id = auth.uid() and statut = 'en_attente' and etape = 'manager');
create policy "manager traite l'étape N+1" on leave_requests for update
  using (etape = 'manager' and est_chef_de(agent_id) and agent_id <> auth.uid());
create policy "RH traite l'étape RH" on leave_requests for update
  using (etape = 'rh' and my_role() = 'rh');
create policy "agent annule sa demande" on leave_requests for update
  using (agent_id = auth.uid() and statut = 'en_attente')
  with check (agent_id = auth.uid() and statut = 'annule');

insert into storage.buckets (id, name, public) values ('justificatifs','justificatifs',false)
  on conflict (id) do nothing;
create policy "upload dans son dossier" on storage.objects for insert to authenticated
  with check (bucket_id = 'justificatifs' and (storage.foldername(name))[1] = auth.uid()::text);
create policy "lecture: soi, manager, RH" on storage.objects for select to authenticated
  using (bucket_id = 'justificatifs' and
    ((storage.foldername(name))[1] = auth.uid()::text or my_role() in ('manager','rh')));

-- Recrée les profils des comptes déjà inscrits
insert into profiles (id, nom, service)
select id, coalesce(raw_user_meta_data->>'nom', email), raw_user_meta_data->>'service'
from auth.users on conflict (id) do nothing;

notify pgrst, 'reload schema';git add .
git commit -m "nouvelles fonctionnalités"
git pushgit add .
git commit -m "nouvelles fonctionnalités"
git push