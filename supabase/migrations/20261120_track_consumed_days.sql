alter table public.profiles
  add column if not exists conges_consomme numeric not null default 0,
  add column if not exists permissions_consomme numeric not null default 0;

update public.profiles p
set conges_consomme = coalesce((
      select sum(r.date_fin - r.date_debut + 1)
      from public.leave_requests r
      join public.leave_types t on t.id = r.type_id
      where r.agent_id = p.id and r.statut = 'valide' and t.deduit = 'conges'
    ), 0),
    permissions_consomme = coalesce((
      select sum(r.date_fin - r.date_debut + 1)
      from public.leave_requests r
      join public.leave_types t on t.id = r.type_id
      where r.agent_id = p.id and r.statut = 'valide' and t.deduit = 'permissions'
    ), 0);

create or replace function public.deduire_solde() returns trigger
language plpgsql security definer set search_path = public as $$
declare d text; n int;
begin
  if new.statut = 'valide' and old.statut <> 'valide' then
    select deduit into d from public.leave_types where id = new.type_id;
    n := new.date_fin - new.date_debut + 1;
    if d = 'conges' then
      update public.profiles
      set solde_conges = solde_conges - n,
          conges_consomme = conges_consomme + n
      where id = new.agent_id;
    elsif d = 'permissions' then
      update public.profiles
      set solde_permissions = solde_permissions - n,
          permissions_consomme = permissions_consomme + n
      where id = new.agent_id;
    end if;
  end if;
  return new;
end $$;

notify pgrst, 'reload schema';