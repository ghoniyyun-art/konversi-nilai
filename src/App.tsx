import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  BookCopy,
  BookOpen,
  BookOpenCheck,
  CalendarDays,
  CalendarRange,
  ClipboardCheck,
  ClipboardList,
  GitBranch,
  HeartHandshake,
  LayoutDashboard,
  LogOut,
  Menu,
  Moon,
  NotebookPen,
  Settings2,
  Sun,
  X,
} from 'lucide-react';
import { AuthScreen } from './components/AuthScreen';
import { MasterAndProfileView } from './components/MasterAndProfileView';
import { KbcReferenceView } from './components/KbcReferenceView';
import { CalendarView } from './components/CalendarView';
import { ProtaView } from './components/ProtaView';
import { PromesView } from './components/PromesView';
import { AtpView } from './components/AtpView';
import { ModuleEditorView } from './components/ModuleEditorView';
import { MaterialsAndLkpdView } from './components/MaterialsAndLkpdView';
import { AssessmentsView } from './components/AssessmentsView';
import { ClassNotesView } from './components/ClassNotesView';
import { DashboardAndLibraryView, type AppNavRoute } from './components/DashboardAndLibraryView';
import { Button } from './components/ui';
import { api, getAuthToken, setAuthToken } from './lib/api';
import {
  DEFAULT_KBC_REFERENCE,
  type AssessmentDoc,
  type AtpDoc,
  type AtpRow,
  type CalendarDoc,
  type CapaianPembelajaran,
  type ClassNotesDoc,
  type KbcReferenceData,
  type MaterialDoc,
  type PromesDoc,
  type ProtaDoc,
  type Subject,
  type TeacherProfile,
  type TeachingModule,
  type User,
} from './types/sipar';

type NavKey = AppNavRoute;

const NAV_ITEMS: Array<{ key: NavKey; label: string; stepNo?: string; icon: React.ComponentType<{ className?: string }> }> = [
  { key: 'dashboard', label: 'Dashboard & Pustaka', icon: LayoutDashboard },
  { key: 'master', label: 'Profil & Data Master', stepNo: '01', icon: Settings2 },
  { key: 'kalender', label: 'Kalender & Minggu Efektif', stepNo: '02', icon: CalendarDays },
  { key: 'prota', label: 'Program Tahunan (Prota)', stepNo: '03', icon: ClipboardList },
  { key: 'promes', label: 'Program Semester (Promes)', stepNo: '04', icon: CalendarRange },
  { key: 'atp', label: 'ATP / Silabus', stepNo: '05', icon: GitBranch },
  { key: 'modul', label: 'Modul Ajar KBC', stepNo: '06', icon: BookOpen },
  { key: 'bahan_lkpd', label: 'Bahan Ajar, LKPD & Media', stepNo: '07', icon: BookCopy },
  { key: 'penilaian', label: 'Instrumen Penilaian', stepNo: '08', icon: ClipboardCheck },
  { key: 'catatan_kelas', label: 'Catatan Kelas & Nilai', stepNo: '09', icon: NotebookPen },
  { key: 'kbc_ref', label: 'Referensi KBC (Admin)', icon: HeartHandshake },
];

export default function App() {
  const [user, setUser] = useState<User | null>(null);
  const [activeNav, setActiveNav] = useState<NavKey>('master');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [darkMode, setDarkMode] = useState(false);
  const [loadingWorkspace, setLoadingWorkspace] = useState(false);

  // Domain State
  const [profiles, setProfiles] = useState<TeacherProfile[]>([]);
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [cpItems, setCpItems] = useState<CapaianPembelajaran[]>([]);
  const [kbcRef, setKbcRef] = useState<KbcReferenceData>(DEFAULT_KBC_REFERENCE);
  const [calendars, setCalendars] = useState<CalendarDoc[]>([]);
  const [protaDocs, setProtaDocs] = useState<ProtaDoc[]>([]);
  const [promesDocs, setPromesDocs] = useState<PromesDoc[]>([]);
  const [atpDocs, setAtpDocs] = useState<AtpDoc[]>([]);
  const [modules, setModules] = useState<TeachingModule[]>([]);
  const [materials, setMaterials] = useState<MaterialDoc[]>([]);
  const [assessments, setAssessments] = useState<AssessmentDoc[]>([]);
  const [classNotes, setClassNotes] = useState<ClassNotesDoc[]>([]);

  // Active wizard selections
  const [selectedCalendarId, setSelectedCalendarId] = useState<string | null>(null);
  const [selectedProtaId, setSelectedProtaId] = useState<string | null>(null);
  const [selectedAtpId, setSelectedAtpId] = useState<string | null>(null);
  const [moduleSeed, setModuleSeed] = useState<{ atp: AtpDoc; row: AtpRow } | null>(null);

  useEffect(() => {
    document.documentElement.classList.toggle('dark', darkMode);
  }, [darkMode]);

  const activeProfile = useMemo(
    () => profiles.find((p) => p.isActive) || profiles[0],
    [profiles]
  );

  const refreshProfiles = useCallback(async () => {
    const res = await api.getProfiles();
    setProfiles(res.profiles);
  }, []);

  const refreshSubjects = useCallback(async () => {
    const res = await api.getSubjects();
    setSubjects(res.subjects);
  }, []);

  const refreshCp = useCallback(async () => {
    const res = await api.getCp();
    setCpItems(res.items);
  }, []);

  const refreshCalendars = useCallback(async () => {
    const res = await api.getCalendars();
    setCalendars(res.calendars);
    if (res.calendars.length > 0 && !selectedCalendarId) {
      setSelectedCalendarId(res.calendars[0].id);
    }
  }, [selectedCalendarId]);

  const refreshProta = useCallback(async () => {
    const res = await api.getProta();
    setProtaDocs(res.items);
    if (res.items.length > 0 && !selectedProtaId) {
      setSelectedProtaId(res.items[0].id);
    }
  }, [selectedProtaId]);

  const refreshPromes = useCallback(async () => {
    const res = await api.getPromes();
    setPromesDocs(res.items);
  }, []);

  const refreshAtp = useCallback(async () => {
    const res = await api.getAtp();
    setAtpDocs(res.items);
    if (res.items.length > 0 && !selectedAtpId) {
      setSelectedAtpId(res.items[0].id);
    }
  }, [selectedAtpId]);

  const refreshModules = useCallback(async () => {
    const res = await api.getModules();
    setModules(res.items);
  }, []);

  const refreshMaterials = useCallback(async () => {
    const res = await api.getMaterials();
    setMaterials(res.items);
  }, []);

  const refreshAssessments = useCallback(async () => {
    const res = await api.getAssessments();
    setAssessments(res.items);
  }, []);

  const refreshClassNotes = useCallback(async () => {
    const res = await api.getClassNotes();
    setClassNotes(res.items);
  }, []);

  const hydrateAll = useCallback(async () => {
    setLoadingWorkspace(true);
    try {
      const [pRes, sRes, cpRes, kbcRes, calRes, prRes, pmRes, atpRes, modRes, matRes, assRes, cnRes] = await Promise.all([
        api.getProfiles(),
        api.getSubjects(),
        api.getCp(),
        api.getKbcReference(),
        api.getCalendars(),
        api.getProta(),
        api.getPromes(),
        api.getAtp(),
        api.getModules(),
        api.getMaterials(),
        api.getAssessments(),
        api.getClassNotes(),
      ]);
      setProfiles(pRes.profiles);
      setSubjects(sRes.subjects);
      setCpItems(cpRes.items);
      setKbcRef(kbcRes.reference);
      setCalendars(calRes.calendars);
      setProtaDocs(prRes.items);
      setPromesDocs(pmRes.items);
      setAtpDocs(atpRes.items);
      setModules(modRes.items);
      setMaterials(matRes.items);
      setAssessments(assRes.items);
      setClassNotes(cnRes.items);
      if (calRes.calendars[0]) setSelectedCalendarId(calRes.calendars[0].id);
      if (prRes.items[0]) setSelectedProtaId(prRes.items[0].id);
      if (atpRes.items[0]) setSelectedAtpId(atpRes.items[0].id);
    } finally {
      setLoadingWorkspace(false);
    }
  }, []);

  const handleAuthSuccess = async (loggedInUser: User) => {
    setUser(loggedInUser);
    await hydrateAll();
  };

  useEffect(() => {
    let active = true;
    const token = getAuthToken();
    if (!token) return;
    api
      .me()
      .then(async (res) => {
        if (!active) return;
        setUser(res.user);
        await hydrateAll();
      })
      .catch(() => {
        if (!active) return;
        setAuthToken(null);
      });
    return () => {
      active = false;
    };
  }, [hydrateAll]);

  const handleLogout = () => {
    setAuthToken(null);
    setUser(null);
    setProfiles([]);
    setCalendars([]);
    setProtaDocs([]);
    setPromesDocs([]);
    setAtpDocs([]);
    setModules([]);
    setMaterials([]);
    setAssessments([]);
    setClassNotes([]);
  };

  if (!user) {
    return <AuthScreen onSuccess={handleAuthSuccess} />;
  }

  const activeNavMeta = NAV_ITEMS.find((n) => n.key === activeNav);

  const SidebarContent = (
    <div className="flex flex-col h-full">
      <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-lg bg-emerald-700 flex items-center justify-center text-amber-300 shrink-0">
            <BookOpenCheck className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <div className="text-sm font-bold text-slate-900 dark:text-white truncate">SIPAR MI AL FIRDAUS</div>
            <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate">Perangkat Ajar KBC</div>
          </div>
        </div>
        <button
          type="button"
          onClick={() => setMobileMenuOpen(false)}
          className="lg:hidden p-1.5 text-slate-500 hover:text-slate-800 dark:hover:text-white cursor-pointer"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      {/* Active Teaching Profile Switcher */}
      <div className="px-4 py-3 border-b border-slate-200 dark:border-slate-800">
        <div className="text-[11px] font-medium text-slate-500 dark:text-slate-400 mb-1">Profil Mengajar Aktif</div>
        <select
          aria-label="Pilih profil mengajar aktif"
          value={activeProfile?.id ?? ''}
          onChange={async (e) => {
            if (!e.target.value) return;
            await api.activateProfile(e.target.value);
            await refreshProfiles();
          }}
          className="w-full h-9 px-2.5 rounded-lg text-xs font-medium bg-emerald-50/70 dark:bg-emerald-950/40 text-emerald-950 dark:text-emerald-200 border border-emerald-200 dark:border-emerald-800 focus:outline-none"
        >
          {profiles.map((p) => (
            <option key={p.id} value={p.id}>
              {p.madrasah} ({p.jenjang} · {p.academicYear})
            </option>
          ))}
        </select>
      </div>

      {/* Navigation Links */}
      <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-1">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const isActive = activeNav === item.key;
          return (
            <button
              key={item.key}
              type="button"
              onClick={() => {
                setActiveNav(item.key);
                setMobileMenuOpen(false);
              }}
              className={`w-full flex items-center gap-2.5 px-3 py-2.5 rounded-lg text-xs font-medium text-left transition-colors cursor-pointer ${
                isActive
                  ? 'bg-emerald-700 text-white'
                  : 'text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800/70'
              }`}
            >
              <Icon className="w-4 h-4 shrink-0" />
              <span className="flex-1 truncate">
                {item.stepNo ? `${item.stepNo}. ` : ''}
                {item.label}
              </span>
            </button>
          );
        })}
      </nav>

      <div className="p-4 border-t border-slate-200 dark:border-slate-800 text-xs text-slate-500 dark:text-slate-400">
        <div className="font-medium text-slate-800 dark:text-slate-200 truncate">{user.name}</div>
        <div className="truncate">{user.email}</div>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 flex">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:block w-64 shrink-0 bg-white dark:bg-slate-900 border-r border-slate-200 dark:border-slate-800 sticky top-0 h-screen">
        {SidebarContent}
      </aside>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div className="fixed inset-0 bg-slate-950/50" onClick={() => setMobileMenuOpen(false)} />
          <aside className="relative w-72 max-w-[85vw] bg-white dark:bg-slate-900 h-full z-10 shadow-xl">
            {SidebarContent}
          </aside>
        </div>
      )}

      {/* Main Content */}
      <div className="flex-1 min-w-0 flex flex-col">
        <header className="sticky top-0 z-30 h-14 px-4 sm:px-6 bg-white/95 dark:bg-slate-900/95 backdrop-blur border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              className="lg:hidden p-2 -ml-2 rounded-lg text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800 cursor-pointer"
              aria-label="Buka menu"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 truncate">
              <span className="font-semibold text-slate-900 dark:text-white">
                {activeProfile?.madrasah || 'Madrasah'}
              </span>
              <span className="mx-1.5" aria-hidden="true">/</span>
              <span>{activeNavMeta?.label}</span>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setDarkMode((d) => !d)}
              aria-label="Ganti mode tampilan"
            >
              {darkMode ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
              <span className="hidden sm:inline">{darkMode ? 'Terang' : 'Gelap'}</span>
            </Button>
            <Button variant="outline" size="sm" onClick={handleLogout}>
              <LogOut className="w-4 h-4" />
              <span className="hidden sm:inline">Keluar</span>
            </Button>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto">
          {loadingWorkspace ? (
            <div className="space-y-4">
              <div className="h-10 w-72 bg-slate-200 dark:bg-slate-800 rounded-lg animate-pulse" />
              <div className="h-64 w-full bg-slate-200 dark:bg-slate-800 rounded-xl animate-pulse" />
            </div>
          ) : (
            <>
              {activeNav === 'master' && (
                <MasterAndProfileView
                  profiles={profiles}
                  activeProfile={activeProfile}
                  subjects={subjects}
                  cpItems={cpItems}
                  onRefreshProfiles={refreshProfiles}
                  onRefreshSubjects={refreshSubjects}
                  onRefreshCp={refreshCp}
                  onNextStep={() => setActiveNav('kalender')}
                />
              )}

              {activeNav === 'kalender' && (
                <CalendarView
                  activeProfile={activeProfile}
                  calendars={calendars}
                  selectedCalendarId={selectedCalendarId}
                  onSelectCalendar={setSelectedCalendarId}
                  onRefreshCalendars={refreshCalendars}
                  onNextStep={() => setActiveNav('prota')}
                />
              )}

              {activeNav === 'prota' && (
                <ProtaView
                  activeProfile={activeProfile}
                  subjects={subjects}
                  cpItems={cpItems}
                  kbcRef={kbcRef}
                  calendars={calendars}
                  selectedCalendarId={selectedCalendarId}
                  protaDocs={protaDocs}
                  selectedProtaId={selectedProtaId}
                  onSelectProta={setSelectedProtaId}
                  onRefreshProta={refreshProta}
                  onNextStep={() => setActiveNav('promes')}
                />
              )}

              {activeNav === 'promes' && (
                <PromesView
                  activeProfile={activeProfile}
                  calendars={calendars}
                  selectedCalendarId={selectedCalendarId}
                  protaDocs={protaDocs}
                  selectedProtaId={selectedProtaId}
                  promesDocs={promesDocs}
                  onRefreshPromes={refreshPromes}
                  onNextStep={() => setActiveNav('atp')}
                />
              )}

              {activeNav === 'atp' && (
                <AtpView
                  activeProfile={activeProfile}
                  subjects={subjects}
                  cpItems={cpItems}
                  kbcRef={kbcRef}
                  protaDocs={protaDocs}
                  selectedProtaId={selectedProtaId}
                  atpDocs={atpDocs}
                  selectedAtpId={selectedAtpId}
                  onSelectAtp={setSelectedAtpId}
                  onRefreshAtp={refreshAtp}
                  onCreateModuleFromRow={(atp, row) => {
                    setModuleSeed({ atp, row });
                    setActiveNav('modul');
                  }}
                />
              )}

              {activeNav === 'modul' && (
                <ModuleEditorView
                  activeProfile={activeProfile}
                  subjects={subjects}
                  kbcRef={kbcRef}
                  protaDocs={protaDocs}
                  atpDocs={atpDocs}
                  modules={modules}
                  seedFromAtp={moduleSeed}
                  onClearSeed={() => setModuleSeed(null)}
                  onRefreshModules={refreshModules}
                />
              )}

              {activeNav === 'dashboard' && (
                <DashboardAndLibraryView
                  activeProfile={activeProfile}
                  subjects={subjects}
                  calendars={calendars}
                  protaDocs={protaDocs}
                  promesDocs={promesDocs}
                  atpDocs={atpDocs}
                  modules={modules}
                  materials={materials}
                  assessments={assessments}
                  classNotes={classNotes}
                  onNavigate={setActiveNav}
                  onRefreshAll={hydrateAll}
                />
              )}

              {activeNav === 'kbc_ref' && (
                <KbcReferenceView
                  reference={kbcRef}
                  onUpdated={(updated) => setKbcRef(updated)}
                />
              )}

              {activeNav === 'bahan_lkpd' && (
                <MaterialsAndLkpdView
                  activeProfile={activeProfile}
                  subjects={subjects}
                  kbcRef={kbcRef}
                  modules={modules}
                  materials={materials}
                  onRefreshMaterials={refreshMaterials}
                  onNextStep={() => setActiveNav('penilaian')}
                />
              )}

              {activeNav === 'penilaian' && (
                <AssessmentsView
                  activeProfile={activeProfile}
                  subjects={subjects}
                  kbcRef={kbcRef}
                  modules={modules}
                  assessments={assessments}
                  onRefreshAssessments={refreshAssessments}
                  onNextStep={() => setActiveNav('catatan_kelas')}
                />
              )}

              {activeNav === 'catatan_kelas' && (
                <ClassNotesView
                  activeProfile={activeProfile}
                  subjects={subjects}
                  classNotes={classNotes}
                  onRefreshClassNotes={refreshClassNotes}
                  onNextStep={() => setActiveNav('dashboard')}
                />
              )}
            </>
          )}
        </main>
      </div>
    </div>
  );
}
