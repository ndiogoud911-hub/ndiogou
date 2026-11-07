import React, { useEffect, useState, useCallback } from 'react';
import {
  Calendar, Clock, CheckCircle2, XCircle, FileText, UserCheck, Bell, PlusCircle,
  Users, ChevronRight, Upload, Check, X, AlertCircle, BarChart3, LogOut,
  Sparkles, Layers, ArrowRight,
} from 'lucide-react';
import { supabase, configured } from './supabase';

const fr = (d) => new Date(d).toLocaleDateString('fr-FR');
const frt = (d) => new Date(d).toLocaleString('fr-FR', { dateStyle: 'medium', timeStyle: 'short' });
const calcDays = (s, e) => {
  if (!s || !e) return 0;
  const diff = new Date(e) - new Date(s);
  return diff < 0 ? 0 : Math.ceil(diff / 864e5) + 1;
};
const days = (r) => calcDays(r.date_debut, r.date_fin);
const input = 'w-full bg-slate-900 border border-slate-700 rounded-xl px-4 py-3 text-sm text-white focus:outline-none focus:border-indigo-500 transition-colors';
const label = 'block text-xs font-semibold text-slate-300 uppercase tracking-wider mb-2';
const card = 'bg-slate-800/80 rounded-2xl border border-slate-700/60';
const ROLE_LABEL = { agent: 'Agent', manager: 'Manager N+1', rh: 'Direction RH' };

function stepsOf(r) {
  const rej = r.rejete_etape;
  return [
    { role: 'Soumission Agent', status: 'completed', date: frt(r.created_at) },
    {
      role: 'Validation Manager N+1',
      status: r.manager_visa_at ? 'completed' : rej === 'manager' ? 'rejected' : 'pending',
      date: r.manager_visa_at ? frt(r.manager_visa_at) : 'En cours',
      note: rej === 'manager' ? r.motif_rejet : null,
    },
    {
      role: 'Validation Direction RH',
      status: r.rh_visa_at ? 'completed' : rej === 'rh' ? 'rejected'
        : r.manager_visa_at ? 'pending' : rej === 'manager' ? 'cancelled' : 'upcoming',
      date: r.rh_visa_at ? frt(r.rh_visa_at) : '-',
      note: rej === 'rh' ? r.motif_rejet : null,
    },
  ];
}
const stepLabel = (r) => (r.statut === 'valide' ? 'Terminé' : r.statut === 'rejete' ? 'Refusé' : r.etape === 'rh' ? 'Direction RH' : 'Manager N+1');

function Badge({ r, long }) {
  if (r.statut === 'valide')
    return <span className="bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 text-xs px-2.5 py-1 rounded-full font-medium inline-flex items-center gap-1"><Check className="w-3 h-3" /> {long ? 'Demande Validée' : 'Validé'}</span>;
  if (r.statut === 'rejete')
    return <span className="bg-rose-500/10 text-rose-400 border border-rose-500/20 text-xs px-2.5 py-1 rounded-full font-medium inline-flex items-center gap-1"><X className="w-3 h-3" /> {long ? 'Demande Rejetée' : 'Rejeté'}</span>;
  return <span className="bg-amber-500/10 text-amber-400 border border-amber-500/20 text-xs px-2.5 py-1 rounded-full font-medium inline-flex items-center gap-1"><Clock className="w-3 h-3" /> En attente ({stepLabel(r)})</span>;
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
      <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-indigo-600 to-violet-500 flex items-center justify-center shadow-lg shadow-indigo-500/30">
        <Layers className="w-6 h-6 text-white" />
      </div>
      <div>
        <span className="font-bold text-lg text-white tracking-wide block leading-tight">Demat<span className="text-indigo-400">RH</span></span>
        <span className="text-xs text-slate-400 block">Dématérialisation des Congés & Permissions</span>
      </div>
    </div>
  );
}

// ---------------- Connexion / Inscription ----------------
function Login() {
  const [signup, setSignup] = useState(false);
  const [f, setF] = useState({ nom: '', service: '', email: '', password: '' });
  const [msg, setMsg] = useState('');
  const [busy, setBusy] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    setMsg(''); setBusy(true);
    const { error } = signup
      ? await supabase.auth.signUp({ email: f.email.trim(), password: f.password, options: { data: { nom: f.nom.trim(), service: f.service.trim() } } })
      : await supabase.auth.signInWithPassword({ email: f.email.trim(), password: f.password });
    setBusy(false);
    if (error) setMsg(error.message);
    else if (signup) setMsg('Compte créé. Si la confirmation email est activée, vérifie ta boîte mail.');
  };

  return (
    <div className="min-h-screen bg-slate-900 flex items-center justify-center p-4">
      <div className={`${card} w-full max-w-md p-8 space-y-6`}>
        <Logo />
        <form onSubmit={submit} className="space-y-4">
          <h2 className="text-lg font-bold text-white">{signup ? 'Créer un compte' : 'Connexion'}</h2>
          {signup && (
            <>
              <div><label className={label}>Nom complet</label><input className={input} value={f.nom} onChange={(e) => setF({ ...f, nom: e.target.value })} required /></div>
              <div><label className={label}>Service</label><input className={input} value={f.service} onChange={(e) => setF({ ...f, service: e.target.value })} placeholder="Ex : Informatique" /></div>
            </>
          )}
          <div><label className={label}>Email</label><input type="email" className={input} value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} required /></div>
          <div><label className={label}>Mot de passe</label><input type="password" minLength={6} className={input} value={f.password} onChange={(e) => setF({ ...f, password: e.target.value })} required /></div>
          {msg && <p className="text-xs text-amber-400">{msg}</p>}
          <button disabled={busy} className="w-full py-3 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-medium text-sm shadow-lg shadow-indigo-600/30 disabled:opacity-60">
            {busy ? '...' : signup ? 'Créer mon compte' : 'Se connecter'}
          </button>
          <button type="button" onClick={() => { setSignup(!signup); setMsg(''); }} className="w-full text-xs text-indigo-400 hover:text-indigo-300">
            {signup ? 'Déjà un compte ? Se connecter' : "Pas de compte ? S'inscrire"}
          </button>
        </form>
      </div>
    </div>
  );
}

// ---------------- Application connectée ----------------
function Main({ session }) {
  const uid = session.user.id;
  const [profile, setProfile] = useState(null);
  const [requests, setRequests] = useState([]);
  const [types, setTypes] = useState([]);
  const [planning, setPlanning] = useState([]);
  const [tab, setTab] = useState('dashboard');
  const [notifOpen, setNotifOpen] = useState(false);
  const [toast, setToast] = useState(null);
  const [busy, setBusy] = useState(false);
  const [form, setForm] = useState({ type_id: '', startDate: '', endDate: '', reason: '', file: null });

  const showToast = (message, type = 'success') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3500);
  };

  const load = useCallback(async () => {
    const [p, r, t, pl] = await Promise.all([
      supabase.from('profiles').select('*').eq('id', uid).single(),
      supabase.from('leave_requests').select('*, agent:profiles(nom,service), type:leave_types(libelle)').order('created_at', { ascending: false }),
      supabase.from('leave_types').select('*').order('id'),
      supabase.rpc('get_planning'),
    ]);
    if (p.data) setProfile(p.data);
    if (r.data) setRequests(r.data);
    if (t.data) { setTypes(t.data); setForm((f) => (f.type_id ? f : { ...f, type_id: t.data[0]?.id ?? '' })); }
    if (pl.data) setPlanning(pl.data);
    const err = p.error || r.error || t.error;
    if (err) showToast(err.message, 'error');
  }, [uid]);

  useEffect(() => { load(); }, [load]);

  if (!profile) return <div className="min-h-screen bg-slate-900 text-slate-400 flex items-center justify-center text-sm">Chargement...</div>;

  const role = profile.role;
  const isAgent = role === 'agent';
  const mine = requests.filter((r) => r.agent_id === uid);
  const toValidate = requests.filter((r) => r.statut === 'en_attente' && r.agent_id !== uid &&
    ((role === 'manager' && r.etape === 'manager') || (role === 'rh' && r.etape === 'rh')));
  const notifs = [
    ...mine.filter((r) => r.statut !== 'en_attente').slice(0, 3).map((r) => ({
      title: r.statut === 'valide' ? 'Demande approuvée' : 'Demande rejetée',
      text: `${r.type?.libelle} du ${fr(r.date_debut)} au ${fr(r.date_fin)}.`,
      color: r.statut === 'valide' ? 'text-emerald-300' : 'text-rose-300',
    })),
    ...(toValidate.length ? [{ title: 'À valider', text: `${toValidate.length} demande(s) attendent votre décision.`, color: 'text-amber-300' }] : []),
  ];

  const create = async (e) => {
    e.preventDefault();
    const n = calcDays(form.startDate, form.endDate);
    if (!form.startDate || !form.endDate || !form.reason.trim()) return showToast('Veuillez remplir tous les champs obligatoires', 'error');
    if (n <= 0) return showToast('La date de fin doit être postérieure à la date de début', 'error');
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
      date_fin: form.endDate, motif: form.reason.trim(), justificatif_path: path,
    });
    setBusy(false);
    if (error) return showToast(error.message, 'error');
    showToast('Votre demande a été soumise avec succès !');
    setForm({ type_id: types[0]?.id ?? '', startDate: '', endDate: '', reason: '', file: null });
    await load();
    setTab('demandes');
  };

  const update = async (id, changes, okMsg) => {
    const { error } = await supabase.from('leave_requests').update(changes).eq('id', id);
    if (error) return showToast(error.message, 'error');
    showToast(okMsg);
    load();
  };
  const approve = (r) => update(r.id,
    r.etape === 'manager' ? { manager_visa_at: new Date().toISOString(), etape: 'rh' }
      : { rh_visa_at: new Date().toISOString(), etape: 'termine', statut: 'valide' },
    'Demande approuvée avec succès !');
  const reject = (r) => {
    const motif = prompt('Motif du rejet :');
    if (motif === null) return;
    update(r.id, { statut: 'rejete', rejete_etape: r.etape, etape: 'termine', motif_rejet: motif || 'Non spécifié' }, 'Demande rejetée.');
  };
  const openFile = async (path) => {
    const { data, error } = await supabase.storage.from('justificatifs').createSignedUrl(path, 60);
    if (error) return showToast(error.message, 'error');
    window.open(data.signedUrl, '_blank');
  };

  const navBtn = (id, Icon, text, extra, activeCls = 'bg-indigo-600 shadow-indigo-600/30') => (
    <button onClick={() => setTab(id)} className={`w-full flex items-center justify-between px-4 py-3 rounded-xl text-sm font-medium transition-all ${tab === id ? `${activeCls} text-white shadow-lg font-semibold` : 'text-slate-400 hover:bg-slate-800 hover:text-white'}`}>
      <div className="flex items-center gap-3"><Icon className="w-5 h-5" />{text}</div>{extra}
    </button>
  );
  const initials = profile.nom.split(' ').map((n) => n[0]).join('').slice(0, 2).toUpperCase();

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
                <div className="text-sm font-medium text-white leading-tight">{profile.nom}</div>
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
            {navBtn('dashboard', BarChart3, 'Tableau de Bord')}
            {navBtn('nouvelle', PlusCircle, 'Nouvelle Demande')}
            {navBtn('demandes', FileText, isAgent ? 'Mes Demandes' : 'Toutes les Demandes',
              <span className="bg-slate-700 text-xs px-2 py-0.5 rounded-full font-mono text-slate-300">{requests.length}</span>)}
            {!isAgent && navBtn('validation', UserCheck, 'Espace Validation',
              toValidate.length > 0 && <span className="bg-amber-500/20 text-amber-300 border border-amber-500/30 text-xs px-2 py-0.5 rounded-full font-bold">{toValidate.length}</span>,
              'bg-purple-600 shadow-purple-600/30')}
            {navBtn('planning', Calendar, 'Planning Absences')}
            <div className="mt-8 p-4 bg-gradient-to-br from-indigo-900/40 to-slate-800 border border-indigo-500/20 rounded-2xl text-xs space-y-2">
              <div className="flex items-center gap-2 text-indigo-400 font-semibold"><Sparkles className="w-4 h-4" />Circuit de validation</div>
              <p className="text-slate-400 leading-relaxed">Agent → Manager N+1 → Direction RH.</p>
            </div>
          </nav>
        </aside>

        <main className="flex-1 min-w-0">
          {tab === 'dashboard' && (
            <div className="space-y-6">
              <div className="bg-gradient-to-r from-slate-800 via-slate-800 to-indigo-950/60 p-6 rounded-2xl border border-slate-700/70">
                <h1 className="text-2xl font-bold text-white mb-1">Bonjour, {profile.nom} 👋</h1>
                <p className="text-slate-400 text-sm">{isAgent ? "Consultez le solde de vos congés et l'état d'avancement de vos demandes." : "Supervisez les demandes d'absences et gérez les validations."}</p>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                {[
                  ['Solde Congés Payés', profile.solde_conges, 'Jours', 'text-white', Calendar, 'bg-indigo-500/10 text-indigo-400'],
                  ['Permissions Restantes', profile.solde_permissions, 'Jours', 'text-white', Clock, 'bg-teal-500/10 text-teal-400'],
                  ['Mes Demandes en Attente', mine.filter((r) => r.statut === 'en_attente').length, '', 'text-amber-400', Clock, 'bg-amber-500/10 text-amber-400'],
                  ['Mes Demandes Validées', mine.filter((r) => r.statut === 'valide').length, '', 'text-emerald-400', CheckCircle2, 'bg-emerald-500/10 text-emerald-400'],
                ].map(([t, v, u, c, Icon, ic]) => (
                  <div key={t} className={`${card} p-5`}>
                    <div className="flex items-center justify-between text-slate-400 mb-3">
                      <span className="text-xs font-semibold uppercase tracking-wider">{t}</span>
                      <div className={`p-2 rounded-xl ${ic}`}><Icon className="w-5 h-5" /></div>
                    </div>
                    <div className={`text-3xl font-bold ${c}`}>{v} <span className="text-sm font-normal text-slate-400">{u}</span></div>
                  </div>
                ))}
              </div>
              <div className={`${card} p-6`}>
                <div className="flex items-center justify-between mb-4">
                  <h3 className="font-semibold text-white text-base">Aperçu Récent des Demandes</h3>
                  <button onClick={() => setTab('demandes')} className="text-xs text-indigo-400 hover:text-indigo-300 font-medium flex items-center gap-1">Voir tout <ArrowRight className="w-3.5 h-3.5" /></button>
                </div>
                <div className="space-y-3">
                  {requests.length === 0 && <p className="text-xs text-slate-400">Aucune demande pour le moment.</p>}
                  {requests.slice(0, 3).map((r) => (
                    <div key={r.id} className="p-3.5 bg-slate-900/60 rounded-xl border border-slate-700/40 flex items-center justify-between gap-4">
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="w-10 h-10 rounded-xl bg-slate-800 flex items-center justify-center text-slate-300 font-semibold text-xs shrink-0">{days(r)}j</div>
                        <div className="min-w-0">
                          <div className="text-sm font-semibold text-white truncate">{r.type?.libelle}</div>
                          <div className="text-xs text-slate-400">Du {fr(r.date_debut)} au {fr(r.date_fin)} • par <span className="text-slate-300">{r.agent?.nom}</span></div>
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
                  <p className="text-xs text-slate-400 mt-1">Votre responsable N+1 sera sollicité en premier.</p>
                </div>
                <form onSubmit={create} className="space-y-5">
                  <div>
                    <label className={label}>Type de congé / absence *</label>
                    <select className={input} value={form.type_id} onChange={(e) => setForm({ ...form, type_id: e.target.value })}>
                      {types.map((t) => <option key={t.id} value={t.id}>{t.libelle}</option>)}
                    </select>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div><label className={label}>Date de début *</label><input type="date" className={input} value={form.startDate} onChange={(e) => setForm({ ...form, startDate: e.target.value })} required /></div>
                    <div><label className={label}>Date de fin (inclus) *</label><input type="date" className={input} value={form.endDate} onChange={(e) => setForm({ ...form, endDate: e.target.value })} required /></div>
                  </div>
                  {form.startDate && form.endDate && (
                    <div className="p-3 bg-indigo-950/40 border border-indigo-500/30 rounded-xl flex items-center justify-between text-xs">
                      <span className="text-slate-300">Durée calculée :</span>
                      <span className="font-bold text-indigo-300 text-sm">{calcDays(form.startDate, form.endDate)} jour(s)</span>
                    </div>
                  )}
                  <div>
                    <label className={label}>Motif / Explication *</label>
                    <textarea rows={3} className={input} value={form.reason} onChange={(e) => setForm({ ...form, reason: e.target.value })} placeholder="Précisez la raison de votre absence..." required />
                  </div>
                  <div>
                    <label className={label}>Justificatif (optionnel)</label>
                    <div className="border-2 border-dashed border-slate-700 hover:border-indigo-500/50 rounded-2xl p-4 text-center bg-slate-900/40">
                      <input type="file" id="file-upload" className="hidden" onChange={(e) => setForm({ ...form, file: e.target.files[0] || null })} />
                      <label htmlFor="file-upload" className="cursor-pointer flex flex-col items-center gap-2">
                        <Upload className="w-6 h-6 text-slate-400" />
                        <span className="text-xs text-slate-300 font-medium">{form.file ? form.file.name : 'Cliquez pour joindre un document (PDF, JPG)'}</span>
                        <span className="text-[10px] text-slate-500">Taille max : 5 Mo</span>
                      </label>
                    </div>
                  </div>
                  <div className="flex items-center justify-between p-3 bg-slate-900 rounded-xl border border-slate-700/50 text-xs">
                    <div className="flex items-center gap-2 text-slate-300"><UserCheck className="w-4 h-4 text-indigo-400" />Manager N+1</div>
                    <ChevronRight className="w-4 h-4 text-slate-600" />
                    <div className="flex items-center gap-2 text-slate-300"><Users className="w-4 h-4 text-purple-400" />Direction RH</div>
                  </div>
                  <div className="flex justify-end gap-3 pt-4 border-t border-slate-700/60">
                    <button type="button" onClick={() => setTab('dashboard')} className="px-5 py-2.5 rounded-xl border border-slate-700 text-xs font-medium text-slate-300 hover:bg-slate-700">Annuler</button>
                    <button disabled={busy} className="px-6 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-medium text-xs shadow-lg shadow-indigo-600/30 flex items-center gap-2 disabled:opacity-60">
                      <PlusCircle className="w-4 h-4" />{busy ? 'Envoi...' : 'Soumettre la Demande'}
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
              {requests.length === 0 && <p className="text-sm text-slate-400">Aucune demande.</p>}
              <div className="space-y-4">
                {requests.map((r) => (
                  <div key={r.id} className={`${card} p-5 space-y-4`}>
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-slate-700/50">
                      <div className="flex flex-wrap items-center gap-3">
                        <span className="font-mono text-xs px-2.5 py-1 bg-slate-900 text-indigo-400 rounded-lg border border-slate-700">REQ-{String(r.id).padStart(4, '0')}</span>
                        <h3 className="font-bold text-white text-base">{r.type?.libelle}</h3>
                        <span className="text-xs text-slate-400">• Par <strong>{r.agent?.nom}</strong></span>
                      </div>
                      <Badge r={r} long />
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs text-slate-300">
                      <div><span className="text-slate-500 block">Période :</span><span className="font-medium text-slate-200">Du {fr(r.date_debut)} au {fr(r.date_fin)} ({days(r)} jour(s))</span></div>
                      <div><span className="text-slate-500 block">Motif :</span><span className="font-medium text-slate-200">{r.motif}</span></div>
                      <div>
                        <span className="text-slate-500 block">Justificatif :</span>
                        {r.justificatif_path
                          ? <button onClick={() => openFile(r.justificatif_path)} className="text-indigo-400 hover:underline flex items-center gap-1 font-medium"><FileText className="w-3.5 h-3.5" />Ouvrir le fichier</button>
                          : <span className="text-slate-500 italic">Aucun fichier</span>}
                      </div>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                      {stepsOf(r).map((s, i) => (
                        <div key={i} className={`p-2.5 rounded-xl border text-xs flex items-center gap-2.5 ${
                          s.status === 'completed' ? 'bg-emerald-950/20 border-emerald-500/30 text-emerald-300'
                          : s.status === 'pending' ? 'bg-amber-950/20 border-amber-500/30 text-amber-300'
                          : s.status === 'rejected' ? 'bg-rose-950/20 border-rose-500/30 text-rose-300'
                          : 'bg-slate-900/40 border-slate-800 text-slate-500'}`}>
                          <div className="shrink-0">
                            {s.status === 'completed' && <CheckCircle2 className="w-4 h-4 text-emerald-400" />}
                            {s.status === 'pending' && <Clock className="w-4 h-4 text-amber-400 animate-pulse" />}
                            {s.status === 'rejected' && <XCircle className="w-4 h-4 text-rose-400" />}
                            {(s.status === 'upcoming' || s.status === 'cancelled') && <div className="w-4 h-4 rounded-full border border-slate-600" />}
                          </div>
                          <div className="min-w-0">
                            <div className="font-semibold truncate">{s.role}</div>
                            <div className="text-[10px] opacity-75">{s.date}</div>
                            {s.note && <div className="text-[10px] text-rose-300 italic mt-0.5">Motif : "{s.note}"</div>}
                          </div>
                        </div>
                      ))}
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
                        <span className="bg-amber-500/10 text-amber-400 border border-amber-500/30 text-xs px-3 py-1 rounded-full font-medium">Avis {stepLabel(r)} requis</span>
                      </div>
                      <div className="bg-slate-900/60 p-4 rounded-xl space-y-2 text-xs">
                        <div className="flex justify-between"><span className="text-slate-400">Type :</span><span className="font-semibold text-white">{r.type?.libelle}</span></div>
                        <div className="flex justify-between"><span className="text-slate-400">Période :</span><span className="font-semibold text-indigo-300">Du {fr(r.date_debut)} au {fr(r.date_fin)} ({days(r)} jours)</span></div>
                        <div className="flex justify-between gap-4"><span className="text-slate-400">Motif :</span><span className="text-slate-200 font-medium text-right">{r.motif}</span></div>
                        {r.justificatif_path && <button onClick={() => openFile(r.justificatif_path)} className="text-indigo-400 hover:underline flex items-center gap-1 font-medium"><FileText className="w-3.5 h-3.5" />Voir le justificatif</button>}
                      </div>
                      <div className="flex justify-end gap-3 pt-2">
                        <button onClick={() => reject(r)} className="px-4 py-2 bg-rose-500/10 hover:bg-rose-500/20 text-rose-300 border border-rose-500/30 rounded-xl text-xs font-semibold flex items-center gap-1.5"><X className="w-4 h-4" />Rejeter la demande</button>
                        <button onClick={() => approve(r)} className="px-5 py-2 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl text-xs font-semibold shadow-lg shadow-emerald-600/30 flex items-center gap-1.5"><Check className="w-4 h-4" />Valider & Approuver</button>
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
              <div className={`${card} p-6 space-y-3 text-xs`}>
                {planning.length === 0 && <p className="text-slate-400">Aucune absence validée à venir.</p>}
                {planning.map((p, i) => (
                  <div key={i} className="p-3 bg-slate-900/60 rounded-xl border border-slate-700/40 flex flex-col sm:flex-row sm:items-center justify-between gap-1">
                    <div className="flex items-center gap-3"><div className="w-2.5 h-2.5 rounded-full bg-emerald-400" /><span className="font-semibold text-white">{p.nom}</span></div>
                    <span className="text-slate-400">{fr(p.date_debut)} → {fr(p.date_fin)} ({p.libelle})</span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </main>
      </div>
    </div>
  );
}

export default function App() {
  const [session, setSession] = useState(undefined);
  useEffect(() => {
    if (!configured) return;
    supabase.auth.getSession().then(({ data }) => setSession(data.session));
    const { data } = supabase.auth.onAuthStateChange((_e, s) => setSession(s));
    return () => data.subscription.unsubscribe();
  }, []);

  if (!configured)
    return <div className="min-h-screen bg-slate-900 text-slate-200 flex items-center justify-center p-6 text-sm text-center">Configuration manquante : renseigne VITE_SUPABASE_URL et VITE_SUPABASE_ANON_KEY (fichier .env, voir README).</div>;
  if (session === undefined) return <div className="min-h-screen bg-slate-900" />;
  return session ? <Main session={session} key={session.user.id} /> : <Login />;
}
