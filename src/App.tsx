import React, {useEffect, useMemo, useState} from 'react';
import {
  ArrowDownUp,
  BarChart3,
  Bell,
  Calendar,
  Cloud,
  CloudOff,
  Database,
  Eye,
  EyeOff,
  FileSpreadsheet,
  GripVertical,
  Home,
  Layers,
  Maximize2,
  Menu,
  Minimize2,
  Moon,
  PanelLeftClose,
  PanelLeftOpen,
  PiggyBank,
  Search,
  Settings,
  Sparkles,
  Sun,
  TrendingUp,
  X,
} from 'lucide-react';
import {AIStudioCopilot} from './components/AIStudioCopilot';
import {AnalyticsReportsView} from './components/AnalyticsReportsView';
import {BangladeshWealthView} from './components/BangladeshWealthView';
import {CommandPaletteModal} from './components/CommandPaletteModal';
import {ErrorBoundary} from './components/ErrorBoundary';
import {FranceFinanceView} from './components/FranceFinanceView';
import {FlagBD, FlagFR, GiftWalletLogo} from './components/Illustrations3D';
import {
  ExpensesModuleView,
  GoalsLoansModuleView,
  IncomesModuleView,
  InvestmentsModuleView,
} from './components/ModuleViews';
import {OfflineIndicator} from './components/OfflineIndicator';
import {PWAInstallButton} from './components/PWAInstallButton';
import {RecordModal, RecordModalKind} from './components/RecordModal';
import {ReferenceDualDashboard} from './components/ReferenceDualDashboard';
import {
  CalendarRemindersView,
  DataManagementView,
  ExcelWorkspaceView,
  NotificationsView,
  SettingsView,
} from './components/WorkspaceUtilitiesView';
import {
  DEFAULT_SIDEBAR_ORDER,
  DEFAULT_STUDIO_THEME,
  useWallet,
  WalletProvider,
} from './context/WalletContext';
import {FIREBASE_META} from './firebase';
import {NavSection} from './types/wallet';
import {t} from './utils/i18n';

const NAV_BADGES: Record<NavSection, {icon: React.ReactNode; bg: string}> = {
  dashboard: {
    icon: <Home className="h-4 w-4 text-white" />,
    bg: 'bg-sky-500',
  },
  bangladesh: {
    icon: <FlagBD className="h-3.5 w-5" />,
    bg: 'bg-emerald-700',
  },
  france: {
    icon: <FlagFR className="h-3.5 w-5" />,
    bg: 'bg-blue-700',
  },
  incomes: {
    icon: <TrendingUp className="h-4 w-4 text-white" />,
    bg: 'bg-emerald-500',
  },
  expenses: {
    icon: <ArrowDownUp className="h-4 w-4 text-white" />,
    bg: 'bg-orange-500',
  },
  investments: {
    icon: <Layers className="h-4 w-4 text-white" />,
    bg: 'bg-purple-500',
  },
  goals: {
    icon: <PiggyBank className="h-4 w-4 text-white" />,
    bg: 'bg-amber-500',
  },
  excel: {
    icon: <FileSpreadsheet className="h-4 w-4 text-white" />,
    bg: 'bg-teal-500',
  },
  reports: {
    icon: <BarChart3 className="h-4 w-4 text-white" />,
    bg: 'bg-indigo-500',
  },
  ai: {
    icon: <Sparkles className="h-4 w-4 text-white" />,
    bg: 'bg-cyan-500',
  },
  calendar: {
    icon: <Calendar className="h-4 w-4 text-white" />,
    bg: 'bg-rose-500',
  },
  notifications: {
    icon: <Bell className="h-4 w-4 text-slate-800" />,
    bg: 'bg-white',
  },
  data: {
    icon: <Database className="h-4 w-4 text-white" />,
    bg: 'bg-emerald-600',
  },
  settings: {
    icon: <Settings className="h-4 w-4 text-white" />,
    bg: 'bg-slate-600',
  },
};

const WalletShell: React.FC = () => {
  const {
    authReady,
    user,
    signIn,
    syncState,
    lastSyncedAt,
    syncError,
    activeSection,
    setActiveSection,
    expenses,
    investments,
    notesVault,
    settings,
    updateSettings,
  } = useWallet();

  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileDrawerOpen, setMobileDrawerOpen] = useState(false);
  const [cmdOpen, setCmdOpen] = useState(false);
  const [aiDrawerOpen, setAiDrawerOpen] = useState(false);
  const [dragNavItem, setDragNavItem] = useState<NavSection | null>(null);
  const [modalState, setModalState] = useState<{
    kind: RecordModalKind | null;
    region?: 'FR' | 'BD';
  }>({kind: null});

  const lang = settings.language ?? 'en';
  const theme = settings.studioTheme ?? DEFAULT_STUDIO_THEME;
  const isDark = theme.themeMode === 'dark';

  const sidebarOrder = useMemo(() => {
    const saved = settings.sidebarOrder ?? [];
    const merged: NavSection[] = [];
    const seen = new Set<NavSection>();
    for (const s of saved) {
      if (DEFAULT_SIDEBAR_ORDER.includes(s) && !seen.has(s)) {
        merged.push(s);
        seen.add(s);
      }
    }
    for (const s of DEFAULT_SIDEBAR_ORDER) {
      if (!seen.has(s)) {
        merged.push(s);
        seen.add(s);
      }
    }
    return merged;
  }, [settings.sidebarOrder]);

  const notificationCount = useMemo(() => {
    const unpaidFr = expenses.filter(
      (e) => e.region === 'FR' && (e.paymentStatus === 'Impayé' || e.paymentStatus === 'Partiel'),
    ).length;
    const dueBd = investments.filter((i) => Boolean(i.maturityDate)).length;
    const openNotes = notesVault.filter((n) => !n.completed).length;
    return unpaidFr + dueBd + openNotes;
  }, [expenses, investments, notesVault]);

  // Global keyboard shortcuts: Cmd+K Search, Cmd+J AI Studio, Cmd+B Privacy Blur
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setCmdOpen((v) => !v);
      } else if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'j') {
        e.preventDefault();
        setAiDrawerOpen((v) => !v);
      } else if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'b') {
        e.preventDefault();
        updateSettings({privacyBlur: !settings.privacyBlur});
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [settings.privacyBlur, updateSettings]);

  const openRecordModal = (kind: RecordModalKind, region: 'FR' | 'BD' = 'FR') => {
    setModalState({kind, region});
  };

  const handleDropNav = (targetSec: NavSection) => {
    if (!dragNavItem || dragNavItem === targetSec) {
      setDragNavItem(null);
      return;
    }
    const next = [...sidebarOrder];
    const fromIdx = next.indexOf(dragNavItem);
    const toIdx = next.indexOf(targetSec);
    if (fromIdx === -1 || toIdx === -1) return;
    const [moved] = next.splice(fromIdx, 1);
    next.splice(toIdx, 0, moved);
    setDragNavItem(null);
    updateSettings({sidebarOrder: next}, 'Reordered sidebar navigation');
  };

  if (!authReady) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-gradient-to-br from-emerald-50 via-white to-blue-50 dark:bg-slate-950">
        <div className="flex items-center gap-3 text-sm font-semibold text-slate-600">
          <GiftWalletLogo className="h-9 w-9" />
          <span>Connecting to FR Wallet Cloud...</span>
        </div>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-gradient-to-br from-emerald-50 via-sky-50 to-blue-100 p-6 dark:from-slate-950 dark:to-slate-900">
        <div className="w-full max-w-md rounded-3xl border border-white/80 bg-white/90 p-8 shadow-2xl backdrop-blur-xl dark:border-slate-800 dark:bg-slate-900/90">
          <div className="flex items-center gap-3">
            <GiftWalletLogo className="h-12 w-12" />
            <div>
              <div className="text-xs font-bold text-emerald-700 dark:text-emerald-400">
                FR Wallet Ecosystem · Android APK + Web PWA
              </div>
              <h1 className="font-display text-2xl font-extrabold tracking-tight text-slate-900 dark:text-slate-100">
                FR Wallet
              </h1>
              <div className="text-xs font-medium text-slate-500">Plan · Track · Grow</div>
            </div>
          </div>

          <p className="mt-4 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
            Sign in with the same Google account used on your FR Wallet Android APK to unlock
            real-time two-way Firestore synchronization, dual Bangladesh &amp; France dashboards,
            Excel Mode, and the AI Live Studio.
          </p>

          <div className="mt-5 rounded-xl border border-slate-200 bg-slate-50 p-3.5 text-xs text-slate-600 dark:border-slate-800 dark:bg-slate-950/60 dark:text-slate-400">
            <div>
              Project:{' '}
              <span className="font-mono text-slate-800 dark:text-slate-200">
                {FIREBASE_META.projectId}
              </span>
            </div>
            <div className="mt-1 truncate">
              Database:{' '}
              <span className="font-mono text-slate-800 dark:text-slate-200">
                {FIREBASE_META.databaseId}
              </span>
            </div>
          </div>

          <button
            type="button"
            onClick={signIn}
            className="mt-6 flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-emerald-600 to-blue-600 px-5 py-3 text-sm font-bold text-white shadow-md transition-all hover:opacity-95">
            <span>{t(lang, 'signIn')}</span>
          </button>

          <div className="mt-4">
            <PWAInstallButton />
          </div>
        </div>
        <OfflineIndicator />
      </div>
    );
  }

  const isFranceFocus =
    activeSection === 'france' ||
    (activeSection === 'dashboard' && settings.dashboardViewMode === 'france');

  const sidebarGradientClass = isFranceFocus
    ? 'bg-gradient-to-b from-blue-950 via-blue-900 to-indigo-950'
    : 'bg-gradient-to-b from-emerald-950 via-emerald-800 to-green-900';

  const syncSubtext =
    syncState === 'synced'
      ? lastSyncedAt
        ? lastSyncedAt.toLocaleTimeString([], {hour: '2-digit', minute: '2-digit'})
        : 'Just now'
      : syncState === 'syncing'
        ? 'Syncing...'
        : syncState === 'offline'
          ? 'Offline queue'
          : 'Sync error';

  const syncBadgeLabel =
    syncState === 'synced'
      ? `Synced · ${syncSubtext}`
      : syncSubtext;

  const densityPadding =
    theme.density === 'compact'
      ? 'p-3 lg:p-4'
      : theme.density === 'spacious'
        ? 'p-6 lg:p-8'
        : 'p-4 lg:p-5';

  const renderSidebarNavList = (isMobile = false) => (
    <nav className="flex-1 space-y-1 overflow-y-auto px-2.5 py-3">
      {sidebarOrder.map((sec) => {
        const active = activeSection === sec;
        const badge = NAV_BADGES[sec];
        return (
          <div
            key={sec}
            draggable={!isMobile}
            onDragStart={() => setDragNavItem(sec)}
            onDragOver={(e) => e.preventDefault()}
            onDrop={() => handleDropNav(sec)}
            className="group relative">
            <button
              type="button"
              onClick={() => {
                setActiveSection(sec);
                if (isMobile) setMobileDrawerOpen(false);
              }}
              title={`${t(lang, sec)} (Drag to reorder)`}
              className={`flex w-full items-center justify-between gap-2.5 rounded-xl px-2.5 py-2 text-xs font-semibold transition-all whitespace-nowrap ${
                active
                  ? 'bg-white text-slate-900 shadow-md'
                  : 'text-white/90 hover:bg-white/15 hover:text-white'
              }`}>
              <div className="flex min-w-0 items-center gap-2.5">
                <span
                  className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-lg shadow-xs ${badge.bg}`}>
                  {badge.icon}
                </span>
                {(!sidebarCollapsed || isMobile) && (
                  <span className="truncate">{t(lang, sec)}</span>
                )}
              </div>

              {(!sidebarCollapsed || isMobile) && (
                <div className="flex items-center gap-1 shrink-0">
                  {sec === 'notifications' && notificationCount > 0 && (
                    <span className="flex h-5 min-w-[20px] items-center justify-center rounded-full bg-rose-500 px-1.5 text-[10px] font-bold text-white">
                      {notificationCount}
                    </span>
                  )}
                  {!isMobile && (
                    <GripVertical className="h-3.5 w-3.5 opacity-0 transition-opacity group-hover:opacity-60" />
                  )}
                </div>
              )}
            </button>
          </div>
        );
      })}
    </nav>
  );

  return (
    <div className="min-h-screen bg-gradient-to-br from-emerald-50/70 via-sky-50/60 to-blue-50/80 text-slate-900 dark:from-slate-950 dark:via-slate-950 dark:to-slate-900 dark:text-slate-100">
      <div className="flex min-h-screen">
        {/* Desktop Vibrant Reference Sidebar (Draggable Items) */}
        {!theme.distractionFree && (
          <aside
            className={`hidden lg:flex lg:flex-col lg:sticky lg:top-0 lg:h-screen text-white shadow-2xl transition-all ${sidebarGradientClass} ${
              sidebarCollapsed ? 'lg:w-[78px]' : 'lg:w-[258px]'
            }`}>
            {/* Gift Box Logo Header */}
            <div className="flex items-center justify-between border-b border-white/15 px-3.5 py-3.5">
              {!sidebarCollapsed && (
                <div className="flex items-center gap-2.5 min-w-0">
                  <GiftWalletLogo className="h-10 w-10 shrink-0 drop-shadow-md" />
                  <div className="min-w-0">
                    <div className="truncate font-display text-lg font-extrabold tracking-tight text-white">
                      FR Wallet
                    </div>
                    <div className="truncate text-[10px] font-medium text-emerald-100/90">
                      Plan · Track · Grow
                    </div>
                  </div>
                </div>
              )}
              <button
                type="button"
                onClick={() => setSidebarCollapsed((v) => !v)}
                aria-label="Toggle sidebar"
                className="rounded-lg p-1.5 text-white/80 hover:bg-white/15 hover:text-white">
                {sidebarCollapsed ? (
                  <PanelLeftOpen className="h-4 w-4" />
                ) : (
                  <PanelLeftClose className="h-4 w-4" />
                )}
              </button>
            </div>

            {renderSidebarNavList(false)}

            {/* Bottom Sync Status Card & Brand Slogan */}
            {!sidebarCollapsed && (
              <div className="space-y-2.5 border-t border-white/15 p-3">
                <div
                  title={syncError || syncBadgeLabel}
                  className={`flex items-center gap-2.5 rounded-2xl px-3 py-2.5 shadow-md ${
                    syncState === 'error'
                      ? 'bg-rose-600'
                      : syncState === 'offline'
                        ? 'bg-amber-600'
                        : 'bg-gradient-to-r from-emerald-500 to-green-500'
                  }`}>
                  <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-white/20">
                    {syncState === 'offline' ? (
                      <CloudOff className="h-4 w-4 text-white" />
                    ) : (
                      <Cloud className="h-4 w-4 text-white" />
                    )}
                  </span>
                  <div className="min-w-0">
                    <div className="text-xs font-bold text-white">Sync Status</div>
                    <div className="truncate text-[11px] font-medium text-emerald-50">
                      {syncSubtext}
                    </div>
                  </div>
                </div>

                <PWAInstallButton />

                <p className="px-1 text-center text-[11px] font-semibold leading-snug text-white/90">
                  Your Financial Partner for a Better Tomorrow 💚
                </p>
              </div>
            )}
          </aside>
        )}

        {/* Mobile Drawer Navigation */}
        {mobileDrawerOpen && (
          <div
            className="fixed inset-0 z-50 flex bg-slate-950/50 backdrop-blur-xs lg:hidden"
            onClick={() => setMobileDrawerOpen(false)}>
            <aside
              className={`flex h-full w-72 flex-col text-white shadow-2xl ${sidebarGradientClass}`}
              onClick={(e) => e.stopPropagation()}>
              <div className="flex items-center justify-between border-b border-white/15 px-4 py-3.5">
                <div className="flex items-center gap-2.5">
                  <GiftWalletLogo className="h-9 w-9" />
                  <div>
                    <div className="font-display text-base font-extrabold">FR Wallet</div>
                    <div className="text-[10px] text-white/80">Plan · Track · Grow</div>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setMobileDrawerOpen(false)}
                  className="rounded-lg p-1.5 text-white/80 hover:bg-white/15">
                  <X className="h-4 w-4" />
                </button>
              </div>

              {renderSidebarNavList(true)}

              <div className="space-y-2 border-t border-white/15 p-3">
                <PWAInstallButton />
                <div className="text-center text-[11px] text-white/85">
                  Your Financial Partner for a Better Tomorrow 💚
                </div>
              </div>
            </aside>
          </div>
        )}

        {/* Main Viewport */}
        <div className="flex min-w-0 flex-1 flex-col">
          {/* Sticky MacBook Command Top Bar */}
          <header className="sticky top-0 z-30 flex h-14 items-center justify-between gap-4 border-b border-white/70 bg-white/80 px-4 backdrop-blur-xl lg:h-15 lg:px-6 dark:border-slate-800 dark:bg-slate-900/80">
            <div className="flex min-w-0 items-center gap-3">
              <button
                type="button"
                onClick={() => setMobileDrawerOpen(true)}
                aria-label="Open menu"
                className="rounded-lg p-2 text-slate-600 hover:bg-slate-100 lg:hidden dark:text-slate-300">
                <Menu className="h-5 w-5" />
              </button>
              <span className="truncate font-display text-sm font-bold text-slate-900 dark:text-slate-100">
                FR Wallet / {t(lang, activeSection)}
              </span>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              {/* Quick Search Trigger */}
              <button
                type="button"
                onClick={() => setCmdOpen(true)}
                className="hidden sm:inline-flex h-9 items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3 text-xs text-slate-500 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 whitespace-nowrap shrink-0">
                <Search className="h-3.5 w-3.5" />
                <span>Quick Search</span>
                <kbd className="rounded bg-white px-1.5 py-0.5 font-mono text-[10px] text-slate-500 dark:bg-slate-900">
                  ⌘K
                </kbd>
              </button>

              {/* Real Sync Status Pill */}
              <div
                title={syncError || syncBadgeLabel}
                className={`inline-flex h-9 items-center gap-1.5 rounded-xl border px-2.5 text-xs font-medium whitespace-nowrap shrink-0 ${
                  syncState === 'error'
                    ? 'border-rose-300 bg-rose-50 text-rose-700 dark:border-rose-800 dark:bg-rose-950/60 dark:text-rose-200'
                    : syncState === 'offline'
                      ? 'border-amber-300 bg-amber-50 text-amber-800 dark:border-amber-800 dark:bg-amber-950/60 dark:text-amber-200'
                      : 'border-emerald-200 bg-emerald-50/70 text-emerald-800 dark:border-emerald-800 dark:bg-emerald-950/50 dark:text-emerald-200'
                }`}>
                {syncState === 'offline' ? (
                  <CloudOff className="h-3.5 w-3.5 text-amber-600" />
                ) : (
                  <Cloud className="h-3.5 w-3.5 text-emerald-600" />
                )}
                <span className="hidden md:inline tabular-nums">{syncBadgeLabel}</span>
              </div>

              {/* Privacy Blur */}
              <button
                type="button"
                onClick={() => updateSettings({privacyBlur: !settings.privacyBlur})}
                aria-label="Toggle privacy blur"
                className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200">
                {settings.privacyBlur ? (
                  <EyeOff className="h-4 w-4 text-blue-600" />
                ) : (
                  <Eye className="h-4 w-4" />
                )}
              </button>

              {/* Theme Switch */}
              <button
                type="button"
                onClick={() =>
                  updateSettings({
                    studioTheme: {
                      ...theme,
                      themeMode: isDark ? 'light' : 'dark',
                    },
                  })
                }
                aria-label="Toggle dark mode"
                className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200">
                {isDark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
              </button>

              {/* Distraction-Free Fullscreen */}
              <button
                type="button"
                onClick={() =>
                  updateSettings({
                    studioTheme: {
                      ...theme,
                      distractionFree: !theme.distractionFree,
                    },
                  })
                }
                aria-label="Toggle distraction-free workspace"
                className="hidden lg:inline-flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200">
                {theme.distractionFree ? (
                  <Minimize2 className="h-4 w-4" />
                ) : (
                  <Maximize2 className="h-4 w-4" />
                )}
              </button>

              {/* AI Studio Copilot Button */}
              <button
                type="button"
                onClick={() => setAiDrawerOpen(true)}
                className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 px-3.5 text-xs font-bold text-white shadow-xs hover:opacity-95 whitespace-nowrap shrink-0">
                <Sparkles className="h-3.5 w-3.5" />
                <span>AI Studio</span>
              </button>
            </div>
          </header>

          {syncError && (
            <div className="border-b border-rose-200 bg-rose-50 px-6 py-2 text-xs text-rose-800 dark:border-rose-900 dark:bg-rose-950/60 dark:text-rose-200">
              Firestore Sync Notice: {syncError}
            </div>
          )}

          {/* Main Active View */}
          <main className={`mx-auto w-full max-w-[1520px] flex-1 pb-20 lg:pb-10 ${densityPadding}`}>
            {activeSection === 'dashboard' && (
              <ReferenceDualDashboard
                onOpenRecordModal={openRecordModal}
                onOpenAI={() => setAiDrawerOpen(true)}
              />
            )}
            {activeSection === 'france' && (
              <FranceFinanceView onOpenRecordModal={openRecordModal} />
            )}
            {activeSection === 'bangladesh' && (
              <BangladeshWealthView onOpenRecordModal={openRecordModal} />
            )}
            {activeSection === 'incomes' && (
              <IncomesModuleView onOpenRecordModal={openRecordModal} />
            )}
            {activeSection === 'expenses' && (
              <ExpensesModuleView onOpenRecordModal={openRecordModal} />
            )}
            {activeSection === 'investments' && (
              <InvestmentsModuleView onOpenRecordModal={openRecordModal} />
            )}
            {activeSection === 'goals' && (
              <GoalsLoansModuleView onOpenRecordModal={openRecordModal} />
            )}
            {activeSection === 'excel' && (
              <ExcelWorkspaceView onOpenRecordModal={openRecordModal} />
            )}
            {activeSection === 'reports' && <AnalyticsReportsView />}
            {activeSection === 'ai' && <AIStudioCopilot embedded />}
            {activeSection === 'calendar' && <CalendarRemindersView />}
            {activeSection === 'notifications' && <NotificationsView />}
            {activeSection === 'data' && <DataManagementView />}
            {activeSection === 'settings' && <SettingsView />}
          </main>
        </div>
      </div>

      {/* Mobile Bottom Tab Bar */}
      <nav className="fixed bottom-0 left-0 right-0 z-40 grid h-14 grid-cols-5 border-t border-slate-200 bg-white/95 backdrop-blur-md lg:hidden dark:border-slate-800 dark:bg-slate-900/95">
        {(
          [
            ['dashboard', 'Home'],
            ['bangladesh', 'BD'],
            ['france', 'France'],
            ['excel', 'Excel'],
            ['ai', 'AI'],
          ] as const
        ).map(([sec, lbl]) => {
          const active = activeSection === sec;
          return (
            <button
              key={sec}
              type="button"
              onClick={() => setActiveSection(sec)}
              className={`flex flex-col items-center justify-center gap-0.5 text-[10px] font-semibold ${
                active ? 'text-emerald-600' : 'text-slate-500 dark:text-slate-400'
              }`}>
              <span className="scale-90">{NAV_BADGES[sec].icon}</span>
              <span>{lbl}</span>
            </button>
          );
        })}
      </nav>

      <CommandPaletteModal
        open={cmdOpen}
        onClose={() => setCmdOpen(false)}
        onOpenAI={() => setAiDrawerOpen(true)}
        onQuickAdd={(k) => openRecordModal(k, 'FR')}
      />

      <AIStudioCopilot open={aiDrawerOpen} onClose={() => setAiDrawerOpen(false)} />

      <RecordModal
        kind={modalState.kind}
        defaultRegion={modalState.region}
        onClose={() => setModalState({kind: null})}
      />

      <OfflineIndicator />
    </div>
  );
};

export default function App() {
  return (
    <ErrorBoundary>
      <WalletProvider>
        <WalletShell />
      </WalletProvider>
    </ErrorBoundary>
  );
}
