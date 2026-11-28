import React, { useEffect, useState, useCallback } from 'react';
import DemoApp from './DemoApp';
import CalendarBoard from './CalendarBoard';
import {
  Calendar, Clock, CheckCircle2, XCircle, FileText, UserCheck, Bell, PlusCircle,
  Upload, Check, X, AlertCircle, BarChart3, LogOut, Layers, ArrowRight,
} from 'lucide-react';
import { supabase, configured } from './supabase';

const fr = (d) => new Date(d).toLocaleDateString('fr-FR');
const calcDays = (s, e) => {
  if (!s || !e || e < s) return 0;
  const start = new Date(`${s}T12:00:00`);
  const end = new Date(`${e}T12:00:00`);
  let total = 0;
  for (const date = new Date(start); date <= end; date.setDate(date.getDate() + 1)) {
    if (date.getDay() !== 0 && date.getDay() !== 6) total += 1;
  }
  return total;
};
const days = (r) => calcDays(r.date_debut, r.date_fin);
const input = 'w-full bg-slate-900 border border-slate-700 rounded-xl px-4 py-3 text-sm text-white focus:outline-none focus:border-indigo-500 transition-colors';
const label = 'block text-xs font-semibold text-slate-300 uppercase tracking-wider mb-2';
const card = 'bg-slate-800/80 rounded-2xl border border-slate-700/60';
const ROLE_LABEL = { agent: 'Employé', manager: 'Manager', rh: 'RH' };

function Badge({ r, long }) {
  if (r.statut === 'valide')
    return <span className="bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 text-xs px-2.5 py-1 rounded-full font-medium inline-flex items-center gap-1"><Check className="w-3 h-3" /> {long ? 'Demande validée' : 'Validée'}</span>;
  if (r.statut === 'rejete')
    return <span className="bg-rose-500/10 text-rose-400 border border-rose-500/20 text-xs px-2.5 py-1 rounded-full font-medium inline-flex items-center gap-1"><X className="w-3 h-3" /> {long ? 'Demande Rejetée' : 'Rejeté'}</span>;
  if (r.statut === 'annule')
    return <span className="bg-slate-500/10 text-slate-400 border border-slate-500/20 text-xs px-2.5 py-1 rounded-full font-medium inline-flex items-center gap-1"><X className="w-3 h-3" /> Annulé</span>;
  return <span className="bg-amber-500/10 text-amber-400 border border-amber-500/20 text-xs px-2.5 py-1 rounded-full font-medium inline-flex items-center gap-1"><Clock className="w-3 h-3" /> En attente</span>;
}

function Toast({ toast }) {
  if (!toast) return null;
  return (
    <div className={`fixed top-5 right-5 z-50 flex items-center gap-3 px-5 py-3 rounded-xl shadow-2xl text-white ${toast.type === 'error' ? 'bg-rose-600' : 'bg-emerald-600'}`}>
      {toast.type === 'error' ? <AlertCircle className="w-5 h-5" /> : <CheckCircle2 className="w-5 h-5" />}
      <span className="font-medium text-sm">{toast.message}</span>
    </div>
  );
}

function Logo() {
  return (
    <div className="flex items-center gap-3">
      <div className="login-brand-mark w-10 h-10 rounded-xl bg-gradient-to-tr from-slate-900 to-blue-700 flex items-center justify-center shadow-lg shadow-blue-900/25">
        <Layers className="w-6 h-6 text-white" />
      </div>
      <div>
        <span className="font-bold text-lg text-white tracking-wide block leading-tight">DIGI<span className="text-blue-400">RH</span></span>
        <span className="text-xs text-slate-400 block">Gestion des congés & autorisations</span>
      </div>
    </div>
  );
}

// ---------------- Connexion / Inscription ----------------
function Login({ onDemo }) {
  const [signup, setSignup] = useState(false);
  const [forgot, setForgot] = useState(false);
  const [f, setF] = useState({ prenom: '', nom: '', email: '', password: '', consent: false });
  const [msg, setMsg] = useState('');
  const [busy, setBusy] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    setMsg(''); setBusy(true);
    const result = forgot
      ? await supabase.auth.resetPasswordForEmail(f.email.trim(), { redirectTo: window.location.origin })
      : signup
        ? await supabase.auth.signUp({ email: f.email.trim(), password: f.password, options: { data: { prenom: f.prenom.trim(), nom: f.nom.trim(), consentement: f.consent } } })
        : await supabase.auth.signInWithPassword({ email: f.email.trim(), password: f.password });
    setBusy(false);
    if (result.error) setMsg(result.error.message);
    else if (forgot) setMsg('Si un compte correspond à cette adresse, un lien de réinitialisation va être envoyé.');
    else if (signup) setMsg('Compte créé. Vous pouvez vous connecter immédiatement.');
  };

  return (
    <div className="min-h-screen bg-slate-900 flex items-center justify-center p-4">
      <div className={`${card} w-full max-w-md p-8 space-y-6`}>
        <Logo />
        <form onSubmit={submit} className="space-y-4">
          <div>
            <h2 className="text-lg font-bold text-white">{forgot ? 'Réinitialiser le mot de passe' : signup ? 'Créer mon compte agent' : 'Connexion'}</h2>
            {forgot && <p className="text-xs text-slate-400 mt-1">Un lien sécurisé sera envoyé à votre adresse.</p>}
          </div>
          {signup && <>
            <div><label className={label}>Prénom <span className="text-rose-400">*</span></label><input autoComplete="given-name" className={input} value={f.prenom} onChange={(e) => setF({ ...f, prenom: e.target.value })} required /></div>
            <div><label className={label}>Nom <span className="text-rose-400">*</span></label><input autoComplete="family-name" className={input} value={f.nom} onChange={(e) => setF({ ...f, nom: e.target.value })} required /></div>
          </>}
          <div><label className={label}>Email</label><input type="email" className={input} value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} required /></div>
          {!forgot && <div><label className={label}>Mot de passe</label><input type="password" minLength={6} className={input} value={f.password} onChange={(e) => setF({ ...f, password: e.target.value })} required /></div>}
          {signup && <label className="flex items-start gap-2 text-xs leading-relaxed text-slate-300"><input type="checkbox" className="mt-0.5 accent-indigo-500" checked={f.consent} onChange={(e) => setF({ ...f, consent: e.target.checked })} required /><span>J'accepte que mes données servent seulement à gérer mes demandes. Seuls mon Manager et le RH peuvent les voir. <span className="text-rose-400">*</span></span></label>}
          {msg && <p className="text-xs text-amber-400">{msg}</p>}
          <button disabled={busy} className="w-full py-3 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-medium text-sm shadow-lg shadow-indigo-600/30 disabled:opacity-60">
            {busy ? '...' : forgot ? 'Envoyer le lien' : signup ? 'Créer mon compte' : 'Se connecter'}
          </button>
          {forgot
            ? <button type="button" onClick={() => { setForgot(false); setMsg(''); }} className="w-full text-xs text-indigo-400 hover:text-indigo-300">Retour à la connexion</button>
            : <>
              {!signup && <button type="button" onClick={() => { setForgot(true); setMsg(''); }} className="w-full text-xs text-indigo-400 hover:text-indigo-300">Mot de passe oublié ?</button>}
              <button type="button" onClick={() => { setSignup(!signup); setMsg(''); }} className="w-full text-xs text-indigo-400 hover:text-indigo-300">
                {signup ? 'Déjà un compte ? Se connecter' : "Pas de compte ? S'inscrire"}
              </button>
              <button type="button" onClick={onDemo} className="w-full py-3 rounded-xl border border-slate-600 text-slate-200 hover:bg-slate-700/60 font-medium text-sm">
                Explorer la démonstration
              </button>
            </>}
        </form>
      </div>
    </div>
  );
}

function PasswordRecovery({ onComplete }) {
  const [password, setPassword] = useState('');
  const [confirmation, setConfirmation] = useState('');
  const [msg, setMsg] = useState('');
  const [busy, setBusy] = useState(false);

  const submit = async (event) => {
    event.preventDefault();
    setMsg('');
    if (password.length < 6) return setMsg('Le mot de passe doit contenir au moins 6 caractères.');
    if (password !== confirmation) return setMsg('Les deux mots de passe ne correspondent pas.');
    setBusy(true);
    const { error } = await supabase.auth.updateUser({ password });
    setBusy(false);
    if (error) setMsg(error.message);
    else onComplete();
  };

  return (
    <div className="min-h-screen bg-slate-900 flex items-center justify-center p-4">
      <div className={`${card} w-full max-w-md p-8 space-y-6`}>
        <Logo />
        <form onSubmit={submit} className="space-y-4">
          <div><h2 className="text-lg font-bold text-white">Choisir un nouveau mot de passe</h2><p className="text-xs text-slate-400 mt-1">Saisissez votre nouveau mot de passe deux fois.</p></div>
          <div><label className={label}>Nouveau mot de passe</label><input type="password" autoComplete="new-password" minLength={6} className={input} value={password} onChange={(event) => setPassword(event.target.value)} required /></div>
          <div><label className={label}>Confirmer le mot de passe</label><input type="password" autoComplete="new-password" minLength={6} className={input} value={confirmation} onChange={(event) => setConfirmation(event.target.value)} required /></div>
          {msg && <p className="text-xs text-amber-400">{msg}</p>}
          <button disabled={busy} className="w-full py-3 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-medium text-sm disabled:opacity-60">{busy ? 'Enregistrement...' : 'Enregistrer le mot de passe'}</button>
        </form>
      </div>
    </div>
  );
}

// ---------------- Application connectée ----------------
function Main({ session }) {
  const uid = session.user.id;
  const [profile, setProfile] = useState(null);
  const [agents, setAgents] = useState([]);
  const [balanceDrafts, setBalanceDrafts] = useState({});
  const [savingBalanceId, setSavingBalanceId] = useState(null);
  const [requests, setRequests] = useState([]);
  const [types, setTypes] = useState([]);
  const [planning, setPlanning] = useState([]);
  const [tab, setTab] = useState('dashboard');
  const [requestFilters, setRequestFilters] = useState({ type: '', agent: '', status: '' });
  const [notifOpen, setNotifOpen] = useState(false);
  const [toast, setToast] = useState(null);
  const [busy, setBusy] = useState(false);
  const [form, setForm] = useState({ type_id: '', startDate: '', endDate: '', startTime: '', endTime: '', file: null });

  const showToast = (message, type = 'success') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3500);
  };

  const load = useCallback(async () => {
    const [p, r, t, pl] = await Promise.all([
      supabase.from('profiles').select('*').eq('id', uid).single(),
      supabase.from('leave_requests').select('id,agent_id,type_id,date_debut,date_fin,heure_debut,heure_fin,justificatif_path,statut,etape,manager_visa_at,rh_visa_at,rejete_etape,created_at,agent:profiles(prenom,nom,service,email),type:leave_types(libelle)').order('created_at', { ascending: false }),
      supabase.from('leave_types').select('*').order('id'),
      supabase.rpc('get_planning'),
    ]);
    if (p.data) setProfile(p.data);
    if (r.data) setRequests(r.data);
    if (t.data) {
      const available = t.data.filter((type) => /^(congé annuel|permission|maladie|maternité|paternité|télétravail)$/i.test(type.libelle));
      setTypes(available);
      setForm((f) => (f.type_id ? f : { ...f, type_id: available[0]?.id ?? '' }));
    }
    if (pl.data) setPlanning(pl.data);
    if (p.data?.role === 'rh') {
      const team = await supabase.from('profiles').select('id,prenom,nom,service,role,solde_conges,solde_permissions,conges_consomme,permissions_consomme').in('role', ['agent', 'manager']).order('nom');
      if (team.data) {
        setAgents(team.data);
        setBalanceDrafts(Object.fromEntries(team.data.map((agent) => [agent.id, {
          conges: String(agent.solde_conges ?? 0), permissions: String(agent.solde_permissions ?? 0),
        }])));
      }
      if (team.error) showToast(team.error.message, 'error');
    } else {
      setAgents([]);
      setBalanceDrafts({});
    }
    const err = p.error || r.error || t.error;
    if (err) showToast(err.message, 'error');
  }, [uid]);

  useEffect(() => { load(); }, [load]);

  if (!profile) return <div className="min-h-screen bg-slate-900 text-slate-400 flex items-center justify-center text-sm">Chargement...</div>;

  const role = profile.role;
  const isAgent = role === 'agent';
  const mine = requests.filter((r) => r.agent_id === uid);
  const toValidate = requests.filter((r) => r.statut === 'en_attente' && r.agent_id !== uid &&
    (role === 'rh' || (role === 'manager' && r.etape === 'manager')));
  const filteredRequests = requests.filter((request) =>
    (!requestFilters.type || String(request.type_id) === requestFilters.type)
    && (!requestFilters.agent || request.agent_id === requestFilters.agent)
    && (!requestFilters.status || request.statut === requestFilters.status));
  const notifs = [
    ...mine.filter((r) => r.statut !== 'en_attente').slice(0, 3).map((r) => ({
      title: r.statut === 'valide' ? 'Demande approuvée' : 'Demande rejetée',
      text: `${r.type?.libelle} du ${fr(r.date_debut)} au ${fr(r.date_fin)}.`,
      color: r.statut === 'valide' ? 'text-emerald-300' : 'text-rose-300',
    })),
    ...(toValidate.length ? [{ title: 'À valider', text: `${toValidate.length} demande(s) attendent votre décision.`, color: 'text-amber-300' }] : []),
  ];
  const allowedTypes = types.filter((type) => /^(congé annuel|permission|maladie|maternité|paternité|télétravail)$/i.test(type.libelle));
  const selectedType = allowedTypes.find((type) => String(type.id) === String(form.type_id));
  const selectedTypeName = selectedType?.libelle?.toLowerCase() ?? '';
  const isPermission = selectedTypeName === 'permission';
  const proofRequired = selectedType?.justificatif_obligatoire || /^(maladie|maternité|paternité)$/.test(selectedTypeName);

  const create = async (e) => {
    e.preventDefault();
    const endDate = isPermission ? form.startDate : form.endDate;
    const n = calcDays(form.startDate, endDate);
    if (!form.startDate || (!isPermission && !form.endDate)) return showToast('Veuillez choisir les dates obligatoires.', 'error');
    if (!isPermission && n <= 0) return showToast('La date de fin doit être postérieure à la date de début.', 'error');
    if (isPermission && (!form.startTime || !form.endTime || form.endTime <= form.startTime)) return showToast('Vérifiez les heures de début et de fin.', 'error');
    if (proofRequired && !form.file) return showToast('Un justificatif est obligatoire pour ce type de demande.', 'error');
    if (form.file && form.file.size > 5 * 1024 * 1024) return showToast('Fichier trop lourd (5 Mo max)', 'error');
    setBusy(true);
    let path = null;
    if (form.file) {
      path = `${uid}/${Date.now()}-${form.file.name.replace(/[^\w.-]/g, '_')}`;
      const up = await supabase.storage.from('justificatifs').upload(path, form.file);
      if (up.error) { setBusy(false); return showToast(up.error.message, 'error'); }
    }
    const { error } = await supabase.from('leave_requests').insert({
      agent_id: uid, type_id: Number(form.type_id), date_debut: form.startDate,
      date_fin: endDate, heure_debut: isPermission ? form.startTime : null,
      heure_fin: isPermission ? form.endTime : null, justificatif_path: path,
    });
    setBusy(false);
    if (error) return showToast(error.message, 'error');
    showToast('Votre demande a été soumise avec succès !');
    setForm({ type_id: allowedTypes[0]?.id ?? '', startDate: '', endDate: '', startTime: '', endTime: '', file: null });
    await load();
    setTab('demandes');
  };

  const update = async (id, changes, okMsg) => {
    const { error } = await supabase.from('leave_requests').update(changes).eq('id', id);
    if (error) return showToast(error.message, 'error');
    showToast(okMsg);
    load();
  };
  const approve = (r) => update(r.id, {
    statut: 'valide', etape: 'termine',
    ...(role === 'manager' ? { manager_visa_at: new Date().toISOString() } : { rh_visa_at: new Date().toISOString() }),
  }, 'Demande validée.');
  const reject = (r) => update(r.id, { statut: 'rejete', rejete_etape: role, etape: 'termine' }, 'Demande refusée.');
  const exportRequests = () => {
    const rows = [['Employé', 'Type', 'Date de début', 'Date de fin', 'Statut'], ...filteredRequests.map((request) => [
      `${request.agent?.prenom || ''} ${request.agent?.nom || ''}`.trim(),
      request.type?.libelle || '', request.date_debut, request.date_fin,
      { en_attente: 'En attente', valide: 'Validée', rejete: 'Refusée', annule: 'Annulée' }[request.statut] || request.statut,
    ])];
    const csv = `\uFEFF${rows.map((row) => row.map((value) => `"${String(value).replace(/"/g, '""')}"`).join(';')).join('\r\n')}`;
    const link = document.createElement('a');
    link.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }));
    link.download = 'demandes-digirh.csv';
    link.click();
    URL.revokeObjectURL(link.href);
  };
  const saveAgentBalance = async (agent) => {
    const draft = balanceDrafts[agent.id] || {};
    const conges = Number(draft.conges);
    const permissions = Number(draft.permissions);
    if (draft.conges === '' || draft.permissions === '' || !Number.isFinite(conges) || conges < 0 || !Number.isFinite(permissions) || permissions < 0) {
      return showToast('Les soldes doivent être des nombres positifs ou nuls.', 'error');
    }
    setSavingBalanceId(agent.id);
    const { error } = await supabase.from('profiles').update({
      solde_conges: conges,
      solde_permissions: permissions,
    }).eq('id', agent.id);
    setSavingBalanceId(null);
    if (error) return showToast(error.message, 'error');
    setAgents((current) => current.map((item) => item.id === agent.id
      ? { ...item, solde_conges: conges, solde_permissions: permissions }
      : item));
    showToast(`Soldes de ${agent.nom} mis à jour.`);
  };
  const cancel = (r) => {
    if (!window.confirm('Annuler cette demande ?')) return;
    update(r.id, { statut: 'annule', etape: 'termine' }, 'Demande annulée.');
  };
  const openFile = async (path) => {
    if (role !== 'rh') return showToast('Les justificatifs sont réservés au RH.', 'error');
    const { data, error } = await supabase.storage.from('justificatifs').createSignedUrl(path, 60);
    if (error) return showToast(error.message, 'error');
    window.open(data.signedUrl, '_blank');
  };

  const navBtn = (id, Icon, text, extra, activeCls = 'bg-indigo-600 shadow-indigo-600/30') => (
    <button onClick={() => setTab(id)} className={`w-full flex items-center justify-between px-4 py-3 rounded-xl text-sm font-medium transition-all ${tab === id ? `${activeCls} text-white shadow-lg font-semibold` : 'text-slate-400 hover:bg-slate-800 hover:text-white'}`}>
      <div className="flex items-center gap-3"><Icon className="w-5 h-5" />{text}</div>{extra}
    </button>
  );
  const displayName = profile.prenom ? `${profile.prenom} ${profile.nom}` : profile.nom;
  const initials = displayName.split(' ').map((n) => n[0]).join('').slice(0, 2).toUpperCase();
  const startRequest = (name) => {
    const type = allowedTypes.find((item) => item.libelle.toLowerCase() === name.toLowerCase());
    setForm({ type_id: type?.id ?? '', startDate: '', endDate: '', startTime: '', endTime: '', file: null });
    setTab('nouvelle');
  };
  const teamEvents = planning.map((item, index) => ({
    id: `${item.nom}-${item.date_debut}-${index}`,
    start: item.date_debut,
    end: item.date_fin,
    title: /maladie/i.test(item.libelle) ? 'Absence' : item.libelle,
    person: item.nom,
  }));
  const pendingByStatus = [
    { label: 'En attente', count: requests.filter((request) => request.statut === 'en_attente').length, color: 'bg-amber-400' },
    { label: 'Validées', count: requests.filter((request) => request.statut === 'valide').length, color: 'bg-emerald-500' },
    { label: 'Refusées', count: requests.filter((request) => request.statut === 'rejete').length, color: 'bg-rose-500' },
  ];
  const weekEnd = new Date();
  weekEnd.setDate(weekEnd.getDate() + 6);
  const weekEndIso = `${weekEnd.getFullYear()}-${String(weekEnd.getMonth() + 1).padStart(2, '0')}-${String(weekEnd.getDate()).padStart(2, '0')}`;
  const thisWeekAbsences = planning.filter((item) => item.date_debut <= weekEndIso);

  return (
    <div className="min-h-screen bg-slate-900 text-slate-100 flex flex-col font-sans">
      <Toast toast={toast} />

      <header className="bg-slate-800/80 backdrop-blur-md border-b border-slate-700/60 sticky top-0 z-40">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex items-center justify-between h-16">
          <Logo />
          <div className="flex items-center gap-4">
            <div className="relative">
              <button onClick={() => setNotifOpen(!notifOpen)} className="p-2 rounded-xl text-slate-300 hover:bg-slate-700/60 relative" title="Notifications">
                <Bell className="w-5 h-5" />
                {notifs.length > 0 && <span className="absolute top-1.5 right-1.5 w-2.5 h-2.5 bg-indigo-500 rounded-full ring-2 ring-slate-800" />}
              </button>
              {notifOpen && (
                <div className="absolute right-0 mt-3 w-80 bg-slate-800 border border-slate-700 rounded-2xl shadow-2xl p-4 z-50">
                  <h4 className="font-semibold text-sm text-white pb-3 border-b border-slate-700 mb-3">Notifications</h4>
                  <div className="space-y-3">
                    {notifs.length === 0 && <p className="text-xs text-slate-400">Rien de nouveau.</p>}
                    {notifs.map((n, i) => (
                      <div key={i} className="p-2.5 rounded-xl bg-slate-700/40 text-xs">
                        <div className={`font-semibold ${n.color}`}>{n.title}</div>
                        <div className="text-slate-300 mt-1">{n.text}</div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
            <div className="flex items-center gap-3 pl-3 border-l border-slate-700">
              <div className="w-9 h-9 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-600 flex items-center justify-center text-white font-bold text-sm">{initials}</div>
              <div className="hidden sm:block text-left">
                <div className="text-sm font-medium text-white leading-tight">{displayName}</div>
                <div className="text-xs text-indigo-400">{ROLE_LABEL[role]}{profile.service ? ` • ${profile.service}` : ''}</div>
              </div>
              <button onClick={() => supabase.auth.signOut()} className="p-2 rounded-xl text-slate-300 hover:bg-slate-700/60" title="Déconnexion"><LogOut className="w-5 h-5" /></button>
            </div>
          </div>
        </div>
      </header>

      <div className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8 flex flex-col md:flex-row gap-8">
        <aside className="w-full md:w-64 shrink-0">
          <nav className="space-y-2 md:sticky md:top-24">
            {navBtn('dashboard', BarChart3, 'Accueil')}
            {navBtn('nouvelle', PlusCircle, 'Nouvelle demande')}
            {navBtn('demandes', isAgent ? FileText : UserCheck, isAgent ? 'Mes demandes' : role === 'rh' ? 'Demandes RH' : 'Validation',
              <span className="bg-slate-700 text-xs px-2 py-0.5 rounded-full font-mono text-slate-300">{isAgent ? mine.length : toValidate.length}</span>)}
          </nav>
        </aside>

        <main className="flex-1 min-w-0">
          {tab === 'dashboard' && (
            <div className="space-y-6">
              <div className="bg-gradient-to-r from-slate-800 via-slate-800 to-indigo-950/60 p-6 rounded-2xl border border-slate-700/70">
                <h1 className="text-2xl font-bold text-white mb-1">Bonjour, {profile.prenom || profile.nom.split(' ')[0]} 👋</h1>
                <p className="text-slate-400 text-sm">{isAgent ? "Consultez le solde de vos congés et l'état d'avancement de vos demandes." : "Supervisez les demandes d'absences et gérez les validations."}</p>
              </div>
              {isAgent && <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <button onClick={() => startRequest('Congé annuel')} className="rounded-xl bg-indigo-600 hover:bg-indigo-500 px-4 py-3 text-left text-sm font-semibold text-white">Nouveau congé</button>
                <button onClick={() => startRequest('Permission')} className="rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 px-4 py-3 text-left text-sm font-semibold text-white">Nouvelle permission</button>
                <button onClick={() => startRequest('Maladie')} className="rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 px-4 py-3 text-left text-sm font-semibold text-white">Déclarer une absence</button>
              </div>}
              {role === 'manager' && <div className={`${card} p-5`}>
                <h2 className="text-sm font-semibold text-white mb-4">{role === 'manager' ? 'Demandes de mon équipe par statut' : 'Demandes par statut'}</h2>
                {pendingByStatus.map((item) => <div key={item.label} className="grid grid-cols-[90px_1fr_32px] items-center gap-3 mb-3 text-xs text-slate-300">
                  <span>{item.label}</span><div className="h-2 overflow-hidden rounded-full bg-slate-700"><div className={`${item.color} h-full`} style={{ width: `${requests.length ? Math.max(4, item.count / requests.length * 100) : 0}%` }} /></div><strong>{item.count}</strong>
                </div>)}
              </div>}
              {role === 'rh' && <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                {[
                  ['Congés par mois', Array.from({ length: 6 }, (_, index) => {
                    const month = new Date();
                    month.setMonth(month.getMonth() - (5 - index));
                    const count = requests.filter((request) => {
                      const date = new Date(request.created_at);
                      return date.getFullYear() === month.getFullYear() && date.getMonth() === month.getMonth() && request.statut === 'valide';
                    }).length;
                    return [new Intl.DateTimeFormat('fr-FR', { month: 'short' }).format(month), count];
                  })],
                  ['Demandes par type', allowedTypes.map((type) => [type.libelle, requests.filter((request) => String(request.type_id) === String(type.id)).length])],
                  ['Demandes par statut', pendingByStatus.map((item) => [item.label, item.count])],
                ].map(([title, values]) => <div key={title} className={`${card} p-4`}><h2 className="text-xs font-semibold text-white mb-3">{title}</h2><div className="flex items-end gap-2 h-16">{values.map(([itemLabel, value], index) => <div key={index} className="flex min-w-0 flex-1 flex-col items-center justify-end h-full"><div className="w-full max-w-8 rounded-t bg-indigo-500/80" style={{ height: `${Math.min(44, Math.max(4, Number(value) * 10))}px` }} /><span className="mt-1 w-full truncate text-center text-[8px] text-slate-400">{itemLabel}</span></div>)}</div></div>)}
              </div>}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                {[
                  ['Congés payés restants', profile.solde_conges, `${profile.conges_consomme ?? 0} jour(s) consommé(s)`, 'text-white', Calendar, 'bg-indigo-500/10 text-indigo-400'],
                  ['Permissions restantes', profile.solde_permissions, `${profile.permissions_consomme ?? 0} jour(s) consommé(s)`, 'text-white', Clock, 'bg-teal-500/10 text-teal-400'],
                  ['Mes Demandes en Attente', mine.filter((r) => r.statut === 'en_attente').length, '', 'text-amber-400', Clock, 'bg-amber-500/10 text-amber-400'],
                  ['Mes Demandes Validées', mine.filter((r) => r.statut === 'valide').length, '', 'text-emerald-400', CheckCircle2, 'bg-emerald-500/10 text-emerald-400'],
                ].map(([t, v, u, c, Icon, ic]) => (
                  <div key={t} className={`${card} p-5`}>
                    <div className="flex items-center justify-between text-slate-400 mb-3">
                      <span className="text-xs font-semibold uppercase tracking-wider">{t}</span>
                      <div className={`p-2 rounded-xl ${ic}`}><Icon className="w-5 h-5" /></div>
                    </div>
                    <div className={`text-3xl font-bold ${c}`}>{v} <span className="text-sm font-normal text-slate-400">{u}</span></div>
                    {(t === 'Congés payés restants' || t === 'Permissions restantes') && <div className="text-xs text-slate-400 mt-1">{u}</div>}
                  </div>
                ))}
              </div>
              {isAgent && <div className={`${card} p-5`}>
                <h2 className="text-sm font-semibold text-white mb-3">Congés pris et restants</h2>
                <div className="h-3 rounded-full bg-slate-700 overflow-hidden"><div className="h-full bg-indigo-500" style={{ width: `${Math.min(100, (Number(profile.conges_consomme || 0) / Math.max(1, Number(profile.conges_consomme || 0) + Number(profile.solde_conges || 0))) * 100)}%` }} /></div>
                <div className="mt-2 flex justify-between text-xs text-slate-400"><span>{profile.conges_consomme || 0} pris</span><span>{profile.solde_conges || 0} restants</span></div>
              </div>}
              {role !== 'agent' && <div className={`${card} p-4`}><h2 className="text-sm font-semibold text-white mb-3">{role === 'rh' ? 'Absences de l’entreprise' : 'Absences de l’équipe'}</h2>
                <CalendarBoard events={teamEvents} filterable={role === 'rh'} />
                <div className="mt-4 space-y-2">{thisWeekAbsences.map((item, index) => <div key={`${item.nom}-${item.date_debut}-${index}`} className="flex justify-between gap-3 border-t border-slate-700/60 pt-2 text-xs"><span>{item.nom} · {/maladie/i.test(item.libelle) ? 'Absence' : item.libelle}</span><span className="text-slate-400">{fr(item.date_debut)}</span></div>)}</div>
              </div>}
              <div className={`${card} p-6`}>
                <div className="flex items-center justify-between mb-4">
                  <h3 className="font-semibold text-white text-base">Aperçu Récent des Demandes</h3>
                  <button onClick={() => setTab('demandes')} className="text-xs text-indigo-400 hover:text-indigo-300 font-medium flex items-center gap-1">Voir tout <ArrowRight className="w-3.5 h-3.5" /></button>
                </div>
                <div className="space-y-3">
                  {(isAgent ? mine : requests).length === 0 && <p className="text-xs text-slate-400">Aucune demande pour le moment.</p>}
                  {(isAgent ? mine : requests).slice(0, 3).map((r) => (
                    <div key={r.id} className="p-3.5 bg-slate-900/60 rounded-xl border border-slate-700/40 flex items-center justify-between gap-4">
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="w-10 h-10 rounded-xl bg-slate-800 flex items-center justify-center text-slate-300 font-semibold text-xs shrink-0">{days(r)}j</div>
                        <div className="min-w-0">
                          <div className="text-sm font-semibold text-white truncate">{r.type?.libelle}</div>
                          <div className="text-xs text-slate-400">Du {fr(r.date_debut)} au {fr(r.date_fin)} • par <span className="text-slate-300">{r.agent?.prenom} {r.agent?.nom}</span></div>
                        </div>
                      </div>
                      <Badge r={r} />
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {tab === 'nouvelle' && (
            <div className="max-w-3xl mx-auto">
              <div className={`${card} p-6 sm:p-8 shadow-lg`}>
                <div className="border-b border-slate-700/60 pb-4 mb-6">
                  <h2 className="text-xl font-bold text-white flex items-center gap-2"><PlusCircle className="w-6 h-6 text-indigo-400" />Nouvelle demande</h2>
                </div>
                <form onSubmit={create} className="space-y-5">
                  <div>
                    <label className={label}>Type de demande <span className="text-rose-400">*</span></label>
                    <select className={input} value={form.type_id} onChange={(e) => setForm({ ...form, type_id: e.target.value, startDate: '', endDate: '', startTime: '', endTime: '', file: null })} required>
                      {allowedTypes.map((t) => <option key={t.id} value={t.id}>{t.libelle}</option>)}
                    </select>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div><label className={label}>{isPermission ? 'Date' : 'Date de début'} <span className="text-rose-400">*</span></label><input type="date" className={input} value={form.startDate} onChange={(e) => setForm({ ...form, startDate: e.target.value })} required /></div>
                    {!isPermission && <div><label className={label}>Date de fin <span className="text-rose-400">*</span></label><input type="date" min={form.startDate || undefined} className={input} value={form.endDate} onChange={(e) => setForm({ ...form, endDate: e.target.value })} required /></div>}
                  </div>
                  {isPermission && <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div><label className={label}>Heure de début <span className="text-rose-400">*</span></label><input type="time" className={input} value={form.startTime} onChange={(e) => setForm({ ...form, startTime: e.target.value })} required /></div>
                    <div><label className={label}>Heure de fin <span className="text-rose-400">*</span></label><input type="time" className={input} value={form.endTime} onChange={(e) => setForm({ ...form, endTime: e.target.value })} required /></div>
                  </div>}
                  {!isPermission && form.startDate && form.endDate && (
                    <div className="p-3 bg-indigo-950/40 border border-indigo-500/30 rounded-xl flex items-center justify-between text-xs">
                      <span className="text-slate-300">Durée calculée :</span>
                      <span className="font-bold text-indigo-300 text-sm">{calcDays(form.startDate, form.endDate)} jour(s)</span>
                    </div>
                  )}
                  {proofRequired && <div>
                    <label className={label}>Pièce justificative <span className="text-rose-400">*</span></label>
                    <div className="border-2 border-dashed border-slate-700 hover:border-indigo-500/50 rounded-2xl p-4 text-center bg-slate-900/40">
                      <input type="file" id="file-upload" accept=".pdf,.jpg,.jpeg,.png,application/pdf,image/jpeg,image/png" aria-required="true" className="hidden" onChange={(e) => setForm({ ...form, file: e.target.files[0] || null })} />
                      <label htmlFor="file-upload" className="cursor-pointer flex flex-col items-center gap-2">
                        <Upload className="w-6 h-6 text-slate-400" />
                        <span className="text-xs text-slate-300 font-medium">{form.file ? form.file.name : 'Cliquez pour joindre un justificatif (PDF, JPG, PNG)'}</span>
                        <span className="text-[10px] text-slate-500">Taille max : 5 Mo</span>
                      </label>
                    </div>
                  </div>}
                  <div className="flex justify-end pt-4 border-t border-slate-700/60">
                    <button disabled={busy} className="px-6 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-medium text-xs shadow-lg shadow-indigo-600/30 flex items-center gap-2 disabled:opacity-60">
                      <PlusCircle className="w-4 h-4" />{busy ? 'Envoi...' : 'Envoyer'}
                    </button>
                  </div>
                </form>
              </div>
            </div>
          )}

          {tab === 'demandes' && (
            <div className="space-y-6">
              <div>
                <h2 className="text-xl font-bold text-white">{isAgent ? "Mes Demandes d'Absence" : 'Registre des Demandes'}</h2>
                <p className="text-xs text-slate-400">Suivez le traitement et consultez l'historique complet.</p>
              </div>
              {!isAgent && <div className="flex flex-wrap gap-3">
                <select aria-label="Filtrer par type" className={`${input} w-auto`} value={requestFilters.type} onChange={(event) => setRequestFilters({ ...requestFilters, type: event.target.value })}><option value="">Tous les types</option>{allowedTypes.map((type) => <option key={type.id} value={type.id}>{type.libelle}</option>)}</select>
                {role === 'rh' && <select aria-label="Filtrer par employé" className={`${input} w-auto`} value={requestFilters.agent} onChange={(event) => setRequestFilters({ ...requestFilters, agent: event.target.value })}><option value="">Tous les employés</option>{agents.map((agent) => <option key={agent.id} value={agent.id}>{agent.prenom} {agent.nom}</option>)}</select>}
                <select aria-label="Filtrer par statut" className={`${input} w-auto`} value={requestFilters.status} onChange={(event) => setRequestFilters({ ...requestFilters, status: event.target.value })}><option value="">Tous les statuts</option><option value="en_attente">En attente</option><option value="valide">Validée</option><option value="rejete">Refusée</option></select>
                {role === 'rh' && <button onClick={exportRequests} className="px-4 py-2 rounded-xl bg-indigo-600 text-white text-xs font-semibold">Exporter en Excel</button>}
              </div>}
              {filteredRequests.length === 0 && <p className="text-sm text-slate-400">Aucune demande.</p>}
              <div className="space-y-4">
                {filteredRequests.map((r) => (
                  <div key={r.id} className={`${card} p-5 space-y-4`}>
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-slate-700/50">
                      <div className="flex flex-wrap items-center gap-3">
                        <span className="font-mono text-xs px-2.5 py-1 bg-slate-900 text-indigo-400 rounded-lg border border-slate-700">REQ-{String(r.id).padStart(4, '0')}</span>
                        <h3 className="font-bold text-white text-base">{r.type?.libelle}</h3>
                        <span className="text-xs text-slate-400">• Par <strong>{r.agent?.prenom} {r.agent?.nom}</strong></span>
                      </div>
                      <div className="flex items-center gap-2">
                        <Badge r={r} long />
                        {r.agent_id === uid && r.statut === 'en_attente' && (
                          <button onClick={() => cancel(r)} className="px-3 py-1 rounded-full border border-rose-500/30 text-rose-300 hover:bg-rose-500/10 text-xs font-medium">Annuler</button>
                        )}
                      </div>
                    </div>
                    {!isAgent && r.statut === 'en_attente' && toValidate.some((request) => request.id === r.id) && <div className="flex justify-end gap-2">
                      <button onClick={() => reject(r)} className="px-4 py-2 rounded-xl border border-rose-500/30 text-rose-300 text-xs font-semibold">Refuser</button>
                      <button onClick={() => approve(r)} className="px-4 py-2 rounded-xl bg-emerald-600 text-white text-xs font-semibold">Valider</button>
                    </div>}
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs text-slate-300">
                      <div><span className="text-slate-500 block">Période :</span><span className="font-medium text-slate-200">{r.heure_debut ? `${fr(r.date_debut)} · ${r.heure_debut.slice(0, 5)}–${r.heure_fin.slice(0, 5)}` : `Du ${fr(r.date_debut)} au ${fr(r.date_fin)} (${days(r)} jour(s) ouvrés)`}</span></div>
                      <div>
                        <span className="text-slate-500 block">Justificatif :</span>
                        {r.justificatif_path && role === 'rh'
                          ? <button onClick={() => openFile(r.justificatif_path)} className="text-indigo-400 hover:underline flex items-center gap-1 font-medium"><FileText className="w-3.5 h-3.5" />Ouvrir le fichier</button>
                          : <span className="text-slate-500 italic">Confidentiel</span>}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {tab === 'validation' && !isAgent && (
            <div className="space-y-6">
              <div>
                <h2 className="text-xl font-bold text-white">Espace Validation — {ROLE_LABEL[role]}</h2>
                <p className="text-xs text-slate-400">{role === 'manager' ? 'Demandes de votre équipe en attente de votre avis.' : 'Demandes déjà visées par les managers, en attente de validation finale.'}</p>
              </div>
              {toValidate.length === 0 ? (
                <div className="bg-slate-800/50 rounded-2xl border border-slate-700/60 p-12 text-center">
                  <CheckCircle2 className="w-12 h-12 text-emerald-400 mx-auto mb-3" />
                  <h3 className="text-lg font-bold text-white">Toutes les demandes sont traitées !</h3>
                  <p className="text-xs text-slate-400 mt-1">Aucune demande en attente pour le moment.</p>
                </div>
              ) : (
                <div className="space-y-4">
                  {toValidate.map((r) => (
                    <div key={r.id} className="bg-slate-800 rounded-2xl border border-purple-500/30 p-6 space-y-4 shadow-xl">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-3">
                          <div className="w-10 h-10 rounded-xl bg-purple-600/20 text-purple-300 flex items-center justify-center font-bold text-sm">{r.agent?.nom.split(' ').map((n) => n[0]).join('').slice(0, 2)}</div>
                          <div>
                            <h3 className="font-bold text-white text-base">{r.agent?.nom}</h3>
                            <div className="text-xs text-slate-400">{r.agent?.service || '—'} • Soumis le {fr(r.created_at)}</div>
                          </div>
                        </div>
                        <span className="bg-amber-500/10 text-amber-400 border border-amber-500/30 text-xs px-3 py-1 rounded-full font-medium">À traiter</span>
                      </div>
                      <div className="bg-slate-900/60 p-4 rounded-xl space-y-2 text-xs">
                        <div className="flex justify-between"><span className="text-slate-400">Type :</span><span className="font-semibold text-white">{r.type?.libelle}</span></div>
                        <div className="flex justify-between"><span className="text-slate-400">Période :</span><span className="font-semibold text-indigo-300">Du {fr(r.date_debut)} au {fr(r.date_fin)} ({days(r)} jours)</span></div>
                        {r.justificatif_path && role === 'rh' && <button onClick={() => openFile(r.justificatif_path)} className="text-indigo-400 hover:underline flex items-center gap-1 font-medium"><FileText className="w-3.5 h-3.5" />Voir le justificatif</button>}
                      </div>
                      <div className="flex justify-end gap-3 pt-2">
                        <button onClick={() => reject(r)} className="px-4 py-2 bg-rose-500/10 hover:bg-rose-500/20 text-rose-300 border border-rose-500/30 rounded-xl text-xs font-semibold flex items-center gap-1.5"><X className="w-4 h-4" />Rejeter la demande</button>
                        <button onClick={() => approve(r)} className="px-5 py-2 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl text-xs font-semibold shadow-lg shadow-emerald-600/30 flex items-center gap-1.5"><Check className="w-4 h-4" />Valider</button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {tab === 'planning' && (
            <div className="space-y-6">
              <div>
                <h2 className="text-xl font-bold text-white">Planning des Absences</h2>
                <p className="text-xs text-slate-400">Absences validées à venir {role === 'rh' ? "dans toute l'entreprise" : 'dans votre service'}.</p>
              </div>
              <CalendarBoard events={planning.map((item, index) => ({
                id: `${item.nom}-${item.date_debut}-${index}`,
                start: item.date_debut,
                end: item.date_fin,
                title: item.libelle,
                person: item.nom,
              }))} />
            </div>
          )}

          {tab === 'soldes' && role === 'rh' && (
            <div className="space-y-6">
              <div>
                <h2 className="text-xl font-bold text-white">Soldes des agents</h2>
                <p className="text-xs text-slate-400">Attribuez et ajustez les jours disponibles pour chaque agent.</p>
              </div>
              {agents.length === 0 ? <p className="text-sm text-slate-400">Aucun agent inscrit.</p> : (
                <div className="space-y-3">
                  {agents.map((agent) => {
                    const draft = balanceDrafts[agent.id] || { conges: '', permissions: '' };
                    return (
                      <div key={agent.id} className={`${card} p-4 sm:p-5`}>
                        <div className="flex flex-col lg:flex-row lg:items-center gap-4">
                          <div className="min-w-0 flex-1">
                            <div className="font-semibold text-white text-sm">{agent.nom}</div>
                            <div className="text-xs text-slate-400 mt-1">{agent.service || 'Service non renseigné'}</div>
                            <div className="text-xs text-slate-400 mt-1">Consommés : {agent.conges_consomme ?? 0} j de congés · {agent.permissions_consomme ?? 0} j de permissions</div>
                          </div>
                          <label className="text-xs text-slate-400 flex items-center gap-2">Congés payés
                            <input type="number" min="0" step="1" className={`${input} w-24`} value={draft.conges} onChange={(event) => setBalanceDrafts((current) => ({ ...current, [agent.id]: { ...draft, conges: event.target.value } }))} />
                            <span>jours</span>
                          </label>
                          <label className="text-xs text-slate-400 flex items-center gap-2">Permissions
                            <input type="number" min="0" step="1" className={`${input} w-24`} value={draft.permissions} onChange={(event) => setBalanceDrafts((current) => ({ ...current, [agent.id]: { ...draft, permissions: event.target.value } }))} />
                            <span>jours</span>
                          </label>
                          <button onClick={() => saveAgentBalance(agent)} disabled={savingBalanceId === agent.id} className="px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold disabled:opacity-60">
                            {savingBalanceId === agent.id ? 'Enregistrement...' : 'Enregistrer'}
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}
        </main>
      </div>
    </div>
  );
}

export default function App() {
  const [session, setSession] = useState(undefined);
  const [demoMode, setDemoMode] = useState(false);
  const [passwordRecovery, setPasswordRecovery] = useState(false);
  useEffect(() => {
    if (!configured) return;
    supabase.auth.getSession().then(({ data }) => setSession(data.session));
    const { data } = supabase.auth.onAuthStateChange((event, s) => {
      setSession(s);
      if (event === 'PASSWORD_RECOVERY') setPasswordRecovery(true);
    });
    return () => data.subscription.unsubscribe();
  }, []);

  if (!configured) return <DemoApp />;
  if (session === undefined) return <div className="min-h-screen bg-slate-900" />;
  if (demoMode) return <DemoApp />;
  if (passwordRecovery && session) return <PasswordRecovery onComplete={() => setPasswordRecovery(false)} />;
  return session ? <Main session={session} key={session.user.id} /> : <Login onDemo={() => setDemoMode(true)} />;
}