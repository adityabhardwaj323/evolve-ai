import React, { useState, useEffect, useRef } from 'react';
import {
  Brain,
  MessageSquare,
  Sparkles,
  FolderKanban,
  Share2,
  ThumbsUp,
  FlaskConical,
  KeyRound,
  Settings,
  ChevronRight,
  ShieldCheck,
  Zap,
  Layers,
  Send,
  Square,
  Trash2,
  Plus,
  RefreshCw,
  Columns2,
  Activity,
  LogOut,
  AlertCircle,
  ExternalLink,
  ArrowUpRight,
  Eye,
  EyeOff,
  LockKeyhole,
  Paperclip,
  FileText,
  X,
} from 'lucide-react';
import {
  ProviderMetadata,
  ProviderCredentialPublic,
  ModelDescriptor,
  Conversation,
  Message,
  ProviderType,
} from '@evolve-ai/shared-types';
import {
  AuthApi,
  ProvidersApi,
  ConversationsApi,
  ChatApi,
  UsageApi,
  ProjectsApi,
  PreferencesApi,
  MemoryApi,
  FeedbackApi,
  GraphApi,
  HealthApi,
  AdminApi,
} from './services/api';
import { Project } from '@evolve-ai/shared-types';
import { FeedbackRecord, KnowledgeEntity, KnowledgeRelation } from '@evolve-ai/shared-types';

export type ActiveTab =
  | 'dashboard'
  | 'workspace'
  | 'byok'
  | 'compare'
  | 'memory'
  | 'projects'
  | 'graph'
  | 'feedback'
  | 'evolution'
  | 'providers'
  | 'usage'
  | 'settings'
  | 'admin';

type PlatformProvider = { providerType: ProviderType; defaultModel: string };

export default function App() {
  const [activeTab, setActiveTab] = useState<ActiveTab>('dashboard');
  const [currentUser, setCurrentUser] = useState<{ id: string; email: string; name: string } | null>(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [workerOnline, setWorkerOnline] = useState<boolean | null>(null);
  const [isAdmin, setIsAdmin] = useState(false);

  // Authentication State
  const [authMode, setAuthMode] = useState<'login' | 'register'>('login');
  const [authEmail, setAuthEmail] = useState('');
  const [authPassword, setAuthPassword] = useState('');
  const [authName, setAuthName] = useState('');
  const [authError, setAuthError] = useState<string | null>(null);
  const [authSubmitting, setAuthSubmitting] = useState(false);

  // Connected providers state
  const [credentials, setCredentials] = useState<ProviderCredentialPublic[]>([]);
  const [supportedProviders, setSupportedProviders] = useState<ProviderMetadata[]>([]);
  const [platformProviders, setPlatformProviders] = useState<PlatformProvider[]>([]);

  useEffect(() => {
    checkAuth();
    let mounted = true;
    const checkWorker = async () => {
      const online = await HealthApi.isOnline();
      if (mounted) setWorkerOnline(online);
    };
    void checkWorker();
    const timer = window.setInterval(() => void checkWorker(), 30000);
    return () => { mounted = false; window.clearInterval(timer); };
  }, []);

  const checkAuth = async () => {
    setAuthLoading(true);
    const res = await AuthApi.getMe();
    if (res.success && res.data?.user) {
      setCurrentUser(res.data.user);
      setAuthError(null);
      loadGlobalData();
    } else {
      setCurrentUser(null);
      if (res.error?.code === 'NETWORK_ERROR') setAuthError('Cannot reach the EvolveAI API. Check that the Worker is running and try again.');
    }
    setAuthLoading(false);
  };

  const loadGlobalData = async () => {
    const [creds, supported, adminAccess, platform] = await Promise.all([
      ProvidersApi.getCredentials(),
      ProvidersApi.getSupported(),
      AdminApi.getAccess(),
      ProvidersApi.getPlatform(),
    ]);
    setCredentials(creds);
    setSupportedProviders(supported);
    setIsAdmin(adminAccess);
    setPlatformProviders(platform);
  };

  const handleAuthSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    setAuthSubmitting(true);

    try {
      let res;
      if (authMode === 'register') {
        res = await AuthApi.register({ email: authEmail, password: authPassword, name: authName });
      } else {
        res = await AuthApi.login({ email: authEmail, password: authPassword });
      }

      if (res.success && res.data?.user) {
        setCurrentUser(res.data.user);
        await loadGlobalData();
        setActiveTab('workspace');
      } else {
        setAuthError(res.error?.message || 'Authentication failed');
      }
    } catch (err: any) {
      const message = err?.message || '';
      setAuthError(/failed to fetch|networkerror|load failed/i.test(message)
        ? 'Could not reach EvolveAI. Check your connection and try again.'
        : message || 'Authentication error');
    } finally {
      setAuthSubmitting(false);
    }
  };

  const handleLogout = async () => {
    await AuthApi.logout();
    setCurrentUser(null);
    setCredentials([]);
    setIsAdmin(false);
  };

  const navigationItems = [
    { id: 'dashboard', label: 'Overview', icon: Sparkles },
    { id: 'workspace', label: 'AI Workspace', icon: MessageSquare },
    { id: 'byok', label: 'Bring Your Own Key', icon: KeyRound },
    { id: 'compare', label: 'Model Comparison', icon: Columns2 },
    { id: 'usage', label: 'Usage & Costs', icon: Activity },
    { id: 'memory', label: 'Memory Center', icon: Brain },
    { id: 'projects', label: 'Projects', icon: FolderKanban },
    { id: 'graph', label: 'Knowledge Graph', icon: Share2 },
    { id: 'feedback', label: 'Feedback Loop', icon: ThumbsUp },
    { id: 'evolution', label: 'Evolution Lab', icon: FlaskConical },
    { id: 'settings', label: 'Settings', icon: Settings },
    { id: 'admin', label: 'Admin console', icon: ShieldCheck },
  ] as const;

  if (authLoading) {
    return (
      <div className="h-screen w-full bg-slate-950 text-slate-100 flex items-center justify-center font-sans">
        <div className="flex items-center gap-3 text-lavender-400">
          <RefreshCw className="h-6 w-6 animate-spin" />
          <span className="text-sm font-medium">Initializing EvolveAI...</span>
        </div>
      </div>
    );
  }

  // Unauthenticated view
  if (!currentUser) {
    return <LandingPage
      authMode={authMode}
      setAuthMode={(mode) => { setAuthMode(mode); setAuthError(null); }}
      authName={authName}
      setAuthName={setAuthName}
      authEmail={authEmail}
      setAuthEmail={setAuthEmail}
      authPassword={authPassword}
      setAuthPassword={setAuthPassword}
      authError={authError}
      authSubmitting={authSubmitting}
      workerOnline={workerOnline}
      onSubmit={handleAuthSubmit}
    />;
  }

  return (
    <div className="app-shell flex h-screen w-full text-slate-100 overflow-hidden font-sans selection:bg-lavender-500 selection:text-white">
      {/* Sidebar */}
      <aside className="app-sidebar w-64 border-r flex flex-col shrink-0">
        <div className="h-[76px] border-b border-white/[0.07] flex items-center px-5 gap-3">
          <div className="h-10 w-10 rounded-[14px] bg-gradient-to-br from-[#c4b5fd] via-[#8b5cf6] to-[#5b21b6] flex items-center justify-center shadow-lg shadow-violet-950/70 ring-1 ring-white/20">
            <Brain className="h-5 w-5 text-white" />
          </div>
          <div>
            <h1 className="font-bold text-base tracking-tight bg-gradient-to-r from-white via-slate-200 to-lavender-200 bg-clip-text text-transparent">
              EvolveAI
            </h1>
            <p className="text-[10px] text-violet-300/70 font-medium tracking-[0.18em] uppercase mt-0.5">
              Personal intelligence
            </p>
          </div>
        </div>

        {/* Navigation list */}
        <div className="px-5 pt-6 pb-2 text-[10px] font-semibold uppercase tracking-[0.2em] text-slate-600">Workspace</div>
        <nav className="flex-1 px-3 pb-4 space-y-1 overflow-y-auto">
          {navigationItems.filter((item) => item.id !== 'admin' || isAdmin).map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => setActiveTab(item.id)}
                className={`nav-item w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-[13px] font-medium transition-all ${
                  isActive
                    ? 'nav-item-active text-white'
                    : 'text-slate-400 hover:text-slate-100 hover:bg-white/[0.04]'
                }`}
              >
                <Icon className={`h-[17px] w-[17px] ${isActive ? 'text-violet-300' : 'text-slate-500'}`} />
                <span>{item.label}</span>
                {isActive && <ChevronRight className="h-3.5 w-3.5 ml-auto text-violet-300" />}
              </button>
            );
          })}
        </nav>

        {/* User profile & BYOK status */}
        <div className="p-3 border-t border-white/[0.07] space-y-3">
          <div className="p-3 rounded-xl border border-white/[0.07] bg-white/[0.025] flex items-center gap-2.5">
            <div className="h-8 w-8 shrink-0 rounded-full bg-gradient-to-br from-violet-400 to-indigo-600 flex items-center justify-center text-xs font-bold text-white">{currentUser.name.slice(0, 1).toUpperCase()}</div>
            <div className="min-w-0 flex-1"><span className="block text-xs font-medium text-slate-200 truncate">{currentUser.name}</span><span className="block text-[10px] text-slate-500 truncate">Personal workspace</span></div>
            <button
              onClick={handleLogout}
              title="Logout"
              className="text-slate-500 hover:text-rose-400 transition-colors p-1.5 rounded-lg hover:bg-white/[0.05]"
            >
              <LogOut className="h-3.5 w-3.5" />
            </button>
          </div>
          <button onClick={() => setActiveTab('settings')} className="w-full p-2.5 rounded-xl bg-violet-400/[0.07] border border-violet-300/[0.12] flex items-center gap-2.5 text-left hover:bg-violet-400/[0.11] transition-colors">
            <ShieldCheck className="h-4 w-4 text-emerald-400 shrink-0" />
            <div className="text-[11px] leading-tight flex-1"><span className="font-semibold text-slate-200">{credentials.length ? `${credentials.length} personal key${credentials.length === 1 ? '' : 's'}` : platformProviders.length ? `${platformProviders.length} shared provider${platformProviders.length === 1 ? '' : 's'} available` : 'Connect your first model'}</span><p className="text-slate-500 text-[10px] mt-1">Provider access in Settings</p></div>
            <ArrowUpRight className="h-3.5 w-3.5 text-slate-500" />
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <main className="app-main flex-1 flex flex-col min-w-0 overflow-y-auto">
        <header className="app-topbar h-[76px] border-b border-white/[0.06] px-5 md:px-8 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-3 text-sm">
            <div className="h-8 w-8 rounded-lg bg-white/[0.04] border border-white/[0.06] flex items-center justify-center"><Layers className="h-4 w-4 text-violet-300" /></div>
            <div><span className="block text-[10px] uppercase tracking-[0.16em] text-slate-600">EvolveAI / Personal intelligence</span><span className="block text-sm font-medium text-slate-200 mt-0.5">{navigationItems.find((item) => item.id === activeTab)?.label || 'Workspace'}</span></div>
          </div>

          <div className="flex items-center gap-3">
            <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium border ${workerOnline === true ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20' : workerOnline === false ? 'bg-rose-500/10 text-rose-300 border-rose-500/20' : 'bg-slate-800 text-slate-400 border-slate-700'}`}>
              <span className={`h-1.5 w-1.5 rounded-full ${workerOnline === true ? 'bg-emerald-400 animate-pulse' : workerOnline === false ? 'bg-rose-400' : 'bg-slate-500'}`} />
              {workerOnline === true ? 'API Worker Online' : workerOnline === false ? 'API Worker Offline' : 'Checking API…'}
            </span>
          </div>
        </header>

        {/* View Router */}
        <div className="flex-1 p-4 md:p-8">
          {activeTab === 'dashboard' && (
            <DashboardView
              credentials={credentials}
              platformProviders={platformProviders}
              onNavigate={setActiveTab}
            />
          )}
          {activeTab === 'workspace' && (
            <WorkspaceView
              key="platform-chat"
              accessMode="platform"
              credentials={credentials}
              supportedProviders={supportedProviders}
              platformProviders={platformProviders}
              onNavigateToProviders={() => setActiveTab('settings')}
            />
          )}
          {activeTab === 'byok' && (
            <WorkspaceView
              key="byok-chat"
              accessMode="byok"
              credentials={credentials}
              supportedProviders={supportedProviders}
              platformProviders={platformProviders}
              onNavigateToProviders={() => setActiveTab('settings')}
            />
          )}
          {activeTab === 'compare' && (
            <CompareView
              credentials={credentials}
              onNavigateToProviders={() => setActiveTab('settings')}
            />
          )}
          {activeTab === 'usage' && <UsageView />}
          {activeTab === 'memory' && <MemoryCenterView />}
          {activeTab === 'projects' && <ProjectsView />}
          {activeTab === 'settings' && <SettingsView credentials={credentials} supportedProviders={supportedProviders} onRefresh={loadGlobalData} />}
          {activeTab === 'graph' && <KnowledgeGraphView />}
          {activeTab === 'feedback' && <FeedbackView />}
          {activeTab === 'evolution' && <EvolutionView />}
          {activeTab === 'admin' && isAdmin && <AdminView onRefresh={loadGlobalData} />}
          {activeTab !== 'dashboard' &&
            activeTab !== 'workspace' &&
            activeTab !== 'compare' &&
            activeTab !== 'providers' &&
            activeTab !== 'usage' &&
            activeTab !== 'memory' &&
            activeTab !== 'projects' &&
            activeTab !== 'settings' &&
            activeTab !== 'graph' &&
            activeTab !== 'feedback' &&
            activeTab !== 'evolution' &&
            activeTab !== 'admin' ? (
              <div className="max-w-4xl mx-auto py-12 text-center space-y-4">
                <div className="h-12 w-12 rounded-2xl bg-lavender-500/10 border border-lavender-500/20 text-lavender-400 mx-auto flex items-center justify-center">
                  <Layers className="h-6 w-6" />
                </div>
                <h2 className="text-xl font-semibold capitalize text-slate-100">{activeTab} View</h2>
                <p className="text-slate-400 text-sm max-w-md mx-auto">
                  Module framework initialized. Complete Milestone 3 unified BYOK, streaming workspace, and model comparison active.
                </p>
              </div>
            ) : null}
        </div>
      </main>
    </div>
  );
}

function LandingPage({
  authMode,
  setAuthMode,
  authName,
  setAuthName,
  authEmail,
  setAuthEmail,
  authPassword,
  setAuthPassword,
  authError,
  authSubmitting,
  workerOnline,
  onSubmit,
}: {
  authMode: 'login' | 'register';
  setAuthMode: (mode: 'login' | 'register') => void;
  authName: string;
  setAuthName: (value: string) => void;
  authEmail: string;
  setAuthEmail: (value: string) => void;
  authPassword: string;
  setAuthPassword: (value: string) => void;
  authError: string | null;
  authSubmitting: boolean;
  workerOnline: boolean | null;
  onSubmit: (event: React.FormEvent) => void;
}) {
  const scrollToAccess = (mode: 'login' | 'register') => {
    setAuthMode(mode);
    document.getElementById('access')?.scrollIntoView({ behavior: 'smooth', block: 'center' });
  };
  const features = [
    { icon: Layers, title: 'Choose your model', text: 'Work across Gemini, OpenAI, Claude, Grok, Mistral, and OpenRouter from one workspace.' },
    { icon: Brain, title: 'Context that stays yours', text: 'Review and approve useful memories so your context can follow you between models.' },
    { icon: FolderKanban, title: 'Project-aware chats', text: 'Keep conversations, goals, and relevant knowledge organized by project.' },
    { icon: Share2, title: 'Connected knowledge', text: 'Build a personal knowledge graph from the concepts and relationships you save.' },
    { icon: ThumbsUp, title: 'Correct and refine', text: 'Give feedback and suggest corrections; review memory candidates before approval.' },
    { icon: ShieldCheck, title: 'Privacy controls', text: 'Choose whether approved memories enter chat context, and export the memory data you keep.' },
  ];

  return (
    <div className="landing-shell min-h-screen text-slate-100 selection:bg-violet-500 selection:text-white">
      <header className="landing-header sticky top-0 z-30 border-b border-white/[0.06]">
        <div className="max-w-7xl mx-auto h-[72px] px-5 md:px-8 flex items-center justify-between">
          <a href="#top" className="flex items-center gap-3"><span className="landing-logo"><Brain className="h-5 w-5" /></span><span><span className="block text-sm font-semibold text-white">EvolveAI</span><span className="block text-[9px] tracking-[0.18em] uppercase text-slate-500 mt-0.5">Personal intelligence</span></span></a>
          <nav className="hidden md:flex items-center gap-7 text-xs text-slate-400"><a className="hover:text-white transition" href="#features">Features</a><a className="hover:text-white transition" href="#how-it-works">How it works</a><a className="hover:text-white transition" href="#keys">Model access</a></nav>
          <div className="flex items-center gap-2"><button onClick={() => scrollToAccess('login')} className="px-3.5 py-2 text-xs font-medium text-slate-300 hover:text-white">Sign in</button></div>
        </div>
      </header>

      <main id="top">
        <section className="landing-hero relative overflow-hidden">
          <div className="landing-glow landing-glow-one" /><div className="landing-glow landing-glow-two" />
          <div className="relative max-w-7xl mx-auto px-5 md:px-8 pt-14 md:pt-20 pb-16 md:pb-24 grid lg:grid-cols-[1.1fr_.9fr] gap-12 lg:gap-16 items-center">
            <div className="relative z-10 max-w-2xl">
              <div className="landing-eyebrow"><span className="h-1.5 w-1.5 rounded-full bg-emerald-300" /> YOUR AI, WITH CONTEXT THAT TRAVELS</div>
              <h1 className="mt-6 text-[2.8rem] sm:text-6xl xl:text-7xl leading-[.99] tracking-[-.055em] font-semibold text-white">One workspace.<br/><span className="hero-gradient-text">Your intelligence.</span></h1>
              <p className="mt-6 max-w-xl text-sm md:text-base leading-7 text-slate-400">Bring the models you trust. Keep your projects, memories, and decisions in a private layer you control.</p>
              <div className="mt-8 flex flex-wrap gap-3"><button onClick={() => scrollToAccess('register')} className="primary-action !px-5 !py-3">Use the chatbot <MessageSquare className="h-4 w-4" /></button><a href="#features" className="secondary-action !px-5 !py-3">Explore the features <ChevronRight className="h-4 w-4" /></a></div>
              <div className="mt-8 flex flex-wrap items-center gap-x-5 gap-y-2 text-[10px] text-slate-500"><span className="flex items-center gap-1.5"><ShieldCheck className="h-3.5 w-3.5 text-emerald-400"/>Private by design</span><span className="flex items-center gap-1.5"><KeyRound className="h-3.5 w-3.5 text-violet-300"/>Bring your own key</span><span className="flex items-center gap-1.5"><Layers className="h-3.5 w-3.5 text-sky-300"/>Model independent</span></div>
            </div>

            <div className="relative z-10" id="access">
              <div className="landing-auth-card rounded-[26px] p-6 md:p-7">
                <div className="flex items-start justify-between gap-3"><div><div className="text-[10px] font-semibold tracking-[.18em] uppercase text-violet-200">Get started</div><h2 className="mt-2 text-xl font-semibold text-white">{authMode === 'login' ? 'Welcome back' : 'Create your workspace'}</h2><p className="mt-1 text-xs text-slate-500">Your account keeps your projects and memories private.</p></div><span className={`service-indicator ${workerOnline === true ? 'service-up' : workerOnline === false ? 'service-down' : ''}`}><span className="h-1.5 w-1.5 rounded-full bg-current"/>{workerOnline === true ? 'Ready' : workerOnline === false ? 'Offline' : 'Checking'}</span></div>
                {authMode === 'register' && <div className="mt-5 flex items-center gap-2 rounded-xl border border-violet-300/10 bg-violet-300/[0.04] p-1"><button onClick={() => setAuthMode('login')} className="rounded-lg px-3 py-2 text-xs font-medium text-slate-400 hover:text-white">Back to sign in</button><span className="text-xs text-violet-200">Create an account to use the chatbot</span></div>}
                {authError && <div className="mt-4 p-3 rounded-xl bg-rose-500/[0.07] border border-rose-500/20 text-rose-200 text-xs flex items-center gap-2"><AlertCircle className="h-4 w-4 shrink-0"/><span>{authError}</span></div>}
                <form onSubmit={onSubmit} className="mt-5 space-y-3.5">
                  {authMode === 'register' && <div><label className="landing-label">Name</label><input type="text" required value={authName} onChange={(event) => setAuthName(event.target.value)} placeholder="Your name" className="landing-input"/></div>}
                  <div><label className="landing-label">Email address</label><input type="email" required value={authEmail} onChange={(event) => setAuthEmail(event.target.value)} placeholder="you@example.com" className="landing-input"/></div>
                  <div><label className="landing-label">Password <span className="text-slate-600">· at least 12 characters</span></label><input type="password" required minLength={12} value={authPassword} onChange={(event) => setAuthPassword(event.target.value)} placeholder="Create a secure password" className="landing-input"/></div>
                  <button type="submit" disabled={authSubmitting} className="primary-action w-full !py-3 disabled:opacity-50">{authSubmitting ? <><RefreshCw className="h-4 w-4 animate-spin"/>Please wait…</> : authMode === 'login' ? 'Sign in to EvolveAI' : 'Create your account'} <ArrowUpRight className="h-4 w-4"/></button>
                </form>
                <p className="mt-4 text-center text-[10px] leading-5 text-slate-500">You control your provider keys. Provider usage may incur charges on your account.</p>
              </div>
              <div className="absolute -z-10 -inset-4 rounded-[34px] border border-violet-300/[0.07]" />
            </div>
          </div>
        </section>

        <section className="provider-ribbon border-y border-white/[0.055]"><div className="max-w-7xl mx-auto px-5 md:px-8 py-5 flex flex-wrap items-center justify-center md:justify-between gap-x-8 gap-y-3"><span className="text-[9px] tracking-[.2em] uppercase text-slate-600">One place for your models</span>{['Gemini','OpenAI','Claude','Grok','Mistral','OpenRouter'].map((name) => <span key={name} className="text-xs font-medium text-slate-400">{name}</span>)}</div></section>

        <section id="features" className="max-w-7xl mx-auto px-5 md:px-8 py-20 md:py-28">
          <div className="max-w-2xl"><div className="eyebrow"><Sparkles className="h-3.5 w-3.5"/> BUILT AROUND YOUR WORK</div><h2 className="mt-3 text-3xl md:text-4xl tracking-[-.04em] font-semibold text-white">More than a chat window.</h2><p className="mt-4 text-sm leading-6 text-slate-400">EvolveAI connects conversations to the projects and knowledge you choose to keep.</p></div>
          <div className="mt-10 grid sm:grid-cols-2 xl:grid-cols-3 gap-3">{features.map(({ icon: Icon, title, text }, index) => <article key={title} className="landing-feature-card"><div className="flex items-start justify-between"><span className="feature-icon"><Icon className="h-[18px] w-[18px]"/></span><span className="text-[10px] tracking-[.16em] text-slate-700">0{index + 1}</span></div><h3 className="mt-5 text-sm font-semibold text-slate-100">{title}</h3><p className="mt-2 text-xs leading-5 text-slate-500">{text}</p></article>)}</div>
        </section>

        <section id="how-it-works" className="landing-process border-y border-white/[0.055]"><div className="max-w-7xl mx-auto px-5 md:px-8 py-16 md:py-20"><div className="eyebrow"><Zap className="h-3.5 w-3.5"/> A SIMPLE START</div><div className="mt-7 grid md:grid-cols-3 gap-7">{[{n:'01',t:'Connect a model',d:'Use a key you own. EvolveAI encrypts it and keeps it on the server.'},{n:'02',t:'Bring your work together',d:'Create projects and keep related conversations and goals organized.'},{n:'03',t:'Build context with control',d:'Review memory candidates, choose what to keep, and control when memories are used.'}].map((item) => <div key={item.n} className="flex gap-4"><span className="process-number">{item.n}</span><div><h3 className="text-sm font-medium text-white">{item.t}</h3><p className="mt-2 text-xs leading-5 text-slate-500">{item.d}</p></div></div>)}</div></div></section>

        <section id="keys" className="max-w-7xl mx-auto px-5 md:px-8 py-20 md:py-24">
          <div className="grid lg:grid-cols-2 gap-5">
            <article className="access-card access-card-byo rounded-2xl p-6 md:p-8">
              <div className="feature-icon"><KeyRound className="h-[18px] w-[18px]" /></div>
              <p className="mt-5 text-[10px] tracking-[.18em] uppercase text-violet-200">Your provider account</p>
              <h2 className="mt-2 text-xl font-semibold text-white">Bring your own key</h2>
              <p className="mt-3 text-sm leading-6 text-slate-400">Connect a supported provider key in Settings, then choose your models in the separate BYOK chat. Your provider may charge your account directly.</p>
            </article>
            <article className="access-card access-card-platform rounded-2xl p-6 md:p-8">
              <div className="feature-icon"><Sparkles className="h-[18px] w-[18px]" /></div>
              <p className="mt-5 text-[10px] tracking-[.18em] uppercase text-sky-200">Admin-enabled models</p>
              <h2 className="mt-2 text-xl font-semibold text-white">Use platform access</h2>
              <p className="mt-3 text-sm leading-6 text-slate-400">Choose a model enabled by your administrator in the shared chat. Requests use the platform provider account and are billed according to that provider’s pricing and limits. Platform and BYOK chats keep separate histories.</p>
            </article>
          </div>
          <div className="mt-8 text-center"><button onClick={() => scrollToAccess('register')} className="primary-action !px-5 !py-3">Use the chatbot <ArrowUpRight className="h-4 w-4" /></button></div>
        </section>
      </main>

      <footer className="border-t border-white/[0.06]"><div className="max-w-7xl mx-auto px-5 md:px-8 py-6 flex flex-col sm:flex-row items-center justify-between gap-3 text-[10px] text-slate-600"><span>© {new Date().getFullYear()} EvolveAI · Your models. Your context.</span><span className="flex items-center gap-1.5"><LockKeyhole className="h-3 w-3 text-emerald-400"/>Your memories stay under your control.</span></div></footer>
    </div>
  );
}

function ProjectsView() {
  const [projects, setProjects] = useState<Project[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState({ name: '', description: '', goals: '', techStack: '' });

  const loadProjects = async () => {
    setLoading(true);
    setError('');
    try {
      setProjects(await ProjectsApi.list());
    } catch (err: any) {
      setError(err.message || 'Could not load projects.');
    }
    setLoading(false);
  };

  useEffect(() => { void loadProjects(); }, []);

  const resetForm = () => {
    setEditingId(null);
    setForm({ name: '', description: '', goals: '', techStack: '' });
  };

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!form.name.trim() || saving) return;
    setSaving(true);
    setError('');
    const result = editingId
      ? await ProjectsApi.update(editingId, form)
      : await ProjectsApi.create(form);
    setSaving(false);
    if (!result.success) {
      setError(result.error?.message || 'Could not save this project.');
      return;
    }
    resetForm();
    await loadProjects();
  };

  const handleDelete = async (project: Project) => {
    if (!window.confirm(`Delete “${project.name}”? Its project association will be removed from conversations and memories.`)) return;
    const result = await ProjectsApi.delete(project.id);
    if (!result.success) {
      setError(result.error?.message || 'Could not delete this project.');
      return;
    }
    if (editingId === project.id) resetForm();
    await loadProjects();
  };

  const beginEdit = (project: Project) => {
    setEditingId(project.id);
    setForm({ name: project.name, description: project.description || '', goals: project.goals || '', techStack: project.techStack || '' });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const inputClass = 'w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-sm text-slate-100 placeholder-slate-600 focus:outline-none focus:border-lavender-500';
  return (
    <div className="max-w-5xl mx-auto space-y-6">
      <div>
        <h2 className="text-xl font-bold text-slate-100">Project workspaces</h2>
        <p className="mt-1 text-sm text-slate-400">Keep goals and technical context together. Project details can inform conversations started in that project.</p>
      </div>
      <form onSubmit={handleSubmit} className="p-5 rounded-2xl border border-slate-800 bg-slate-900/60 space-y-3">
        <h3 className="font-semibold text-slate-200">{editingId ? 'Edit project' : 'Create a project'}</h3>
        <input className={inputClass} required maxLength={100} placeholder="Project name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
        <textarea className={inputClass} rows={2} maxLength={2000} placeholder="Description" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          <textarea className={inputClass} rows={2} maxLength={2000} placeholder="Goals" value={form.goals} onChange={(e) => setForm({ ...form, goals: e.target.value })} />
          <textarea className={inputClass} rows={2} maxLength={1000} placeholder="Technologies or tools" value={form.techStack} onChange={(e) => setForm({ ...form, techStack: e.target.value })} />
        </div>
        {error && <p role="alert" className="text-sm text-rose-300">{error}</p>}
        <div className="flex gap-2">
          <button disabled={saving} className="px-4 py-2 rounded-lg bg-lavender-600 hover:bg-lavender-500 text-sm font-semibold disabled:opacity-50">{saving ? 'Saving…' : editingId ? 'Save changes' : 'Create project'}</button>
          {editingId && <button type="button" onClick={resetForm} className="px-4 py-2 rounded-lg bg-slate-800 text-sm text-slate-200">Cancel</button>}
        </div>
      </form>
      {loading ? <p className="text-sm text-slate-400">Loading projects…</p> : projects.length === 0 ? (
        <div className="p-8 rounded-2xl border border-dashed border-slate-700 text-center text-sm text-slate-400">No projects yet. Create one to organize goals and context.</div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {projects.map((project) => <article key={project.id} className="p-5 rounded-xl border border-slate-800 bg-slate-900/50 space-y-3">
            <div><h3 className="font-semibold text-slate-100">{project.name}</h3><p className="mt-1 text-sm text-slate-400 whitespace-pre-wrap">{project.description || 'No description yet.'}</p></div>
            {project.goals && <p className="text-sm text-slate-300"><span className="text-slate-500">Goals: </span>{project.goals}</p>}
            {project.techStack && <p className="text-sm text-slate-300"><span className="text-slate-500">Tools: </span>{project.techStack}</p>}
            <div className="flex gap-2 pt-1">
              <button onClick={() => beginEdit(project)} className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs text-slate-200">Edit</button>
              <button onClick={() => void handleDelete(project)} className="px-3 py-1.5 rounded-lg bg-rose-950/50 hover:bg-rose-900/50 text-xs text-rose-300">Delete</button>
            </div>
          </article>)}
        </div>
      )}
    </div>
  );
}

function SettingsView({
  credentials,
  supportedProviders,
  onRefresh,
}: {
  credentials: ProviderCredentialPublic[];
  supportedProviders: ProviderMetadata[];
  onRefresh: () => Promise<void>;
}) {
  const [settings, setSettings] = useState({ autoMemoryExtract: true, memoryInjectionEnabled: true });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  useEffect(() => {
    PreferencesApi.get().then(setSettings).catch((err: Error) => setError(err.message)).finally(() => setLoading(false));
  }, []);

  const savePreferences = async () => {
    setSaving(true);
    setError('');
    setNotice('');
    const res = await PreferencesApi.update(settings);
    setSaving(false);
    if (!res.success) {
      setError(res.error?.message || 'Could not save privacy settings.');
      return;
    }
    setNotice('Privacy settings saved.');
  };

  const downloadExport = async () => {
    setExporting(true);
    setError('');
    setNotice('');
    try {
      const data = await MemoryApi.export();
      if (!data) throw new Error('Could not create your memory export.');
      const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement('a');
      anchor.href = url;
      anchor.download = `evolveai-memory-export-${new Date().toISOString().slice(0, 10)}.json`;
      anchor.click();
      URL.revokeObjectURL(url);
      setNotice('Memory export downloaded. It includes memories and retrieval logs, not conversation transcripts.');
    } catch (err: any) {
      setError(err.message || 'Could not download your memory export.');
    } finally {
      setExporting(false);
    }
  };

  const toggleClass = 'h-4 w-4 accent-lavender-500';
  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <section className="p-5 rounded-2xl border border-slate-800 bg-slate-900/60">
        <ProvidersView credentials={credentials} supportedProviders={supportedProviders} onRefresh={onRefresh} />
      </section>
      <div>
        <h2 className="text-xl font-bold text-slate-100">Privacy and data</h2>
        <p className="mt-1 text-sm text-slate-400">Control how your saved memories are used and export the memory data EvolveAI holds.</p>
      </div>
      <section className="p-5 rounded-2xl border border-slate-800 bg-slate-900/60 space-y-5">
        <h3 className="font-semibold text-slate-200">Memory controls</h3>
        {loading ? <p className="text-sm text-slate-400">Loading preferences…</p> : <>
          <label className="flex items-start gap-3 cursor-pointer">
            <input className={toggleClass} type="checkbox" checked={settings.memoryInjectionEnabled} onChange={(e) => setSettings({ ...settings, memoryInjectionEnabled: e.target.checked })} />
            <span><span className="block text-sm font-medium text-slate-200">Use approved memories in chat context</span><span className="block mt-1 text-xs text-slate-400">When enabled, relevant approved memories may be sent to the provider you choose for a chat request.</span></span>
          </label>
          <label className="flex items-start gap-3 cursor-pointer">
            <input className={toggleClass} type="checkbox" checked={settings.autoMemoryExtract} onChange={(e) => setSettings({ ...settings, autoMemoryExtract: e.target.checked })} />
            <span><span className="block text-sm font-medium text-slate-200">Allow memory extraction</span><span className="block mt-1 text-xs text-slate-400">Extraction is user-triggered. When enabled, you can ask EvolveAI to create memory candidates from a conversation; a provider call may use your connected key.</span></span>
          </label>
          <button onClick={() => void savePreferences()} disabled={saving} className="px-4 py-2 rounded-lg bg-lavender-600 hover:bg-lavender-500 text-sm font-semibold disabled:opacity-50">{saving ? 'Saving…' : 'Save preferences'}</button>
        </>}
      </section>
      <section className="p-5 rounded-2xl border border-slate-800 bg-slate-900/60 space-y-3">
        <h3 className="font-semibold text-slate-200">Export your memory data</h3>
        <p className="text-sm text-slate-400">Downloads a JSON file with your memories, memory retrieval logs, and memory graph entries. This does not export conversations or provider credentials.</p>
        <button onClick={() => void downloadExport()} disabled={exporting} className="px-4 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-sm font-semibold text-slate-200 disabled:opacity-50">{exporting ? 'Preparing export…' : 'Download memory export'}</button>
      </section>
      {error && <p role="alert" className="text-sm text-rose-300">{error}</p>}
      {notice && <p role="status" className="text-sm text-emerald-300">{notice}</p>}
    </div>
  );
}

function KnowledgeGraphView() {
  const [projects, setProjects] = useState<Project[]>([]);
  const [projectId, setProjectId] = useState('');
  const [entities, setEntities] = useState<KnowledgeEntity[]>([]);
  const [relations, setRelations] = useState<KnowledgeRelation[]>([]);
  const [name, setName] = useState('');
  const [entityType, setEntityType] = useState('concept');
  const [description, setDescription] = useState('');
  const [sourceId, setSourceId] = useState('');
  const [targetId, setTargetId] = useState('');
  const [relationType, setRelationType] = useState('RELATESTO');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadGraph = async () => {
    setLoading(true);
    setError('');
    try {
      const graph = await GraphApi.getGraph(projectId || undefined);
      setEntities(graph.entities);
      setRelations(graph.relations);
    } catch (err: any) {
      setError(err.message || 'Could not load the knowledge graph.');
    }
    setLoading(false);
  };

  useEffect(() => { ProjectsApi.list().then(setProjects).catch(() => setProjects([])); }, []);
  useEffect(() => { void loadGraph(); }, [projectId]);

  const addEntity = async (event: React.FormEvent) => {
    event.preventDefault();
    const result = await GraphApi.createEntity({ name, entityType, description: description || undefined, projectId: projectId || undefined });
    if (!result.success) { setError(result.error?.message || 'Could not add this graph item.'); return; }
    setName(''); setDescription(''); await loadGraph();
  };

  const addRelation = async (event: React.FormEvent) => {
    event.preventDefault();
    const result = await GraphApi.createRelation({ sourceEntityId: sourceId, targetEntityId: targetId, relationType });
    if (!result.success) { setError(result.error?.message || 'Could not add this relationship.'); return; }
    await loadGraph();
  };

  const deleteEntity = async (entity: KnowledgeEntity) => {
    if (!window.confirm(`Remove “${entity.name}” and its relationships from your graph?`)) return;
    const result = await GraphApi.deleteEntity(entity.id);
    if (!result.success) { setError(result.error?.message || 'Could not remove this graph item.'); return; }
    await loadGraph();
  };

  const field = 'w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-sm text-slate-200';
  return (
    <div className="max-w-6xl mx-auto space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div><h2 className="text-xl font-bold text-slate-100">Knowledge graph</h2><p className="mt-1 text-sm text-slate-400">Create and connect concepts, skills, goals, projects, and decisions you want to organize.</p></div>
        <label className="text-xs text-slate-400">Project scope<select value={projectId} onChange={(e) => setProjectId(e.target.value)} className={`${field} mt-1`}><option value="">All your knowledge</option>{projects.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}</select></label>
      </div>
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <form onSubmit={addEntity} className="p-5 rounded-xl border border-slate-800 bg-slate-900/60 space-y-3">
          <h3 className="font-semibold text-slate-200">Add a knowledge item</h3>
          <input required maxLength={100} value={name} onChange={(e) => setName(e.target.value)} className={field} placeholder="Name" />
          <div className="grid grid-cols-2 gap-2"><select value={entityType} onChange={(e) => setEntityType(e.target.value)} className={field}>{['concept', 'technology', 'skill', 'goal', 'decision', 'project'].map((t) => <option key={t} value={t}>{t}</option>)}</select><input maxLength={500} value={description} onChange={(e) => setDescription(e.target.value)} className={field} placeholder="Short description" /></div>
          <button className="px-3 py-2 rounded-lg bg-lavender-600 text-sm font-semibold">Add item</button>
        </form>
        <form onSubmit={addRelation} className="p-5 rounded-xl border border-slate-800 bg-slate-900/60 space-y-3">
          <h3 className="font-semibold text-slate-200">Connect two items</h3>
          <select required value={sourceId} onChange={(e) => setSourceId(e.target.value)} className={field}><option value="">From…</option>{entities.map((e) => <option key={e.id} value={e.id}>{e.name}</option>)}</select>
          <div className="grid grid-cols-2 gap-2"><select required value={relationType} onChange={(e) => setRelationType(e.target.value)} className={field}>{['RELATESTO', 'USER_WORKS_ON_PROJECT', 'PROJECT_USES_TECHNOLOGY', 'USER_HAS_SKILL', 'USER_HAS_GOAL', 'DECISION_AFFECTS_PROJECT'].map((t) => <option key={t} value={t}>{t.replace(/_/g, ' ').toLowerCase()}</option>)}</select><select required value={targetId} onChange={(e) => setTargetId(e.target.value)} className={field}><option value="">To…</option>{entities.map((e) => <option key={e.id} value={e.id}>{e.name}</option>)}</select></div>
          <button disabled={entities.length < 2} className="px-3 py-2 rounded-lg bg-slate-800 text-sm font-semibold disabled:opacity-50">Connect items</button>
        </form>
      </div>
      {error && <p role="alert" className="text-sm text-rose-300">{error}</p>}
      {loading ? <p className="text-sm text-slate-400">Loading graph…</p> : <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <section className="p-5 rounded-xl border border-slate-800 bg-slate-900/40"><h3 className="mb-3 font-semibold text-slate-200">Items ({entities.length})</h3>{entities.length ? <ul className="space-y-2">{entities.map((e) => <li key={e.id} className="flex items-start justify-between gap-3 border-b border-slate-800 pb-2"><span><b className="text-sm text-slate-200">{e.name}</b><span className="ml-2 text-[10px] uppercase text-lavender-300">{e.entityType}</span>{e.description && <span className="block text-xs text-slate-400">{e.description}</span>}</span><button onClick={() => void deleteEntity(e)} className="text-xs text-rose-300">Remove</button></li>)}</ul> : <p className="text-sm text-slate-500">No knowledge items in this scope yet.</p>}</section>
        <section className="p-5 rounded-xl border border-slate-800 bg-slate-900/40"><h3 className="mb-3 font-semibold text-slate-200">Relationships ({relations.length})</h3>{relations.length ? <ul className="space-y-2">{relations.map((r) => <li key={r.id} className="text-sm text-slate-300">{entities.find((e) => e.id === r.sourceEntityId)?.name || 'Item'} <span className="text-lavender-300">{r.relationType.toLowerCase().replace(/_/g, ' ')}</span> {entities.find((e) => e.id === r.targetEntityId)?.name || 'Item'}</li>)}</ul> : <p className="text-sm text-slate-500">No relationships in this scope yet.</p>}</section>
      </div>}
    </div>
  );
}

function FeedbackView() {
  const [items, setItems] = useState<FeedbackRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  useEffect(() => {
    FeedbackApi.list().then(setItems).catch((err: Error) => setError(err.message)).finally(() => setLoading(false));
  }, []);
  return <div className="max-w-5xl mx-auto space-y-5"><div><h2 className="text-xl font-bold text-slate-100">Feedback history</h2><p className="mt-1 text-sm text-slate-400">Your response ratings and corrections are stored with the related conversation. Corrections create reviewable memory candidates.</p></div>
    {error && <p role="alert" className="text-sm text-rose-300">{error}</p>}
    {loading ? <p className="text-sm text-slate-400">Loading feedback…</p> : items.length === 0 ? <p className="rounded-xl border border-dashed border-slate-700 p-8 text-center text-sm text-slate-400">No feedback yet. Rate an assistant response in the AI Workspace to start a record.</p> : <div className="space-y-3">{items.map((item) => <article key={item.id} className="p-4 rounded-xl border border-slate-800 bg-slate-900/50"><div className="flex justify-between gap-3"><div className="text-sm font-medium text-slate-200">{item.feedbackType.replace(/_/g, ' ')} · rating {item.rating}/5</div><time className="text-xs text-slate-500">{new Date(item.createdAt).toLocaleString()}</time></div>{item.correctionText && <p className="mt-2 text-sm text-slate-300">Correction: {item.correctionText}</p>}<p className="mt-2 text-xs text-slate-500">Status: {item.status.replace(/_/g, ' ')}{item.model ? ` · ${item.model}` : ''}</p></article>)}</div>}
  </div>;
}

function EvolutionView() {
  const [stats, setStats] = useState<any>(null);
  const [feedback, setFeedback] = useState<FeedbackRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  useEffect(() => {
    Promise.all([MemoryApi.getStats(), FeedbackApi.list()]).then(([memoryStats, records]) => {
      setStats(memoryStats); setFeedback(records);
    }).catch((err: Error) => setError(err.message)).finally(() => setLoading(false));
  }, []);
  const positive = feedback.filter((item) => item.feedbackType === 'useful').length;
  const negative = feedback.filter((item) => item.feedbackType !== 'useful').length;
  return <div className="max-w-5xl mx-auto space-y-6"><div><h2 className="text-xl font-bold text-slate-100">Personalization activity</h2><p className="mt-1 text-sm text-slate-400">These counts come from your saved records. EvolveAI adapts retrieved context; it does not fine-tune the underlying models.</p></div>
    {error && <p role="alert" className="text-sm text-rose-300">{error}</p>}
    {loading ? <p className="text-sm text-slate-400">Loading activity…</p> : <>
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">{[['Saved memories', stats?.total ?? 0], ['Approved or active', stats?.active ?? 0], ['Needs review', stats?.candidates ?? 0], ['Memory retrievals', stats?.totalRetrievals ?? 0], ['Corrections', stats?.totalCorrections ?? 0], ['Useful ratings', positive], ['Other ratings', negative]].map(([label, value]) => <div key={label} className="p-4 rounded-xl border border-slate-800 bg-slate-900/50"><p className="text-xs text-slate-400">{label}</p><p className="mt-1 text-2xl font-bold text-slate-100">{value}</p></div>)}</div>
      <p className="text-xs text-slate-500">Ratings are recorded for review. They do not automatically modify or approve memories. You can manage candidates in Memory Center.</p>
    </>}
  </div>;
}

// -------------------------------------------------------------
// 1. DASHBOARD VIEW
// -------------------------------------------------------------
function DashboardView({
  credentials,
  platformProviders,
  onNavigate,
}: {
  credentials: ProviderCredentialPublic[];
  platformProviders: PlatformProvider[];
  onNavigate: (tab: ActiveTab) => void;
}) {
  const [memoryStats, setMemoryStats] = useState<any>(null);
  const [projectCount, setProjectCount] = useState<number | null>(null);
  const availableProviderCount = new Set([...credentials.map((credential) => credential.providerType), ...platformProviders.map((provider) => provider.providerType)]).size;
  const hasPersonalAccess = credentials.length > 0;
  const hasPlatformAccess = platformProviders.length > 0;
  const hasAnyAccess = hasPersonalAccess || hasPlatformAccess;
  useEffect(() => {
    MemoryApi.getStats().then(setMemoryStats).catch(() => setMemoryStats(null));
    ProjectsApi.list().then((projects) => setProjectCount(projects.length)).catch(() => setProjectCount(null));
  }, []);
  return (
    <div className="max-w-7xl mx-auto space-y-7">
      <div className="welcome-hero relative overflow-hidden rounded-[28px] border border-white/[0.09] p-7 md:p-10 lg:p-12">
        <div className="hero-orb hero-orb-one" /><div className="hero-orb hero-orb-two" />
        <div className="relative z-10 grid lg:grid-cols-[1fr_310px] gap-10 items-center">
          <div className="space-y-5 max-w-2xl">
            <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full text-[11px] font-medium bg-violet-300/[0.09] text-violet-200 border border-violet-200/[0.15]">
              <Sparkles className="h-3.5 w-3.5" /> A calmer home for your AI work
            </div>
            <h2 className="text-[2.2rem] md:text-5xl font-semibold tracking-[-0.045em] leading-[1.06] text-white">
              Your ideas, context, <span className="hero-gradient-text">and AI.</span>
            </h2>
            <p className="text-slate-400 text-sm md:text-base leading-7 max-w-xl">
              Keep projects and useful context together while choosing the model that fits the work.
            </p>
            <div className="pt-1 flex flex-wrap items-center gap-3">
              {hasPlatformAccess && <button onClick={() => onNavigate('workspace')} className="primary-action"><MessageSquare className="h-4 w-4" /> Use shared models <ArrowUpRight className="h-4 w-4" /></button>}
              {hasPersonalAccess && <button onClick={() => onNavigate('byok')} className={hasPlatformAccess ? 'secondary-action' : 'primary-action'}><KeyRound className="h-4 w-4" /> Chat with your key <ArrowUpRight className="h-4 w-4" /></button>}
              {!hasAnyAccess && <button onClick={() => onNavigate('settings')} className="primary-action"><KeyRound className="h-4 w-4" /> Add your API key <ArrowUpRight className="h-4 w-4" /></button>}
              <button onClick={() => onNavigate('projects')} className="secondary-action"><FolderKanban className="h-4 w-4" /> Explore projects</button>
            </div>
            <p className="text-[11px] text-slate-500 flex items-center gap-1.5 pt-1"><LockKeyhole className="h-3.5 w-3.5 text-emerald-400" /> {hasPersonalAccess ? 'Your provider key is encrypted before storage. Usage may be billed by your provider.' : hasPlatformAccess ? 'Shared chat uses models enabled by your platform administrator.' : 'Connect your provider key or use platform models when available.'}</p>
          </div>
          <div className="setup-card hidden lg:block">
            <div className="flex items-center justify-between mb-5"><span className="text-xs font-medium text-slate-300">Choose a chat</span><span className="text-[10px] text-slate-500">{hasAnyAccess ? 'READY' : 'GET STARTED'}</span></div>
            <div className="space-y-4">
              <div className="setup-step"><span className={`step-dot ${hasPlatformAccess ? 'step-done' : ''}`}>{hasPlatformAccess ? '✓' : '1'}</span><div><span className="block text-xs text-slate-200">Admin-provided models</span><span className="block mt-1 text-[10px] text-slate-500">{hasPlatformAccess ? `${platformProviders.length} provider${platformProviders.length === 1 ? '' : 's'} available` : 'No shared models enabled'}</span></div></div>
              <div className="setup-line" />
              <div className="setup-step"><span className={`step-dot ${hasPersonalAccess ? 'step-done' : ''}`}>{hasPersonalAccess ? '✓' : '2'}</span><div><span className="block text-xs text-slate-200">Bring your own key</span><span className="block mt-1 text-[10px] text-slate-500">{hasPersonalAccess ? `${credentials.length} personal key${credentials.length === 1 ? '' : 's'} connected` : 'Connect a key in Settings'}</span></div></div>
            </div>
            <button onClick={() => onNavigate(hasPlatformAccess ? 'workspace' : hasPersonalAccess ? 'byok' : 'settings')} className="w-full mt-6 pt-3 border-t border-white/[0.08] flex items-center justify-between text-[11px] text-violet-200 hover:text-white transition-colors"><span>{hasPlatformAccess ? 'Open shared chat' : hasPersonalAccess ? 'Open BYOK chat' : 'Connect your first key'}</span><ArrowUpRight className="h-3.5 w-3.5" /></button>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <div className="metric-card space-y-3">
          <div className="flex items-center justify-between text-slate-400">
            <span className="text-[10px] font-semibold uppercase tracking-[0.16em]">Model connections</span>
            <Zap className="h-4 w-4 text-violet-300" />
          </div>
          <div className="text-2xl font-semibold tracking-tight text-white">{availableProviderCount}<span className="text-sm font-normal text-slate-400 ml-2">available</span></div>
          {platformProviders.length > 0 && <p className="text-[10px] text-slate-500">Includes owner-funded provider access.</p>}
          <button onClick={() => onNavigate('settings')} className="metric-link">Manage keys <ArrowUpRight className="h-3 w-3" /></button>
        </div>

        <div className="metric-card space-y-3">
          <div className="flex items-center justify-between text-slate-400">
            <span className="text-[10px] font-semibold uppercase tracking-[0.16em]">Saved memories</span>
            <Brain className="h-4 w-4 text-emerald-400" />
          </div>
          <div className="text-2xl font-semibold tracking-tight text-white">{memoryStats ? memoryStats.active : '—'}<span className="text-sm font-normal text-slate-400 ml-2">active</span></div>
          <button onClick={() => onNavigate('memory')} className="metric-link">{memoryStats ? `${memoryStats.candidates} to review` : 'Open memory center'} <ArrowUpRight className="h-3 w-3" /></button>
        </div>

        <div className="metric-card space-y-3">
          <div className="flex items-center justify-between text-slate-400">
            <span className="text-[10px] font-semibold uppercase tracking-[0.16em]">Projects</span>
            <FolderKanban className="h-4 w-4 text-sky-300" />
          </div>
          <div className="text-2xl font-semibold tracking-tight text-white">{projectCount === null ? '—' : projectCount}<span className="text-sm font-normal text-slate-400 ml-2">active</span></div>
          <button onClick={() => onNavigate('projects')} className="metric-link">View projects <ArrowUpRight className="h-3 w-3" /></button>
        </div>

        <div className="metric-card space-y-3">
          <div className="flex items-center justify-between text-slate-400">
            <span className="text-[10px] font-semibold uppercase tracking-[0.16em]">Memory controls</span>
            <ShieldCheck className="h-4 w-4 text-amber-300" />
          </div>
          <div className="text-2xl font-semibold tracking-tight text-white">Yours<span className="text-sm font-normal text-slate-400 ml-2">by design</span></div>
          <button onClick={() => onNavigate('settings')} className="metric-link">Privacy settings <ArrowUpRight className="h-3 w-3" /></button>
        </div>
      </div>
    </div>
  );
}

function AdminView({ onRefresh }: { onRefresh: () => Promise<void> }) {
  const [overview, setOverview] = useState<{
    totalUsers: number;
    activeUsersLast15Minutes: number;
    users: Array<{ id: string; email: string; name: string; created_at: string; last_seen_at: string | null; request_count: number; total_tokens: number }>;
    hasMore: boolean;
  } | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [platformKeys, setPlatformKeys] = useState<Array<{ id: string; provider_type: ProviderType; label: string; masked_key: string; default_model: string; is_active: number }>>([]);
  const [supported, setSupported] = useState<ProviderMetadata[]>([]);
  const [showKeyForm, setShowKeyForm] = useState(false);
  const [savingKey, setSavingKey] = useState(false);
  const [keyError, setKeyError] = useState('');
  const [keyForm, setKeyForm] = useState({ providerType: 'gemini' as ProviderType, label: '', apiKey: '', defaultModel: 'gemini-3.5-flash-lite' });

  useEffect(() => {
    let mounted = true;
    Promise.all([AdminApi.getOverview(), AdminApi.getPlatformProviders(), ProvidersApi.getSupported()]).then(([overviewRes, keysRes, providers]) => {
      if (!mounted) return;
      if (overviewRes.success && overviewRes.data) setOverview(overviewRes.data);
      else setError(overviewRes.error?.message || 'Could not load the admin overview.');
      if (keysRes.success && keysRes.data) setPlatformKeys(keysRes.data);
      setSupported(providers);
    }).catch(() => { if (mounted) setError('Could not load admin data.'); })
      .finally(() => { if (mounted) setLoading(false); });
    return () => { mounted = false; };
  }, []);

  const chooseProvider = (providerType: ProviderType) => {
    const provider = supported.find((item) => item.id === providerType);
    setKeyForm({ providerType, label: `${provider?.name || providerType} Platform Key`, apiKey: '', defaultModel: provider?.defaultModel || '' });
  };

  const savePlatformKey = async (event: React.FormEvent) => {
    event.preventDefault();
    setKeyError('');
    setSavingKey(true);
    const result = await AdminApi.savePlatformProvider(keyForm);
    if (result.success) {
      setKeyForm((form) => ({ ...form, apiKey: '' }));
      setShowKeyForm(false);
      const updated = await AdminApi.getPlatformProviders();
      if (updated.success && updated.data) setPlatformKeys(updated.data);
      await onRefresh();
    } else setKeyError(result.error?.message || 'Could not save this provider key.');
    setSavingKey(false);
  };

  const removePlatformKey = async (providerType: ProviderType) => {
    if (!confirm(`Remove the shared ${providerType} key? Users will not be able to use that platform provider.`)) return;
    const result = await AdminApi.deletePlatformProvider(providerType);
    if (result.success) {
      setPlatformKeys((keys) => keys.filter((key) => key.provider_type !== providerType));
      await onRefresh();
    }
    else setKeyError(result.error?.message || 'Could not remove the provider key.');
  };

  const formatDate = (value: string | null) => value ? new Date(value.replace(' ', 'T') + (value.endsWith('Z') ? '' : 'Z')).toLocaleString() : 'No recent activity';

  return (
    <div className="max-w-7xl mx-auto space-y-7">
      <div className="page-heading"><div className="eyebrow"><ShieldCheck className="h-3.5 w-3.5" /> OWNER TOOLS</div><h2 className="mt-2 text-2xl md:text-3xl font-semibold tracking-tight text-white">Admin overview</h2><p className="mt-2 text-sm text-slate-400">Account activity and platform usage. Active means an authenticated request in the last 15 minutes.</p></div>
      {error && <div className="p-4 rounded-xl border border-rose-400/15 bg-rose-400/[0.05] text-sm text-rose-200">{error}</div>}
      {loading ? <div className="metric-card animate-pulse text-sm text-slate-400">Loading account information…</div> : overview && <>
        <div className="grid sm:grid-cols-2 gap-4 max-w-2xl">
          <div className="metric-card space-y-3"><div className="text-[10px] font-semibold uppercase tracking-[0.16em] text-slate-400">Registered users</div><div className="text-3xl font-semibold text-white">{overview.totalUsers}</div></div>
          <div className="metric-card space-y-3"><div className="text-[10px] font-semibold uppercase tracking-[0.16em] text-slate-400">Active · 15 min</div><div className="text-3xl font-semibold text-emerald-300">{overview.activeUsersLast15Minutes}</div></div>
        </div>
        <section className="rounded-2xl border border-white/[0.075] bg-white/[0.02] overflow-hidden">
          <div className="p-5 border-b border-white/[0.06] flex flex-col sm:flex-row sm:items-center justify-between gap-3"><div><h3 className="text-sm font-semibold text-white">Platform provider keys</h3><p className="mt-1 text-xs text-slate-500">Keys entered here are encrypted and shared server-side. Provider usage is billed to your account.</p></div><button onClick={() => { setKeyError(''); setShowKeyForm((visible) => !visible); }} className="secondary-action self-start"><Plus className="h-3.5 w-3.5" /> Add platform key</button></div>
          <div className="p-5 space-y-4">
            <div className="p-3 rounded-xl border border-amber-300/10 bg-amber-300/[0.035] text-xs leading-5 text-amber-100/70">Shared chat is available to signed-in users when you enable a provider. Requests use your provider account and are billed under its pricing and limits. BYOK chat uses each user’s own key, and chat histories remain separate.</div>
            {keyError && <div className="p-3 rounded-xl border border-rose-300/15 bg-rose-300/[0.04] text-xs text-rose-200">{keyError}</div>}
            {platformKeys.length === 0 ? <p className="py-3 text-xs text-slate-500">No platform keys saved. Add a provider key here; it will remain masked after saving.</p> : <div className="grid sm:grid-cols-2 xl:grid-cols-3 gap-3">{platformKeys.map((key) => <article key={key.id} className="provider-card rounded-xl p-4"><div className="flex items-start justify-between gap-3"><div className="flex items-center gap-2"><span className="provider-mark">{key.provider_type.slice(0,1).toUpperCase()}</span><div><h4 className="text-xs font-medium text-slate-200">{key.label}</h4><p className="text-[10px] text-slate-500 capitalize mt-1">{key.provider_type} · {key.default_model}</p></div></div><span className="text-[10px] font-mono text-slate-500">{key.masked_key}</span></div><button onClick={() => void removePlatformKey(key.provider_type)} className="mt-4 pt-3 border-t border-white/[0.06] w-full text-left text-[10px] text-rose-300/80 hover:text-rose-200">Remove key</button></article>)}</div>}
            {showKeyForm && <form onSubmit={savePlatformKey} className="grid md:grid-cols-2 gap-4 rounded-xl border border-violet-300/15 bg-violet-300/[0.025] p-4">
              <div><label className="block mb-1.5 text-[11px] font-medium text-slate-300">Provider</label><select value={keyForm.providerType} onChange={(event) => chooseProvider(event.target.value as ProviderType)} className="w-full rounded-lg border border-white/10 bg-[#090911] px-3 py-2.5 text-xs text-slate-100">{supported.map((provider) => <option key={provider.id} value={provider.id}>{provider.name}</option>)}</select></div>
              <div><label className="block mb-1.5 text-[11px] font-medium text-slate-300">Default model</label><input required value={keyForm.defaultModel} onChange={(event) => setKeyForm({ ...keyForm, defaultModel: event.target.value })} className="w-full rounded-lg border border-white/10 bg-[#090911] px-3 py-2.5 text-xs text-slate-100" /></div>
              <div className="md:col-span-2"><label className="block mb-1.5 text-[11px] font-medium text-slate-300">Provider API key</label><input required type="password" autoComplete="off" maxLength={512} value={keyForm.apiKey} onChange={(event) => setKeyForm({ ...keyForm, apiKey: event.target.value })} placeholder={`Paste the ${keyForm.providerType} key here`} className="w-full rounded-lg border border-white/10 bg-[#090911] px-3 py-3 text-xs font-mono text-slate-100" /><p className="mt-1.5 text-[10px] text-slate-500">The raw key is never returned by the API. Saving only stores the encrypted value and a mask.</p></div>
              <div className="md:col-span-2 flex justify-end gap-2"><button type="button" onClick={() => { setShowKeyForm(false); setKeyForm((form) => ({ ...form, apiKey: '' })); }} className="secondary-action">Cancel</button><button type="submit" disabled={savingKey} className="primary-action disabled:opacity-50">{savingKey ? 'Encrypting…' : 'Save encrypted key'}</button></div>
            </form>}
          </div>
        </section>
        <section className="overflow-hidden rounded-2xl border border-white/[0.075] bg-white/[0.02]">
          <div className="p-5 border-b border-white/[0.06] flex items-center justify-between"><div><h3 className="text-sm font-semibold text-white">People on your platform</h3><p className="text-xs text-slate-500 mt-1">Emails are visible only to configured platform administrators.</p></div><span className="connection-count">{overview.users.length} shown</span></div>
          <div className="overflow-x-auto"><table className="w-full min-w-[760px] text-left text-xs"><thead className="text-[10px] uppercase tracking-wider text-slate-500 bg-white/[0.02]"><tr><th className="px-5 py-3 font-medium">User</th><th className="px-5 py-3 font-medium">Joined</th><th className="px-5 py-3 font-medium">Last active</th><th className="px-5 py-3 font-medium text-right">Requests</th><th className="px-5 py-3 font-medium text-right">Tokens</th></tr></thead><tbody className="divide-y divide-white/[0.05]">{overview.users.map((user) => <tr key={user.id} className="hover:bg-white/[0.025]"><td className="px-5 py-4"><span className="block text-slate-200 font-medium">{user.email}</span><span className="block text-slate-500 mt-1">{user.name}</span></td><td className="px-5 py-4 text-slate-400">{formatDate(user.created_at)}</td><td className="px-5 py-4 text-slate-400">{formatDate(user.last_seen_at)}</td><td className="px-5 py-4 text-right text-slate-300">{user.request_count}</td><td className="px-5 py-4 text-right text-slate-300">{Number(user.total_tokens).toLocaleString()}</td></tr>)}</tbody></table></div>
          {overview.hasMore && <p className="px-5 py-3 border-t border-white/[0.06] text-xs text-slate-500">Showing the 100 most recently active accounts.</p>}
          {overview.users.length === 0 && <p className="p-8 text-center text-sm text-slate-500">No accounts yet.</p>}
        </section>
      </>}
    </div>
  );
}

// -------------------------------------------------------------
// 2. AI WORKSPACE VIEW (Streaming, Persistence, History)
// -------------------------------------------------------------
function WorkspaceView({
  accessMode,
  credentials,
  supportedProviders,
  platformProviders,
  onNavigateToProviders,
}: {
  accessMode: 'platform' | 'byok';
  credentials: ProviderCredentialPublic[];
  supportedProviders: ProviderMetadata[];
  platformProviders: PlatformProvider[];
  onNavigateToProviders: () => void;
}) {
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [activeConvId, setActiveConvId] = useState<string | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [inputPrompt, setInputPrompt] = useState('');
  const [attachedDocuments, setAttachedDocuments] = useState<Array<{ id: string; name: string; content: string }>>([]);
  const [attachmentError, setAttachmentError] = useState('');
  const [isStreaming, setIsStreaming] = useState(false);
  const [abortController, setAbortController] = useState<AbortController | null>(null);

  // Model Selection
  const [selectedProvider, setSelectedProvider] = useState<ProviderType>('gemini');
  const [selectedModel, setSelectedModel] = useState<string>('gemini-3.5-flash-lite');
  const [availableModels, setAvailableModels] = useState<ModelDescriptor[]>([]);
  const [projects, setProjects] = useState<Project[]>([]);
  const [selectedProjectId, setSelectedProjectId] = useState<string>('');
  const [feedbackSent, setFeedbackSent] = useState<Set<string>>(new Set());
  const [feedbackError, setFeedbackError] = useState('');
  const [correctionMessageId, setCorrectionMessageId] = useState<string | null>(null);
  const [correctionText, setCorrectionText] = useState('');

  const chatEndRef = useRef<HTMLDivElement>(null);
  const documentInputRef = useRef<HTMLInputElement>(null);
  const availableProviders = supportedProviders.filter((provider) => accessMode === 'platform'
    ? platformProviders.some((item) => item.providerType === provider.id)
    : credentials.some((item) => item.providerType === provider.id));

  useEffect(() => {
    if (availableProviders.length && !availableProviders.some((provider) => provider.id === selectedProvider)) {
      setSelectedProvider(availableProviders[0].id);
    }
  }, [accessMode, credentials, platformProviders, supportedProviders]);

  useEffect(() => {
    loadConversations();
    ProjectsApi.list().then(setProjects).catch(() => setProjects([]));
  }, []);

  useEffect(() => {
    if (activeConvId) {
      loadMessages(activeConvId);
    }
  }, [activeConvId]);

  useEffect(() => {
    loadModelsForProvider(selectedProvider);
  }, [selectedProvider, platformProviders, accessMode]);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const loadConversations = async () => {
    const list = await ConversationsApi.list(accessMode);
    setConversations(list);
    if (list.length > 0 && !activeConvId) {
      setActiveConvId(list[0].id);
    }
  };

  const loadMessages = async (id: string) => {
    const data = await ConversationsApi.get(id);
    if (data) {
      setMessages(data.messages);
      setSelectedProvider(data.conversation.providerType);
      setSelectedModel(data.conversation.model);
      setSelectedProjectId(data.conversation.projectId || '');
    }
  };

  const loadModelsForProvider = async (pType: ProviderType) => {
    const models = await ProvidersApi.getSupportedModels(pType);
    const platformModel = platformProviders.find((provider) => provider.providerType === pType)?.defaultModel;
    if (accessMode === 'platform') {
      const selected = platformModel ? [{ id: platformModel, name: platformModel, provider: pType, isDefault: true }] : [];
      setAvailableModels(selected);
      if (selected.length) setSelectedModel(platformModel!);
      return;
    }
    const credentialModel = credentials.find((credential) => credential.providerType === pType)?.defaultModel;
    const preferredModel = credentialModel || platformModel;
    const catalog = preferredModel && !models.some((model) => model.id === preferredModel)
      ? [...models, { id: preferredModel, name: preferredModel, provider: pType, isDefault: true }]
      : models;
    setAvailableModels(catalog);
    if (catalog.length > 0) {
      setSelectedModel(preferredModel || catalog.find((m) => m.isDefault)?.id || catalog[0].id);
    }
  };

  const handleNewConversation = async () => {
    const newConv = await ConversationsApi.create({
      title: 'New Conversation',
      providerType: selectedProvider,
      model: selectedModel,
      accessMode,
      projectId: selectedProjectId || null,
    });
    if (newConv) {
      setConversations([newConv, ...conversations]);
      setActiveConvId(newConv.id);
      setMessages([]);
    }
  };

  const handleDeleteConversation = async (id: string) => {
    await ConversationsApi.delete(id);
    const updated = conversations.filter((c) => c.id !== id);
    setConversations(updated);
    if (activeConvId === id) {
      setActiveConvId(updated[0]?.id || null);
      setMessages([]);
    }
  };

  const handleAddDocuments = async (files: FileList | null) => {
    if (!files?.length) return;
    setAttachmentError('');
    const allowedExtensions = new Set(['txt', 'md', 'csv', 'json', 'html', 'xml', 'yaml', 'yml', 'log']);
    const maxDocuments = 5;
    const maxFileBytes = 1 * 1024 * 1024;
    const maxCombinedCharacters = 250_000;
    const remainingSlots = maxDocuments - attachedDocuments.length;
    if (remainingSlots <= 0) {
      setAttachmentError('You can attach up to 5 documents to one message.');
      return;
    }

    const added: Array<{ id: string; name: string; content: string }> = [];
    let combinedCharacters = attachedDocuments.reduce((total, document) => total + document.content.length, 0);
    for (const file of Array.from(files).slice(0, remainingSlots)) {
      const extension = file.name.split('.').pop()?.toLowerCase() || '';
      if (!allowedExtensions.has(extension)) {
        setAttachmentError(`${file.name} is not a supported text document. Choose TXT, Markdown, CSV, JSON, HTML, XML, YAML, or LOG files.`);
        continue;
      }
      if (file.size > maxFileBytes) {
        setAttachmentError(`${file.name} is larger than the 1 MB per-file limit.`);
        continue;
      }
      try {
        const content = await file.text();
        if (!content.trim()) {
          setAttachmentError(`${file.name} is empty.`);
          continue;
        }
        if (combinedCharacters + content.length > maxCombinedCharacters) {
          setAttachmentError('Attached documents can contain up to 250,000 characters in total.');
          break;
        }
        added.push({ id: crypto.randomUUID(), name: file.name, content });
        combinedCharacters += content.length;
      } catch {
        setAttachmentError(`Could not read ${file.name}.`);
      }
    }
    if (added.length) setAttachedDocuments((current) => [...current, ...added]);
    if (files.length > remainingSlots) setAttachmentError(`Only ${remainingSlots} more document${remainingSlots === 1 ? '' : 's'} can be attached.`);
    if (documentInputRef.current) documentInputRef.current.value = '';
  };

  const handleSendMessage = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if ((!inputPrompt.trim() && attachedDocuments.length === 0) || isStreaming) return;

    // Check if provider is connected
    const hasAccess = accessMode === 'byok'
      ? credentials.some((c) => c.providerType === selectedProvider)
      : platformProviders.some((provider) => provider.providerType === selectedProvider);
    if (!hasAccess) {
      alert(accessMode === 'byok' ? 'Connect a provider key in Settings to use BYOK chat.' : 'No admin provided models are currently available.');
      return;
    }

    let convId = activeConvId;
    if (!convId) {
      const newConv = await ConversationsApi.create({
        title: inputPrompt.slice(0, 30) || 'New Conversation',
        providerType: selectedProvider,
        model: selectedModel,
        accessMode,
        projectId: selectedProjectId || null,
      });
      if (newConv) {
        setConversations([newConv, ...conversations]);
        setActiveConvId(newConv.id);
        convId = newConv.id;
      }
    }

    const userMsg: Message = {
      id: crypto.randomUUID(),
      conversationId: convId || '',
      userId: '',
      role: 'user',
      content: `${inputPrompt.trim() || 'Please review the attached document(s).'}${attachedDocuments.map((document) => `\n\n[Attached document: ${document.name.replace(/[\r\n\]]/g, ' ')}]\n${document.content}`).join('')}`,
      createdAt: new Date().toISOString(),
    };

    const assistantMsgPlaceholder: Message = {
      id: crypto.randomUUID(),
      conversationId: convId || '',
      userId: '',
      role: 'assistant',
      content: '',
      model: selectedModel,
      providerType: selectedProvider,
      createdAt: new Date().toISOString(),
    };

    setMessages((prev) => [...prev, userMsg, assistantMsgPlaceholder]);
    setInputPrompt('');
    setAttachedDocuments([]);
    setAttachmentError('');
    setIsStreaming(true);

    const controller = new AbortController();
    setAbortController(controller);

    const chatHistory = [...messages, userMsg].map((m) => ({
      role: m.role as 'user' | 'assistant',
      content: m.content,
    }));

    const streamSucceeded = await ChatApi.stream(
      {
        conversationId: convId || undefined,
        providerType: selectedProvider,
        model: selectedModel,
        accessMode,
        messages: chatHistory,
      },
      (delta) => {
        setMessages((prev) => {
          const updated = [...prev];
          const lastIdx = updated.length - 1;
          if (lastIdx >= 0 && updated[lastIdx].role === 'assistant') {
            updated[lastIdx] = {
              ...updated[lastIdx],
              content: updated[lastIdx].content + delta,
            };
          }
          return updated;
        });
      },
      () => {
        setIsStreaming(false);
        setAbortController(null);
      },
      (errorMsg) => {
        setIsStreaming(false);
        setAbortController(null);
        setMessages((prev) => {
          const updated = [...prev];
          const lastIdx = updated.length - 1;
          if (lastIdx >= 0 && updated[lastIdx].role === 'assistant') {
            updated[lastIdx] = {
              ...updated[lastIdx],
              content: updated[lastIdx].content + `\n\n[Generation Error: ${errorMsg}]`,
            };
          }
          return updated;
        });
      },
      controller.signal
    );
    if (streamSucceeded && convId) await loadMessages(convId);
  };

  const submitMessageFeedback = async (message: Message, helpful: boolean, correction?: string) => {
    if (!helpful && !correction) {
      setCorrectionMessageId(message.id);
      setCorrectionText('');
      return;
    }
    setFeedbackError('');
    const result = await FeedbackApi.submit({
      messageId: message.id,
      conversationId: message.conversationId,
      providerType: message.providerType || selectedProvider,
      model: message.model || selectedModel,
      rating: helpful ? 5 : 1,
      feedbackType: helpful ? 'useful' : 'custom_correction',
      correctionText: correction,
    });
    if (!result.success) {
      setFeedbackError(result.error?.message || 'Could not save feedback.');
      return;
    }
      setFeedbackSent((current) => new Set(current).add(message.id));
    setCorrectionMessageId(null);
    setCorrectionText('');
  };

  const handleStopStream = () => {
    if (abortController) {
      abortController.abort();
      setIsStreaming(false);
      setAbortController(null);
    }
  };

  return (
    <div className="workspace-frame">
      {/* Conversation Sidebar */}
      <aside className="workspace-history">
        <div className="workspace-history-heading">
          <div><span className="workspace-kicker">YOUR SPACE</span><h2>Conversations <span>{conversations.length}</span></h2></div>
          <button
            onClick={handleNewConversation}
            className="workspace-new-chat"
          >
            <Plus className="h-4 w-4" /> New chat
          </button>
        </div>

        <div className="workspace-history-list">
          {conversations.map((conv) => {
            const isActive = activeConvId === conv.id;
            return (
              <div
                key={conv.id}
                onClick={() => setActiveConvId(conv.id)}
                className={`workspace-conversation group ${
                  isActive
                    ? 'workspace-conversation-active'
                    : ''
                }`}
              >
                <div className="workspace-conversation-icon"><MessageSquare className="h-4 w-4" /></div>
                <div className="min-w-0 flex-1">
                  <span className="workspace-conversation-title">{conv.title}</span>
                  <span className="workspace-conversation-meta">{conv.model || 'Conversation'}</span>
                </div>
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    handleDeleteConversation(conv.id);
                  }}
                  aria-label={`Delete ${conv.title}`}
                  title="Delete conversation"
                  className="workspace-delete-chat"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            );
          })}
          {conversations.length === 0 && (
            <div className="workspace-history-empty"><MessageSquare className="h-4 w-4" /><span>Your recent chats will appear here.</span></div>
          )}
        </div>
        <div className="workspace-history-footer"><ShieldCheck className="h-4 w-4" /><span>Private workspace</span></div>
      </aside>

      {/* Main Chat Interface */}
      <section className="workspace-main">
        {/* Model Bar */}
        <div className="workspace-toolbar">
          <div className="workspace-toolbar-title"><div className="workspace-title-icon"><Sparkles className="h-4 w-4" /></div><div><span className="workspace-kicker">{accessMode === 'byok' ? 'YOUR API KEY' : 'ADMIN PROVIDED MODELS'}</span><h2>{activeConvId ? conversations.find((conv) => conv.id === activeConvId)?.title || 'Conversation' : 'New conversation'}</h2></div></div>
          <div className="workspace-controls">
            <label className="workspace-control">
              <span>Project</span>
              <select value={selectedProjectId} onChange={(e) => setSelectedProjectId(e.target.value)} className="workspace-select">
                <option value="">Personal context</option>
                {projects.map((project) => <option key={project.id} value={project.id}>{project.name}</option>)}
              </select>
            </label>
            {/* Provider Select */}
            <label className="workspace-control">
              <span>Provider</span>
              <select
              value={selectedProvider}
              onChange={(e) => setSelectedProvider(e.target.value as ProviderType)}
              className="workspace-select"
            >
              {availableProviders.map((p) => {
                return (
                  <option key={p.id} value={p.id}>
                    {p.name} {accessMode === 'byok' ? '· Your key' : '· Included'}
                  </option>
                );
              })}
            </select>
            </label>

            {/* Model Select */}
            <label className="workspace-control workspace-model-control">
              <span>Model</span>
              <select
              value={selectedModel}
              onChange={(e) => setSelectedModel(e.target.value)}
              className="workspace-select"
            >
              {availableModels.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.name}
                </option>
              ))}
            </select>
            </label>
          </div>

          {availableProviders.length === 0 && accessMode === 'byok' && (
            <button
              onClick={onNavigateToProviders}
              className="workspace-connect-key"
            >
              <KeyRound className="h-3.5 w-3.5" />
              Connect key
            </button>
          )}
          {availableProviders.length === 0 && accessMode === 'platform' && <div className="px-4 py-2 text-xs text-amber-300">The admin has not enabled any shared models yet.</div>}
        </div>

        {/* Message Stream Display */}
        <div className={`workspace-messages ${messages.length === 0 ? 'workspace-messages-empty' : ''}`}>
          {messages.length === 0 && (
            <div className="workspace-welcome">
              <div className="workspace-welcome-mark"><Brain className="h-6 w-6" /></div>
              <span className="workspace-kicker">A CLEARER WAY TO THINK</span>
              <h1>What would you like to work on?</h1>
              <p>Ask a question, shape an idea, or pick up where your projects left off.</p>
              <div className="workspace-prompts">
                {[
                  'Help me plan a project',
                  'Explain a difficult idea',
                  'Help me compare options',
                ].map((prompt) => <button key={prompt} type="button" onClick={() => setInputPrompt(prompt)}>{prompt}<ArrowUpRight className="h-3.5 w-3.5" /></button>)}
              </div>
            </div>
          )}
          {messages.map((msg) => {
            const documentMarker = /\n\n\[Attached document: ([^\]]+)\]\n/g;
            const documentNames = Array.from(msg.content.matchAll(documentMarker), (match) => match[1]);
            const visibleContent = msg.role === 'user'
              ? msg.content.split(documentMarker)[0]
              : msg.content;
            return <div
              key={msg.id}
              className={`workspace-message ${
                msg.role === 'user' ? 'workspace-message-user' : 'workspace-message-assistant'
              }`}
            >
              {msg.role === 'assistant' && (
                <div className="workspace-assistant-mark">
                  <Brain className="h-4 w-4" />
                </div>
              )}
              <div className="workspace-message-content">
                <div
                  className={`workspace-message-bubble whitespace-pre-wrap ${
                    msg.role === 'user'
                      ? 'workspace-message-bubble-user'
                      : 'workspace-message-bubble-assistant'
                  }`}
                >
                  {msg.role === 'user' ? <>
                    {visibleContent || (documentNames.length ? 'Please review the attached document(s).' : '')}
                    {documentNames.length > 0 && <div className="workspace-message-documents">{documentNames.map((name, index) => <span key={`${msg.id}-${index}`}><FileText className="h-3.5 w-3.5" />{name}</span>)}</div>}
                  </> : msg.content || (isStreaming ? <span className="animate-pulse">Thinking...</span> : '')}
                </div>
                {msg.role === 'assistant' && msg.content && !isStreaming && (
                  <div className="workspace-feedback">
                    {feedbackSent.has(msg.id) ? <span className="workspace-feedback-saved">Feedback saved</span> : <>
                      <span>Was this response useful?</span>
                      <button onClick={() => void submitMessageFeedback(msg, true)}>Yes</button>
                      <button onClick={() => void submitMessageFeedback(msg, false)}>Suggest a correction</button>
                    </>}
                  </div>
                )}
                {msg.role === 'assistant' && correctionMessageId === msg.id && !feedbackSent.has(msg.id) && (
                  <form onSubmit={(event) => { event.preventDefault(); void submitMessageFeedback(msg, false, correctionText.trim()); }} className="space-y-2">
                    <textarea required maxLength={2000} value={correctionText} onChange={(event) => setCorrectionText(event.target.value)} placeholder="What should EvolveAI remember instead?" className="w-full bg-slate-950 border border-slate-800 rounded-lg p-2 text-xs text-slate-200" />
                    <div className="flex gap-2"><button disabled={!correctionText.trim()} className="workspace-save-correction">Save correction</button><button type="button" onClick={() => setCorrectionMessageId(null)} className="workspace-cancel-correction">Cancel</button></div>
                  </form>
                )}
              </div>
            </div>;
          })}
          {feedbackError && <p role="alert" className="workspace-feedback-error">{feedbackError}</p>}
          <div ref={chatEndRef} />
        </div>

        {/* Composer */}
        <div className="workspace-composer-wrap">
          <input
            ref={documentInputRef}
            type="file"
            accept=".txt,.md,.csv,.json,.html,.xml,.yaml,.yml,.log,text/plain,text/markdown,text/csv,application/json,text/html,application/xml"
            multiple
            className="sr-only"
            aria-label="Choose documents to attach"
            onChange={(event) => void handleAddDocuments(event.target.files)}
          />
          {attachedDocuments.length > 0 && <div className="workspace-document-list">
            {attachedDocuments.map((document) => <span className="workspace-document-chip" key={document.id}>
              <FileText className="h-3.5 w-3.5" />
              <span title={document.name}>{document.name}</span>
              <button type="button" aria-label={`Remove ${document.name}`} title="Remove document" onClick={() => setAttachedDocuments((current) => current.filter((item) => item.id !== document.id))}><X className="h-3.5 w-3.5" /></button>
            </span>)}
          </div>}
          {attachmentError && <p className="workspace-document-error" role="alert">{attachmentError}</p>}
          <form onSubmit={handleSendMessage} className="workspace-composer">
            <button type="button" className="workspace-attach-button" onClick={() => documentInputRef.current?.click()} disabled={isStreaming} aria-label="Add documents" title="Add text documents (TXT, MD, CSV, JSON, HTML, XML, YAML, LOG)">
              <Paperclip className="h-[18px] w-[18px]" />
            </button>
            <textarea
              rows={2}
              value={inputPrompt}
              onChange={(e) => setInputPrompt(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !e.shiftKey) {
                  e.preventDefault();
                  handleSendMessage();
                }
              }}
              placeholder={`Message ${selectedModel}...`}
              aria-label="Your message"
              className="workspace-composer-input"
            />
            {isStreaming ? (
              <button
                type="button"
                onClick={handleStopStream}
                className="workspace-stop-button"
              >
                <Square className="h-4 w-4 fill-current" />
                Stop generating
              </button>
            ) : (
              <button
                type="submit"
                disabled={!inputPrompt.trim() && attachedDocuments.length === 0}
                aria-label="Send message"
                title="Send message"
                className="workspace-send-button"
              >
                <Send className="h-[18px] w-[18px]" />
              </button>
            )}
          </form>
          <div className="workspace-composer-hint"><span>Enter to send</span><span>Shift + Enter for a new line</span><span className="workspace-composer-model">Using {selectedModel}</span></div>
        </div>
      </section>
    </div>
  );
}

// -------------------------------------------------------------
// 3. TWO-MODEL COMPARISON VIEW
// -------------------------------------------------------------
function CompareView({
  credentials,
  onNavigateToProviders,
}: {
  credentials: ProviderCredentialPublic[];
  onNavigateToProviders: () => void;
}) {
  const [prompt, setPrompt] = useState('');
  const [isComparing, setIsComparing] = useState(false);

  const [providerA, setProviderA] = useState<ProviderType>('gemini');
  const [modelA, setModelA] = useState('gemini-3.5-flash-lite');

  const [providerB, setProviderB] = useState<ProviderType>('openai');
  const [modelB, setModelB] = useState('gpt-4o-mini');

  const [resultA, setResultA] = useState<any>(null);
  const [resultB, setResultB] = useState<any>(null);

  const handleCompare = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!prompt.trim() || isComparing) return;

    setIsComparing(true);
    setResultA(null);
    setResultB(null);

    const res = await ChatApi.compare({
      prompt,
      modelA: { providerType: providerA, model: modelA },
      modelB: { providerType: providerB, model: modelB },
    });

    if (res) {
      setResultA(res.responseA);
      setResultB(res.responseB);
    }
    setIsComparing(false);
  };

  return (
    <div className="max-w-6xl mx-auto space-y-6">
      <div>
        <h3 className="text-xl font-bold text-slate-100">Dual-Model Comparison</h3>
        <p className="text-xs text-slate-400">
          Send the identical prompt simultaneously to two independent AI providers. Compare nuances, latency, and tokens.
        </p>
      </div>

      {credentials.length < 2 && (
        <div className="p-4 rounded-xl bg-amber-500/10 border border-amber-500/20 text-amber-300 text-xs flex items-center justify-between">
          <span>You need at least 2 connected AI providers to execute multi-model comparisons.</span>
          <button
            onClick={onNavigateToProviders}
            className="px-3 py-1.5 rounded-lg bg-amber-600 hover:bg-amber-500 text-white font-semibold"
          >
            Connect Providers
          </button>
        </div>
      )}

      {/* Prompt Form */}
      <form onSubmit={handleCompare} className="p-6 rounded-2xl border border-slate-800 bg-slate-900/60 space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1">Model A</label>
            <div className="flex gap-2">
              <select
                value={providerA}
                onChange={(e) => setProviderA(e.target.value as ProviderType)}
                className="bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-xs text-slate-200"
              >
                {credentials.map((c) => (
                  <option key={c.id} value={c.providerType}>
                    {c.label} ({c.providerType})
                  </option>
                ))}
              </select>
              <input
                type="text"
                value={modelA}
                onChange={(e) => setModelA(e.target.value)}
                placeholder="Model ID"
                className="flex-1 bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-xs text-slate-200"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1">Model B</label>
            <div className="flex gap-2">
              <select
                value={providerB}
                onChange={(e) => setProviderB(e.target.value as ProviderType)}
                className="bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-xs text-slate-200"
              >
                {credentials.map((c) => (
                  <option key={c.id} value={c.providerType}>
                    {c.label} ({c.providerType})
                  </option>
                ))}
              </select>
              <input
                type="text"
                value={modelB}
                onChange={(e) => setModelB(e.target.value)}
                placeholder="Model ID"
                className="flex-1 bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-xs text-slate-200"
              />
            </div>
          </div>
        </div>

        <div>
          <textarea
            rows={3}
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
            placeholder="Enter a prompt to test both models simultaneously..."
            className="w-full bg-slate-950 border border-slate-800 rounded-xl p-3 text-sm text-slate-100 placeholder-slate-600 focus:outline-none focus:border-lavender-500"
          />
        </div>

        <button
          type="submit"
          disabled={isComparing || !prompt.trim()}
          className="px-6 py-2.5 rounded-xl bg-lavender-600 hover:bg-lavender-500 text-white font-semibold text-sm transition-all shadow-md shadow-lavender-600/30 flex items-center gap-2 disabled:opacity-40"
        >
          {isComparing ? (
            <>
              <RefreshCw className="h-4 w-4 animate-spin" />
              <span>Querying Models in Parallel...</span>
            </>
          ) : (
            <span>Run Comparison</span>
          )}
        </button>
      </form>

      {/* Side-by-Side Results */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Model A Result */}
        <div className="p-6 rounded-2xl border border-slate-800 bg-slate-900/40 space-y-3 min-h-[300px]">
          <div className="flex items-center justify-between border-b border-slate-800 pb-3">
            <div>
              <span className="text-xs font-bold text-lavender-400 uppercase tracking-wider">Model A</span>
              <h4 className="text-sm font-semibold text-slate-200">{modelA}</h4>
            </div>
            {resultA?.latencyMs && (
              <span className="text-[11px] text-slate-500 font-mono">{resultA.latencyMs} ms</span>
            )}
          </div>
          {resultA ? (
            <div className="text-sm text-slate-300 whitespace-pre-wrap leading-relaxed">
              {resultA.error ? <span className="text-rose-400">Error: {resultA.error}</span> : resultA.content}
            </div>
          ) : (
            <p className="text-xs text-slate-600 italic">Response will appear here...</p>
          )}
        </div>

        {/* Model B Result */}
        <div className="p-6 rounded-2xl border border-slate-800 bg-slate-900/40 space-y-3 min-h-[300px]">
          <div className="flex items-center justify-between border-b border-slate-800 pb-3">
            <div>
              <span className="text-xs font-bold text-blue-400 uppercase tracking-wider">Model B</span>
              <h4 className="text-sm font-semibold text-slate-200">{modelB}</h4>
            </div>
            {resultB?.latencyMs && (
              <span className="text-[11px] text-slate-500 font-mono">{resultB.latencyMs} ms</span>
            )}
          </div>
          {resultB ? (
            <div className="text-sm text-slate-300 whitespace-pre-wrap leading-relaxed">
              {resultB.error ? <span className="text-rose-400">Error: {resultB.error}</span> : resultB.content}
            </div>
          ) : (
            <p className="text-xs text-slate-600 italic">Response will appear here...</p>
          )}
        </div>
      </div>
    </div>
  );
}

// -------------------------------------------------------------
// 4. PROVIDER BYOK MANAGEMENT VIEW
// -------------------------------------------------------------
function ProvidersView({
  credentials,
  supportedProviders,
  onRefresh,
}: {
  credentials: ProviderCredentialPublic[];
  supportedProviders: ProviderMetadata[];
  onRefresh: () => void;
}) {
  const [modalProvider, setModalProvider] = useState<ProviderMetadata | null>(null);
  const [apiKeyInput, setApiKeyInput] = useState('');
  const [showApiKey, setShowApiKey] = useState(false);
  const [defaultModelInput, setDefaultModelInput] = useState('');
  const [labelInput, setLabelInput] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [testStatus, setTestStatus] = useState<Record<string, string>>({});
  const [smokeModalCred, setSmokeModalCred] = useState<ProviderCredentialPublic | null>(null);
  const [smokeOps, setSmokeOps] = useState<{ auth: boolean; generation: boolean; streaming: boolean }>({
    auth: true,
    generation: false,
    streaming: false,
  });
  const [smokeRunning, setSmokeRunning] = useState(false);
  const [smokeResult, setSmokeResult] = useState<any>(null);

  const handleOpenConnect = (provider: ProviderMetadata) => {
    setModalProvider(provider);
    setApiKeyInput('');
    setShowApiKey(false);
    setDefaultModelInput(provider.defaultModel);
    setLabelInput(`${provider.name} Key`);
  };

  const handleSaveCredential = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!modalProvider || !apiKeyInput.trim()) return;

    setIsSubmitting(true);
    const res = await ProvidersApi.connectCredential({
      providerType: modalProvider.id,
      label: labelInput,
      apiKey: apiKeyInput,
      defaultModel: defaultModelInput,
      isDefault: credentials.length === 0,
    });

    if (res.success) {
      setModalProvider(null);
      setApiKeyInput('');
      onRefresh();
    } else {
      alert(res.error?.message || 'Failed to save credential');
    }
    setIsSubmitting(false);
  };

  const handleTestKey = async (credId: string) => {
    setTestStatus((prev) => ({ ...prev, [credId]: 'testing' }));
    const res = await ProvidersApi.testCredential(credId);
    if (res.success) {
      setTestStatus((prev) => ({ ...prev, [credId]: 'valid' }));
    } else {
      setTestStatus((prev) => ({ ...prev, [credId]: `error: ${res.error?.message}` }));
    }
  };

  const handleRunSmokeTest = async () => {
    if (!smokeModalCred) return;
    const selectedOps: Array<'auth' | 'generation' | 'streaming'> = [];
    if (smokeOps.auth) selectedOps.push('auth');
    if (smokeOps.generation) selectedOps.push('generation');
    if (smokeOps.streaming) selectedOps.push('streaming');

    if (selectedOps.length === 0) {
      alert('Please select at least one test operation.');
      return;
    }

    setSmokeRunning(true);
    setSmokeResult(null);

    const res = await ProvidersApi.smokeTestCredential(smokeModalCred.id, selectedOps);
    if (res.success) {
      setSmokeResult(res.data);
    } else {
      setSmokeResult({ error: res.error?.message || 'Smoke test failed' });
    }
    setSmokeRunning(false);
  };

  const handleDelete = async (credId: string) => {
    if (!confirm('Are you sure you want to disconnect this API key?')) return;
    await ProvidersApi.deleteCredential(credId);
    onRefresh();
  };

  return (
    <div className="max-w-7xl mx-auto space-y-8">
      <div className="page-heading flex flex-col md:flex-row md:items-end md:justify-between gap-4">
        <div><div className="eyebrow"><KeyRound className="h-3.5 w-3.5" /> PROVIDER SETUP</div><h3 className="mt-2 text-2xl md:text-3xl font-semibold tracking-tight text-white">Bring your own API key</h3>
          <p className="mt-2 text-sm text-slate-400 max-w-2xl">Paste a key from your provider to use its models here. The key is encrypted by EvolveAI and used only for your requests.</p></div>
        {supportedProviders[0] && <button onClick={() => handleOpenConnect(supportedProviders[0])} className="primary-action self-start md:self-auto"><Plus className="h-4 w-4" /> Add API key</button>}
      </div>

      <div className="key-explainer grid md:grid-cols-3 gap-0 overflow-hidden">
        <div className="flex gap-3 p-4 md:p-5"><span className="explainer-number">01</span><div><p className="text-xs font-medium text-slate-200">Choose a provider</p><p className="mt-1 text-[11px] leading-5 text-slate-500">Gemini, OpenAI, Claude, Grok, Mistral or OpenRouter.</p></div></div>
        <div className="flex gap-3 p-4 md:p-5 border-t md:border-t-0 md:border-l border-white/[0.06]"><span className="explainer-number">02</span><div><p className="text-xs font-medium text-slate-200">Paste your key</p><p className="mt-1 text-[11px] leading-5 text-slate-500">You can paste it manually into the secure key field.</p></div></div>
        <div className="flex gap-3 p-4 md:p-5 border-t md:border-t-0 md:border-l border-white/[0.06]"><span className="explainer-number">03</span><div><p className="text-xs font-medium text-slate-200">Use your models</p><p className="mt-1 text-[11px] leading-5 text-slate-500">Provider charges may apply when you send requests.</p></div></div>
      </div>

      {/* Connected Credentials */}
      <div className="space-y-4">
        <div className="flex items-center justify-between"><div><h4 className="text-sm font-semibold text-slate-100">Your connections</h4><p className="text-xs text-slate-500 mt-1">Saved keys are masked here and never shown again.</p></div><span className="connection-count">{credentials.length} connected</span></div>
        {credentials.length === 0 ? (
          <div className="empty-provider rounded-2xl p-6 md:p-9 flex flex-col md:flex-row items-start md:items-center justify-between gap-5"><div className="flex gap-4"><div className="empty-provider-icon"><KeyRound className="h-5 w-5" /></div><div><p className="text-sm font-medium text-white">No model connected yet</p><p className="mt-1.5 text-xs text-slate-400 max-w-lg leading-5">Start by selecting a provider below, then paste your API key into the form. You’ll choose a model after connecting.</p></div></div><span className="text-[11px] text-slate-500 flex items-center gap-1.5"><LockKeyhole className="h-3.5 w-3.5 text-emerald-400" />Encrypted at rest</span></div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {credentials.map((cred) => (
              <div
                key={cred.id}
                className="p-5 rounded-xl border border-slate-800 bg-slate-900/60 space-y-3 flex flex-col justify-between"
              >
                <div className="flex items-center justify-between">
                  <div>
                    <h5 className="font-semibold text-sm text-slate-200">{cred.label}</h5>
                    <span className="text-[10px] text-lavender-400 uppercase font-mono">{cred.providerType}</span>
                  </div>
                  <span className="text-xs font-mono text-slate-400 bg-slate-950 px-2 py-1 rounded border border-slate-800">
                    {cred.maskedKey}
                  </span>
                </div>

                <div className="text-xs text-slate-400 flex items-center justify-between">
                  <span>Default Model: {cred.defaultModel}</span>
                  {testStatus[cred.id] && (
                    <span
                      className={`text-[11px] ${
                        testStatus[cred.id] === 'valid'
                          ? 'text-emerald-400'
                          : testStatus[cred.id] === 'testing'
                          ? 'text-lavender-400 animate-pulse'
                          : 'text-rose-400'
                      }`}
                    >
                      {testStatus[cred.id] === 'valid'
                        ? '✓ Verified'
                        : testStatus[cred.id] === 'testing'
                        ? 'Testing...'
                        : testStatus[cred.id]}
                    </span>
                  )}
                </div>

                <div className="flex gap-2 pt-2 border-t border-slate-800">
                  <button
                    onClick={() => handleTestKey(cred.id)}
                    className="flex-1 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-medium transition-all"
                  >
                    Quick Check
                  </button>
                  <button
                    onClick={() => {
                      setSmokeModalCred(cred);
                      setSmokeResult(null);
                      setSmokeOps({ auth: true, generation: false, streaming: false });
                    }}
                    className="flex-1 py-1.5 rounded-lg bg-lavender-600/20 hover:bg-lavender-600/30 text-lavender-300 border border-lavender-500/30 text-xs font-medium transition-all"
                  >
                    Run Smoke Test
                  </button>
                  <button
                    onClick={() => handleDelete(cred.id)}
                    className="px-3 py-1.5 rounded-lg bg-slate-950 hover:bg-rose-500/20 text-slate-400 hover:text-rose-400 text-xs border border-slate-800 transition-all"
                  >
                    Disconnect
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Smoke Test Modal with Cost Warnings */}
      {smokeModalCred && (
        <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-lg p-6 rounded-2xl bg-slate-900 border border-slate-800 shadow-2xl space-y-5">
            <div>
              <h4 className="text-base font-bold text-white flex items-center gap-2">
                <span>Provider Connection & Generation Test</span>
              </h4>
              <p className="text-xs text-amber-400/90 font-medium mt-1">
                ⚠️ Notice: Generation tests make actual API requests that may incur upstream billing charges against your personal API account.
              </p>
            </div>

            <div className="p-3.5 rounded-xl bg-slate-950 border border-slate-800 space-y-2 text-xs">
              <div className="flex justify-between text-slate-400">
                <span>Target Provider:</span>
                <span className="font-semibold text-slate-200 capitalize">{smokeModalCred.providerType}</span>
              </div>
              <div className="flex justify-between text-slate-400">
                <span>Target Model:</span>
                <span className="font-mono text-lavender-300">{smokeModalCred.defaultModel}</span>
              </div>
              <div className="flex justify-between text-slate-400">
                <span>Key Label:</span>
                <span className="text-slate-300">{smokeModalCred.label} ({smokeModalCred.maskedKey})</span>
              </div>
            </div>

            <div className="space-y-3">
              <label className="block text-xs font-semibold text-slate-300 uppercase tracking-wider">
                Selectable Test Operations
              </label>

              <label className="flex items-start gap-3 p-3 rounded-lg bg-slate-950 border border-slate-800/80 cursor-pointer">
                <input
                  type="checkbox"
                  checked={smokeOps.auth}
                  onChange={(e) => setSmokeOps((prev) => ({ ...prev, auth: e.target.checked }))}
                  className="mt-0.5 rounded border-slate-700 text-lavender-600 focus:ring-0"
                />
                <div>
                  <div className="text-xs font-semibold text-slate-200">1. Authentication & Model Discovery</div>
                  <div className="text-[11px] text-slate-400">Lightweight check verifying key validity against the Models API (Zero generation tokens charged).</div>
                </div>
              </label>

              <label className="flex items-start gap-3 p-3 rounded-lg bg-slate-950 border border-slate-800/80 cursor-pointer">
                <input
                  type="checkbox"
                  checked={smokeOps.generation}
                  onChange={(e) => setSmokeOps((prev) => ({ ...prev, generation: e.target.checked }))}
                  className="mt-0.5 rounded border-slate-700 text-lavender-600 focus:ring-0"
                />
                <div>
                  <div className="text-xs font-semibold text-amber-300">2. Text Generation Test (May incur API charge)</div>
                  <div className="text-[11px] text-slate-400">Generates a minimal response (max 10 tokens) to verify standard HTTP completion.</div>
                </div>
              </label>

              <label className="flex items-start gap-3 p-3 rounded-lg bg-slate-950 border border-slate-800/80 cursor-pointer">
                <input
                  type="checkbox"
                  checked={smokeOps.streaming}
                  onChange={(e) => setSmokeOps((prev) => ({ ...prev, streaming: e.target.checked }))}
                  className="mt-0.5 rounded border-slate-700 text-lavender-600 focus:ring-0"
                />
                <div>
                  <div className="text-xs font-semibold text-amber-300">3. SSE Streaming Test (May incur API charge)</div>
                  <div className="text-[11px] text-slate-400">Verifies live Server-Sent Events stream chunking and delta emission with minimal tokens.</div>
                </div>
              </label>
            </div>

            {smokeResult && (
              <div className={`p-4 rounded-xl border text-xs space-y-1.5 ${
                smokeResult.error
                  ? 'bg-rose-500/10 border-rose-500/30 text-rose-300'
                  : 'bg-emerald-500/10 border-emerald-500/30 text-emerald-300'
              }`}>
                {smokeResult.error ? (
                  <div>Error: {smokeResult.error}</div>
                ) : (
                  <>
                    <div className="font-semibold text-white">✓ Smoke Test Completed Successfully</div>
                    {smokeResult.authStatus && <div>• Auth: {smokeResult.authStatus}</div>}
                    {smokeResult.generationStatus && <div>• Generation: {smokeResult.generationStatus} (Tokens: {smokeResult.tokensReported})</div>}
                    {smokeResult.streamingStatus && <div>• Streaming: {smokeResult.streamingStatus}</div>}
                    {smokeResult.sampleResponse && (
                      <div className="text-slate-400 italic">Sample: "{smokeResult.sampleResponse}"</div>
                    )}
                  </>
                )}
              </div>
            )}

            <div className="flex gap-3 pt-2">
              <button
                type="button"
                onClick={() => setSmokeModalCred(null)}
                className="flex-1 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-semibold text-slate-300"
              >
                Close
              </button>
              <button
                type="button"
                disabled={smokeRunning || (!smokeOps.auth && !smokeOps.generation && !smokeOps.streaming)}
                onClick={handleRunSmokeTest}
                className="flex-1 py-2 rounded-lg bg-lavender-600 hover:bg-lavender-500 text-xs font-semibold text-white disabled:opacity-50 flex items-center justify-center gap-2"
              >
                {smokeRunning ? (
                  <>
                    <RefreshCw className="h-3.5 w-3.5 animate-spin" />
                    <span>Running Test...</span>
                  </>
                ) : (
                  <span>Execute Test</span>
                )}
              </button>
            </div>
          </div>
        </div>
      )}
      <div className="space-y-4">
        <div><h4 className="text-sm font-semibold text-slate-100">Choose a provider</h4><p className="text-xs text-slate-500 mt-1">Select one to manually enter its API key.</p></div>
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
          {supportedProviders.map((provider) => {
            const isConnected = credentials.some((c) => c.providerType === provider.id);
            return (
              <div
                key={provider.id}
                className="provider-card p-5 rounded-2xl flex flex-col justify-between space-y-5 transition-all"
              >
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <div className="flex items-center gap-2"><span className="provider-mark">{provider.name.slice(0, 1)}</span><h5 className="font-semibold text-sm text-slate-100">{provider.name}</h5></div>
                    <a
                      href={provider.docUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-slate-500 hover:text-lavender-400"
                    >
                      <ExternalLink className="h-3.5 w-3.5" />
                    </a>
                  </div>
                  <p className="text-xs text-slate-500 line-clamp-2 leading-5 mt-3">{provider.description}</p>
                </div>

                <button
                  onClick={() => handleOpenConnect(provider)}
                  className={`w-full py-2.5 rounded-xl text-xs font-semibold transition-all flex items-center justify-center gap-2 ${
                    isConnected
                      ? 'bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700'
                      : 'bg-lavender-600 hover:bg-lavender-500 text-white shadow-md shadow-lavender-600/20'
                  }`}
                >
                  {isConnected ? 'Add another key' : 'Enter API key'} <ArrowUpRight className="h-3.5 w-3.5" />
                </button>
              </div>
            );
          })}
        </div>
      </div>

      {/* Connect Modal */}
      {modalProvider && (
        <div className="provider-modal-overlay fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="provider-modal w-full max-w-lg p-6 md:p-7 space-y-5">
            <div className="flex items-start gap-3"><div className="provider-mark provider-mark-large">{modalProvider.name.slice(0, 1)}</div><div><h4 className="text-lg font-semibold text-white">Connect {modalProvider.name}</h4><p className="text-xs text-slate-400 mt-1.5">Enter your key below. It will be encrypted for your account before it is saved.</p></div></div>

            <form onSubmit={handleSaveCredential} className="space-y-4">
              <div>
                <label className="provider-modal-label block text-xs font-medium mb-1">Connection label</label>
                <input
                  type="text"
                  value={labelInput}
                  onChange={(e) => setLabelInput(e.target.value)}
                  className="provider-modal-input w-full rounded-lg px-3 py-2 text-sm"
                />
              </div>

              <div>
                  <label htmlFor="provider-api-key" className="provider-modal-label block text-xs font-medium mb-1.5">API key <span className="text-rose-500">*</span></label>
                <div className="relative"><input
                  id="provider-api-key"
                  type={showApiKey ? 'text' : 'password'}
                  required
                  autoComplete="off"
                  value={apiKeyInput}
                  onChange={(e) => setApiKeyInput(e.target.value)}
                  placeholder={`Paste your ${modalProvider.name} key here`}
                  className="provider-modal-input provider-modal-key-input w-full rounded-xl px-3.5 py-3 pr-11 text-sm font-mono outline-none transition"
                /><button type="button" aria-label={showApiKey ? 'Hide API key' : 'Show API key'} onClick={() => setShowApiKey((shown) => !shown)} className="provider-modal-toggle absolute right-2 top-1/2 -translate-y-1/2 p-2">{showApiKey ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}</button></div>
                <p className="provider-modal-note mt-2 text-[11px] flex items-center gap-1.5"><LockKeyhole className="h-3.5 w-3.5" />Your full key is encrypted before it is saved.</p>
              </div>

              <div>
                <label className="provider-modal-label block text-xs font-medium mb-1">Default model</label>
                <input
                  type="text"
                  required
                  value={defaultModelInput}
                  onChange={(e) => setDefaultModelInput(e.target.value)}
                  className="provider-modal-input w-full rounded-lg px-3 py-2 text-sm"
                />
              </div>

              <div className="flex gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => { setModalProvider(null); setApiKeyInput(''); setShowApiKey(false); }}
                  className="provider-modal-cancel flex-1 py-2.5 rounded-xl text-sm font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="provider-modal-save flex-1 py-2.5 rounded-xl text-sm font-semibold flex items-center justify-center gap-2"
                >
                  {isSubmitting ? 'Encrypting & Saving...' : 'Save Encrypted Key'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

// -------------------------------------------------------------
// 5. USAGE & OBSERVABILITY VIEW
// -------------------------------------------------------------
function UsageView() {
  const [stats, setStats] = useState<any>(null);

  useEffect(() => {
    loadUsage();
  }, []);

  const loadUsage = async () => {
    const res = await UsageApi.getStats();
    if (res.success) {
      setStats(res.data);
    }
  };

  return (
    <div className="max-w-5xl mx-auto space-y-6">
      <div>
        <h3 className="text-xl font-bold text-slate-100">Usage & Token Tracking</h3>
        <p className="text-xs text-slate-400">
          Transparent metrics on prompt and completion tokens across your connected AI models.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div className="p-5 rounded-xl border border-slate-800 bg-slate-900/60">
          <span className="text-xs text-slate-400 uppercase font-medium">Total Requests</span>
          <div className="text-2xl font-bold text-white mt-1">{stats?.summary?.totalRequests || 0}</div>
        </div>
        <div className="p-5 rounded-xl border border-slate-800 bg-slate-900/60">
          <span className="text-xs text-slate-400 uppercase font-medium">Prompt Tokens</span>
          <div className="text-2xl font-bold text-white mt-1">
            {stats?.summary?.totalPromptTokens?.toLocaleString() || 0}
          </div>
        </div>
        <div className="p-5 rounded-xl border border-slate-800 bg-slate-900/60">
          <span className="text-xs text-slate-400 uppercase font-medium">Completion Tokens</span>
          <div className="text-2xl font-bold text-white mt-1">
            {stats?.summary?.totalCompletionTokens?.toLocaleString() || 0}
          </div>
        </div>
        <div className="p-5 rounded-xl border border-slate-800 bg-slate-900/60">
          <span className="text-xs text-slate-400 uppercase font-medium">Total Tokens</span>
          <div className="text-2xl font-bold text-lavender-400 mt-1">
            {stats?.summary?.totalTokens?.toLocaleString() || 0}
          </div>
        </div>
      </div>

      {/* Recent Events Table */}
      <div className="p-6 rounded-2xl border border-slate-800 bg-slate-900/40 space-y-4">
        <h4 className="text-sm font-semibold text-slate-200">Recent Generation Events</h4>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs text-slate-300">
            <thead className="text-slate-500 uppercase border-b border-slate-800 text-[10px]">
              <tr>
                <th className="py-2.5">Provider</th>
                <th className="py-2.5">Model</th>
                <th className="py-2.5">Prompt Tokens</th>
                <th className="py-2.5">Completion Tokens</th>
                <th className="py-2.5">Total Tokens</th>
                <th className="py-2.5">Timestamp</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60 font-mono">
              {stats?.recentEvents?.map((evt: any) => (
                <tr key={evt.id} className="hover:bg-slate-800/20">
                  <td className="py-2 text-lavender-400">{evt.provider_type}</td>
                  <td className="py-2 text-slate-200">{evt.model}</td>
                  <td className="py-2">{evt.prompt_tokens}</td>
                  <td className="py-2">{evt.completion_tokens}</td>
                  <td className="py-2 font-semibold text-white">{evt.total_tokens}</td>
                  <td className="py-2 text-slate-500 text-[11px]">{new Date(evt.created_at).toLocaleTimeString()}</td>
                </tr>
              ))}
              {(!stats?.recentEvents || stats.recentEvents.length === 0) && (
                <tr>
                  <td colSpan={6} className="py-4 text-center text-slate-500 font-sans">
                    No generation activity recorded yet.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

// Placeholder Memory View
function MemoryCenterView() {
  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <div>
        <h3 className="text-xl font-bold text-slate-100">Personal Memory Center</h3>
        <p className="text-xs text-slate-400">Review candidate, approved, and archived facts extracted with user consent.</p>
      </div>

      <div className="rounded-xl border border-slate-800 bg-slate-900/40 p-12 text-center space-y-3">
        <Brain className="h-10 w-10 text-slate-600 mx-auto" />
        <h4 className="text-sm font-semibold text-slate-300">No Memories Recorded Yet</h4>
        <p className="text-xs text-slate-500 max-w-sm mx-auto">
          EvolveAI only extracts memories when permitted, verifies them for contradictions, and requires user approval.
        </p>
      </div>
    </div>
  );
}
