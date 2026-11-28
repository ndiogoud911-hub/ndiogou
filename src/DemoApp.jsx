import React, { useMemo, useState } from 'react';
import CalendarBoard from './CalendarBoard';
import {
  ArrowRight, Bell, CalendarDays, Check, CheckCircle2, ChevronDown, CircleHelp,
  Clock3, FileCheck2, FilePlus2, LayoutDashboard, Search, ShieldCheck, Users, X, XCircle,
} from 'lucide-react';

const people = [
  { id: 'p1', name: 'Aïcha Diallo', role: 'agent', title: 'Chargée de projets', service: 'Opérations' },
  { id: 'p2', name: 'Marc N’Diaye', role: 'manager', title: 'Responsable d’équipe', service: 'Opérations' },
  { id: 'p3', name: 'Sarah Kouamé', role: 'rh', title: 'Directrice des ressources humaines', service: 'Ressources humaines' },
  { id: 'p4', name: 'Noah Martin', role: 'agent', title: 'Analyste financier', service: 'Finance' },
];
const types = ['Congé annuel', 'Permission', 'Maladie', 'Maternité', 'Paternité', 'Télétravail'];
const dateLabel = (value) => new Date(`${value}T12:00:00`).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short', year: 'numeric' });
const duration = (start, end) => {
  if (!start || !end || end < start) return 0;
  const date = new Date(`${start}T12:00:00`);
  const last = new Date(`${end}T12:00:00`);
  let total = 0;
  while (date <= last) {
    if (date.getDay() !== 0 && date.getDay() !== 6) total += 1;
    date.setDate(date.getDate() + 1);
  }
  return total;
};
const today = new Date().toISOString().slice(0, 10);
const tomorrow = new Date();
tomorrow.setDate(tomorrow.getDate() + 1);
const tomorrowIso = `${tomorrow.getFullYear()}-${String(tomorrow.getMonth() + 1).padStart(2, '0')}-${String(tomorrow.getDate()).padStart(2, '0')}`;
const initialRequests = [
  { id: 1048, agentId: 'p1', type: 'Congé annuel', start: '2026-12-21', end: '2026-12-24', status: 'pending', stage: 'manager', createdAt: '2026-11-18' },
  { id: 1047, agentId: 'p4', type: 'Maladie', start: '2026-12-02', end: '2026-12-02', status: 'pending', stage: 'rh', createdAt: '2026-11-17' },
  { id: 1046, agentId: 'p1', type: 'Permission', start: '2026-12-10', end: '2026-12-10', status: 'approved', stage: 'done', createdAt: '2026-11-07' },
  { id: 1044, agentId: 'p1', type: 'Congé annuel', start: tomorrowIso, end: tomorrowIso, status: 'approved', stage: 'done', createdAt: today },
  { id: 1045, agentId: 'p4', type: 'Congé annuel', start: '2026-11-24', end: '2026-11-27', status: 'pending', stage: 'manager', createdAt: '2026-11-06' },
];
const initialBalances = {
  p1: { leave: 18, permission: 3, leaveConsumed: 12, permissionConsumed: 1 },
  p2: { leave: 25, permission: 4, leaveConsumed: 5, permissionConsumed: 0 },
  p3: { leave: 30, permission: 4, leaveConsumed: 0, permissionConsumed: 0 },
  p4: { leave: 22, permission: 2, leaveConsumed: 8, permissionConsumed: 2 },
};
const roleName = { agent: 'Employé', manager: 'Manager', rh: 'RH' };

function readDemo() {
  try {
    const saved = JSON.parse(localStorage.getItem('dematrh-demo') || '{}');
    const balances = { ...initialBalances, ...saved.balances };
    for (const [id, defaults] of Object.entries(initialBalances)) {
      balances[id] = { ...defaults, ...saved.balances?.[id] };
    }
    return { requests: saved.requests || initialRequests, balances, userId: saved.userId || 'p1' };
  } catch {
    return { requests: initialRequests, balances: initialBalances, userId: 'p1' };
  }
}

function Status({ request }) {
  const config = {
    pending: ['En attente', 'status-pending', Clock3],
    approved: ['Validée', 'status-approved', CheckCircle2],
    rejected: ['Refusée', 'status-rejected', XCircle],
    cancelled: ['Annulée', 'status-muted', X],
  }[request.status];
  const Icon = config[2];
  return <span className={`status ${config[1]}`}><Icon size={14} />{config[0]}</span>;
}

function DemoApp() {
  const [stored, setStored] = useState(readDemo);
  const [page, setPage] = useState('dashboard');
  const [filter, setFilter] = useState('Toutes');
  const [typeFilter, setTypeFilter] = useState('Tous les types');
  const [personFilter, setPersonFilter] = useState('Tous les employés');
  const [query, setQuery] = useState('');
  const [notice, setNotice] = useState('');
  const [form, setForm] = useState({ type: types[0], start: '', end: '', startTime: '', endTime: '', file: null });
  const [balanceDrafts, setBalanceDrafts] = useState(stored.balances);
  const user = people.find((person) => person.id === stored.userId) || people[0];
  const isPermission = form.type === 'Permission';
  const proofRequired = ['Maladie', 'Maternité', 'Paternité'].includes(form.type);
  const own = stored.requests.filter((request) => request.agentId === user.id);
  const isInTeam = (request) => people.find((person) => person.id === request.agentId)?.service === user.service;
  const pending = stored.requests.filter((request) => request.status === 'pending' &&
    (user.role === 'manager' ? request.stage === 'manager' && isInTeam(request) : user.role === 'rh'));
  const visible = useMemo(() => stored.requests.filter((request) => {
    const matchesPerson = user.role === 'rh' || (user.role === 'manager' ? isInTeam(request) : request.agentId === user.id);
    const filterStatus = { 'En attente': 'pending', Validée: 'approved', Refusée: 'rejected' }[filter];
    const matchesFilter = filter === 'Toutes' || request.status === filterStatus;
    const person = people.find((item) => item.id === request.agentId);
    const matchesType = typeFilter === 'Tous les types' || request.type === typeFilter;
    const matchesSelectedPerson = personFilter === 'Tous les employés' || request.agentId === personFilter;
    const matchesQuery = `${person?.name} ${request.type}`.toLowerCase().includes(query.toLowerCase());
    return matchesPerson && matchesFilter && matchesType && matchesSelectedPerson && matchesQuery;
  }), [stored.requests, user, filter, typeFilter, personFilter, query]);

  const persist = (next) => {
    setStored(next);
    localStorage.setItem('dematrh-demo', JSON.stringify(next));
  };
  const flash = (message) => { setNotice(message); window.setTimeout(() => setNotice(''), 2800); };
  const submitRequest = (event) => {
    event.preventDefault();
    const end = isPermission ? form.start : form.end;
    if (!form.start || (!isPermission && (!form.end || form.end < form.start))) return flash('Vérifiez les dates de votre demande.');
    if (isPermission && (!form.startTime || !form.endTime || form.endTime <= form.startTime)) return flash('Vérifiez les heures de votre permission.');
    if (!isPermission && duration(form.start, end) === 0) return flash('Choisissez au moins un jour ouvré.');
    if (proofRequired && !form.file) return flash('Un justificatif est obligatoire pour ce type de demande.');
    if (form.file && form.file.size > 5 * 1024 * 1024) return flash('Fichier trop lourd (5 Mo maximum).');
    const { file, ...requestForm } = form;
    const next = [{ id: Date.now(), agentId: user.id, ...requestForm, end, proofName: file?.name || null, status: 'pending', stage: 'manager', createdAt: today }, ...stored.requests];
    persist({ ...stored, requests: next });
    setForm({ type: types[0], start: '', end: '', startTime: '', endTime: '', file: null });
    setPage('requests');
    flash('Demande transmise à votre manager.');
  };
  const decide = (request, approved) => {
    const updated = stored.requests.map((item) => item.id !== request.id ? item : approved
      ? { ...item, stage: 'done', status: 'approved', decidedBy: user.role }
      : { ...item, stage: 'done', status: 'rejected', decidedBy: user.role });
    let balances = stored.balances;
    if (approved && user.role === 'rh') {
      const current = balances[request.agentId] || { leave: 0, permission: 0 };
      balances = { ...balances, [request.agentId]: { ...current,
        leave: current.leave - (request.type === 'Congé annuel' ? duration(request.start, request.end) : 0),
        permission: current.permission - (request.type === 'Permission' ? 1 : 0),
        leaveConsumed: (current.leaveConsumed || 0) + (request.type === 'Congé annuel' ? duration(request.start, request.end) : 0),
        permissionConsumed: (current.permissionConsumed || 0) + (request.type === 'Permission' ? 1 : 0),
      } };
    }
    persist({ ...stored, requests: updated, balances });
    flash(approved ? 'Demande validée.' : 'Demande refusée.');
  };
  const cancel = (request) => {
    persist({ ...stored, requests: stored.requests.map((item) => item.id === request.id ? { ...item, status: 'cancelled', stage: 'done' } : item) });
    flash('Demande annulée.');
  };
  const saveDemoBalance = (person) => {
    const draft = balanceDrafts[person.id] || initialBalances[person.id];
    const leave = Number(draft.leave);
    const permission = Number(draft.permission);
    if (draft.leave === '' || draft.permission === '' || !Number.isFinite(leave) || leave < 0 || !Number.isFinite(permission) || permission < 0) {
      return flash('Les soldes doivent être des nombres positifs ou nuls.');
    }
    const balances = { ...stored.balances, [person.id]: { ...draft, leave, permission } };
    persist({ ...stored, balances });
    setBalanceDrafts((current) => ({ ...current, [person.id]: {
      ...draft, leave: String(leave), permission: String(permission),
    } }));
    flash(`Soldes de ${person.name} mis à jour.`);
  };
  const balance = stored.balances[user.id] || initialBalances[user.id];
  const exportExcel = () => {
    const rows = [['Employé', 'Type', 'Date de début', 'Date de fin', 'Statut'], ...visible.map((request) => [
      people.find((person) => person.id === request.agentId)?.name || '',
      request.type, request.start, request.end,
      { pending: 'En attente', approved: 'Validée', rejected: 'Refusée', cancelled: 'Annulée' }[request.status],
    ])];
    const csv = `\uFEFF${rows.map((row) => row.map((cell) => `"${String(cell).replace(/"/g, '""')}"`).join(';')).join('\r\n')}`;
    const link = document.createElement('a');
    link.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }));
    link.download = 'demandes-digirh.csv';
    link.click();
    URL.revokeObjectURL(link.href);
  };
  const calendarEvents = useMemo(() => stored.requests
    .filter((request) => request.status === 'approved' && request.end >= today)
    .filter((request) => user.role === 'rh' || (user.role === 'manager' ? people.find((person) => person.id === request.agentId)?.service === user.service : request.agentId === user.id))
    .map((request) => {
      const person = people.find((item) => item.id === request.agentId);
      return { id: request.id, start: request.start, end: request.end, title: request.type === 'Maladie' ? 'Absence' : request.type, person: person?.name || 'Collaborateur' };
    }), [stored.requests, user]);
  const weekEnd = new Date();
  weekEnd.setDate(weekEnd.getDate() + 6);
  const weekEndIso = `${weekEnd.getFullYear()}-${String(weekEnd.getMonth() + 1).padStart(2, '0')}-${String(weekEnd.getDate()).padStart(2, '0')}`;
  const thisWeekEvents = calendarEvents.filter((event) => event.start <= weekEndIso && event.end >= today);
  const nav = [
    { id: 'dashboard', label: 'Accueil', icon: LayoutDashboard },
    { id: 'new', label: 'Nouvelle demande', icon: FilePlus2 },
    { id: user.role === 'agent' ? 'requests' : 'validation', label: user.role === 'agent' ? 'Mes demandes' : 'Validation', icon: user.role === 'agent' ? FileCheck2 : ShieldCheck, count: user.role === 'agent' ? own.length : pending.length },
  ];
  const greeting = new Intl.DateTimeFormat('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' }).format(new Date());
  const monthLabels = Array.from({ length: 6 }, (_, index) => {
    const month = new Date();
    month.setMonth(month.getMonth() - (5 - index));
    return new Intl.DateTimeFormat('fr-FR', { month: 'short' }).format(month);
  });

  return (
    <div className="demo-shell">
      {notice && <div className="demo-toast"><CheckCircle2 size={17} />{notice}</div>}
      <aside className="demo-sidebar">
        <a className="brand" href="#dashboard" onClick={(event) => { event.preventDefault(); setPage('dashboard'); }}>
          <span className="brand-mark"><CalendarDays size={21} /></span>
          <span className="brand-copy"><strong>DIGI<span>RH</span></strong><small>Gestion des absences</small></span>
        </a>
        <div className="workspace-label">ESPACE DE TRAVAIL</div>
        <nav className="demo-nav">
          {nav.map(({ id, label, icon: Icon, count }) => <button key={id} onClick={() => setPage(id)} className={page === id ? 'selected' : ''}>
            <Icon size={18} /><span>{label}</span>{count > 0 && <span className="nav-count">{count}</span>}
          </button>)}
        </nav>
        <div className="sidebar-bottom">
          <div className="demo-tag"><span className="live-dot" />Mode démonstration</div>
          <p>Les modifications sont conservées sur cet appareil.</p>
        </div>
      </aside>

      <div className="demo-main">
        <header className="demo-header">
          <div className="breadcrumb">DIGIRH <span>/</span> {nav.find((item) => item.id === page)?.label || 'Vue d’ensemble'}</div>
          <div className="header-actions">
            <span className="today-label">{greeting}</span>
            <button className="icon-button" title="Notifications" onClick={() => setPage(user.role === 'agent' ? 'requests' : 'validation')}><Bell size={18} />{pending.length > 0 && <i />}</button>
            <label className="profile-switch"><span className="avatar">{user.name.split(' ').map((part) => part[0]).slice(0, 2).join('')}</span>
              <span className="profile-text"><strong>{user.name}</strong><small>{roleName[user.role]} · {user.service}</small></span>
              <ChevronDown size={15} />
              <select aria-label="Changer de profil de démonstration" value={user.id} onChange={(event) => persist({ ...stored, userId: event.target.value })}>
                {people.map((person) => <option key={person.id} value={person.id}>{person.name} — {roleName[person.role]}</option>)}
              </select>
            </label>
          </div>
        </header>

        <main className="demo-content">
          {page === 'dashboard' && <>
            <section className="dashboard-welcome"><div className="page-heading"><div><div className="eyebrow">{greeting}</div><h1>Bonjour, {user.name.split(' ')[0]}</h1><p>{user.role === 'agent' ? 'Voici le point sur vos absences et vos demandes.' : 'Retrouvez les demandes et les validations de votre espace.'}</p></div>
              {user.role === 'rh' && <button className="primary-button" onClick={() => setPage('requests')}><FileCheck2 size={17} />Toutes les demandes</button>}
            </div></section>
            {user.role === 'agent' && <div className="quick-actions">
              <button className="primary-button" onClick={() => { setForm({ type: 'Congé annuel', start: '', end: '', startTime: '', endTime: '', file: null }); setPage('new'); }}>Nouveau congé</button>
              <button className="secondary-button" onClick={() => { setForm({ type: 'Permission', start: '', end: '', startTime: '', endTime: '', file: null }); setPage('new'); }}>Nouvelle permission</button>
              <button className="secondary-button" onClick={() => { setForm({ type: 'Maladie', start: '', end: '', startTime: '', endTime: '', file: null }); setPage('new'); }}>Déclarer une absence</button>
            </div>}
            {user.role === 'manager' && <section className="content-section manager-home-calendar">
              <div className="section-heading"><div><h2>Absences de l’équipe cette semaine</h2></div></div>
              <CalendarBoard events={calendarEvents} />
              <div className="week-absence-list">{thisWeekEvents.map((event) => <div key={event.id}><strong>{event.person}</strong><span>{event.title} · {dateLabel(event.start)}</span></div>)}</div>
            </section>}
            {user.role === 'rh' && <section className="content-section manager-home-calendar">
              <div className="section-heading"><div><h2>Absences de la semaine</h2></div></div>
              <CalendarBoard events={calendarEvents} filterable />
              <div className="week-absence-list">{thisWeekEvents.map((event) => <div key={event.id}><strong>{event.person}</strong><span>{event.title} · {dateLabel(event.start)}</span></div>)}</div>
            </section>}
            {user.role === 'manager' && <section className="rh-charts">
              <article className="chart-card"><h2>Demandes de l’équipe par statut</h2><div className="chart-bars">{['pending', 'approved', 'rejected'].map((status) => <i key={status} title={status} style={{ height: `${Math.max(6, stored.requests.filter((request) => isInTeam(request) && request.status === status).length * 18)}px` }} />)}</div><div className="chart-labels"><span>Attente</span><span>Validées</span><span>Refusées</span></div></article>
            </section>}
            {user.role === 'agent' && <section className="leave-chart"><div><strong>Congés pris et restants</strong><span>{balance.leaveConsumed || 0} pris · {balance.leave} restants</span></div><div className="leave-chart-track"><i style={{ width: `${Math.min(100, (Number(balance.leaveConsumed || 0) / Math.max(1, Number(balance.leaveConsumed || 0) + Number(balance.leave || 0))) * 100)}%` }} /></div></section>}
            <section className="metric-grid">
              <article className="metric"><div className="metric-icon green"><CalendarDays size={19} /></div><div className="metric-label">Congés payés restants</div><div className="metric-value">{balance.leave}<small> jours</small></div><div className="metric-foot">{balance.leaveConsumed || 0} jours consommés</div></article>
              <article className="metric"><div className="metric-icon coral"><Clock3 size={19} /></div><div className="metric-label">Permissions restantes</div><div className="metric-value">{balance.permission}<small> jours</small></div><div className="metric-foot">{balance.permissionConsumed || 0} jours consommés</div></article>
              <article className="metric"><div className="metric-icon amber"><FileCheck2 size={19} /></div><div className="metric-label">Demandes en attente</div><div className="metric-value">{own.filter((request) => request.status === 'pending').length}<small> demandes</small></div><div className="metric-foot">Dans le circuit de validation</div></article>
              <article className="metric"><div className="metric-icon blue"><CheckCircle2 size={19} /></div><div className="metric-label">Demandes approuvées</div><div className="metric-value">{own.filter((request) => request.status === 'approved').length}<small> demandes</small></div><div className="metric-foot">Sur l’ensemble de la période</div></article>
            </section>
            <section className="content-section">
              <div className="section-heading"><div><h2>Demandes récentes</h2><p>Dernières demandes de votre espace</p></div><button className="text-button" onClick={() => setPage('requests')}>Tout afficher <ArrowRight size={15} /></button></div>
              <RequestTable requests={visible.slice(0, 4)} currentUser={user} onCancel={cancel} />
            </section>
            {user.role === 'rh' && <section className="rh-charts">
              {[
                ['Congés par mois', [5, 8, 4, 7, 3, 6]],
                ['Demandes par type', types.map((type) => stored.requests.filter((request) => request.type === type).length)],
                ['Demandes par statut', ['pending', 'approved', 'rejected'].map((status) => stored.requests.filter((request) => request.status === status).length)],
              ].map(([title, values]) => {
                const labels = title === 'Congés par mois' ? monthLabels : title === 'Demandes par type'
                  ? types.map((type) => type === 'Congé annuel' ? 'Congé' : type === 'Permission' ? 'Perm.' : type)
                  : ['Attente', 'Validées', 'Refusées'];
                return <article className="chart-card" key={title}><h2>{title}</h2><div className="chart-bars">{values.map((value, index) => <i key={index} style={{ height: `${Math.min(42, Math.max(6, Number(value) * 10))}px` }} />)}</div><div className="chart-labels">{labels.map((text) => <span key={text}>{text}</span>)}</div></article>;
              })}
            </section>}
          </>}

          {page === 'new' && <>
            <div className="page-heading"><div><div className="eyebrow">ABSENCES</div><h1>Nouvelle demande</h1></div></div>
            <form className="form-panel" onSubmit={submitRequest}>
              <div className="form-title"><div className="metric-icon green"><FilePlus2 size={19} /></div><div><h2>Informations de la demande</h2></div></div>
              <div className="form-grid">
                <label className="field wide"><span>Type de demande <b>*</b></span><select value={form.type} required onChange={(event) => setForm({ ...form, type: event.target.value, start: '', end: '', startTime: '', endTime: '', file: null })}>{types.map((type) => <option key={type}>{type}</option>)}</select></label>
                <label className="field"><span>{isPermission ? 'Date' : 'Date de début'} <b>*</b></span><input type="date" value={form.start} required onChange={(event) => setForm({ ...form, start: event.target.value })} /></label>
                {!isPermission && <label className="field"><span>Date de fin <b>*</b></span><input type="date" min={form.start || undefined} value={form.end} required onChange={(event) => setForm({ ...form, end: event.target.value })} /></label>}
                {isPermission && <>
                  <label className="field"><span>Heure de début <b>*</b></span><input type="time" value={form.startTime} required onChange={(event) => setForm({ ...form, startTime: event.target.value })} /></label>
                  <label className="field"><span>Heure de fin <b>*</b></span><input type="time" value={form.endTime} required onChange={(event) => setForm({ ...form, endTime: event.target.value })} /></label>
                </>}
                {proofRequired && <label className="field wide"><span>Pièce justificative <b>obligatoire *</b></span><input type="file" accept=".pdf,.jpg,.jpeg,.png,application/pdf,image/jpeg,image/png" required aria-required="true" onChange={(event) => setForm({ ...form, file: event.target.files[0] || null })} /><small>{form.file?.name || 'PDF, JPG ou PNG · 5 Mo maximum'}</small></label>}
              </div>
              {!isPermission && form.start && form.end && form.end >= form.start && <div className="duration-note"><CalendarDays size={16} />Durée demandée <strong>{duration(form.start, form.end)} jour{duration(form.start, form.end) > 1 ? 's' : ''} ouvré{duration(form.start, form.end) > 1 ? 's' : ''}</strong></div>}
              <div className="form-actions"><button className="primary-button" type="submit"><FilePlus2 size={16} />Envoyer</button></div>
            </form>
          </>}

          {page === 'requests' && <>
            <div className="page-heading"><div><div className="eyebrow">SUIVI</div><h1>{user.role === 'agent' ? 'Mes demandes' : 'Registre des demandes'}</h1><p>Consultez les demandes et suivez leur avancement.</p></div></div>
            <RequestList requests={visible} currentUser={user} filter={filter} setFilter={setFilter} query={query} setQuery={setQuery} typeFilter={typeFilter} setTypeFilter={setTypeFilter} personFilter={personFilter} setPersonFilter={setPersonFilter} onCancel={cancel} onExport={exportExcel} />
          </>}

          {page === 'validation' && <>
            <div className="page-heading"><div><div className="eyebrow">CIRCUIT DE VALIDATION</div><h1>Demandes à traiter</h1><p>{user.role === 'manager' ? 'Donnez votre avis sur les demandes de votre équipe.' : 'Vérifiez les demandes transmises par les managers.'}</p></div><span className="pending-count">{pending.length} en attente</span></div>
            {pending.length === 0 ? <div className="empty-panel"><CheckCircle2 size={38} /><h2>Tout est à jour</h2><p>Aucune demande ne nécessite votre attention.</p></div> : <div className="approval-list">{pending.map((request) => <ApprovalCard key={request.id} request={request} onDecision={decide} />)}</div>}
          </>}

          {page === 'planning' && <>
            <div className="page-heading"><div><div className="eyebrow">ÉQUIPE</div><h1>Planning des absences</h1><p>Les absences approuvées à venir dans votre espace.</p></div></div>
            <CalendarBoard events={calendarEvents} />
          </>}

          {page === 'balances' && user.role === 'rh' && <>
            <div className="page-heading"><div><div className="eyebrow">ADMINISTRATION RH</div><h1>Soldes des agents</h1><p>Ajustez les jours de congés et permissions disponibles pour chaque agent.</p></div></div>
            <div className="balance-list">{people.filter((person) => person.role === 'agent').map((person) => {
              const draft = balanceDrafts[person.id] || initialBalances[person.id];
              return <article className="balance-card" key={person.id}><div className="balance-person"><div className="avatar">{person.name.split(' ').map((part) => part[0]).slice(0, 2).join('')}</div><div><strong>{person.name}</strong><small>{person.service}</small><small>{draft.leaveConsumed || 0} j congés consommés · {draft.permissionConsumed || 0} j permissions consommées</small></div></div><label className="balance-input"><span>Congés payés restants</span><div><input type="number" min="0" step="1" value={draft.leave} onChange={(event) => setBalanceDrafts((current) => ({ ...current, [person.id]: { ...draft, leave: event.target.value } }))} /><small>jours</small></div></label><label className="balance-input"><span>Permissions restantes</span><div><input type="number" min="0" step="1" value={draft.permission} onChange={(event) => setBalanceDrafts((current) => ({ ...current, [person.id]: { ...draft, permission: event.target.value } }))} /><small>jours</small></div></label><button className="primary-button" onClick={() => saveDemoBalance(person)}>Enregistrer</button></article>;
            })}</div>
          </>}
        </main>
        <footer className="demo-footer"><span>DIGIRH · Gestion des congés et autorisations</span><span>Mode démonstration</span></footer>
      </div>
    </div>
  );
}

function RequestTable({ requests, currentUser, onCancel }) {
  if (!requests.length) return <div className="empty-inline">Aucune demande à afficher.</div>;
  return <div className="table-wrap"><table className="request-table"><thead><tr><th>DEMANDE</th>{currentUser.role !== 'agent' && <th>COLLABORATEUR</th>}<th>PÉRIODE</th><th>STATUT</th><th /></tr></thead><tbody>
    {requests.map((request) => { const person = people.find((item) => item.id === request.agentId); return <tr key={request.id}><td><strong>{request.type}</strong><small>DEM-{request.id} · Déposée le {dateLabel(request.createdAt)}</small></td>{currentUser.role !== 'agent' && <td>{person.name}</td>}<td>{request.startTime ? `${dateLabel(request.start)} · ${request.startTime}–${request.endTime}` : `${dateLabel(request.start)}${request.end !== request.start ? ` – ${dateLabel(request.end)}` : ''}`}<small>{duration(request.start, request.end)} jour{duration(request.start, request.end) > 1 ? 's' : ''} ouvré{duration(request.start, request.end) > 1 ? 's' : ''}</small></td><td><Status request={request} /></td><td>{request.agentId === currentUser.id && request.status === 'pending' && <button className="quiet-action" onClick={() => onCancel(request)}>Annuler</button>}</td></tr>; })}
  </tbody></table></div>;
}

function RequestList({ requests, currentUser, filter, setFilter, query, setQuery, typeFilter, setTypeFilter, personFilter, setPersonFilter, onCancel, onExport }) {
  return <section className="content-section list-section"><div className="list-toolbar"><div className="search-box"><Search size={16} /><input placeholder="Rechercher une demande" value={query} onChange={(event) => setQuery(event.target.value)} /></div>  <div className="filter-tabs">{['Toutes', 'En attente', 'Validée', 'Refusée'].map((option) => <button key={option} className={filter === option ? 'active' : ''} onClick={() => setFilter(option)}>{option}</button>)}</div>
    {currentUser.role === 'rh' && <div className="filter-tabs">
      <select aria-label="Filtrer par type" value={typeFilter} onChange={(event) => setTypeFilter(event.target.value)}><option>Tous les types</option>{types.map((type) => <option key={type}>{type}</option>)}</select>
      <select aria-label="Filtrer par employé" value={personFilter} onChange={(event) => setPersonFilter(event.target.value)}><option value="Tous les employés">Tous les employés</option>{people.filter((person) => person.role === 'agent').map((person) => <option key={person.id} value={person.id}>{person.name}</option>)}</select>
      <button className="text-button" onClick={onExport}>Exporter en Excel</button>
    </div>}
  </div><RequestTable requests={requests} currentUser={currentUser} onCancel={onCancel} />{!requests.length && <div className="empty-inline">Aucun résultat pour ces critères.</div>}</section>;
}

function ApprovalCard({ request, onDecision }) {
  const person = people.find((item) => item.id === request.agentId);
  return <article className="approval-card"><div className="approval-person"><div className="avatar">{person.name.split(' ').map((part) => part[0]).slice(0, 2).join('')}</div><div><strong>{person.name}</strong><small>{person.title} · {person.service}</small></div><span className="submitted-date">Reçue le {dateLabel(request.createdAt)}</span></div><div className="approval-details"><div><small>TYPE</small><strong>{request.type}</strong></div><div><small>PÉRIODE</small><strong>{dateLabel(request.start)}{request.end !== request.start ? ` – ${dateLabel(request.end)}` : ''} · {duration(request.start, request.end)} j</strong></div>{request.proofName && <div><small>PIÈCE JUSTIFICATIVE</small><strong>{request.proofName}</strong></div>}</div><div className="approval-actions"><button className="reject-button" onClick={() => onDecision(request, false)}><X size={15} />Refuser</button><button className="approve-button" onClick={() => onDecision(request, true)}><Check size={15} />Valider</button></div></article>;
}

export default DemoApp;