import React, {createContext, useCallback, useContext, useEffect, useMemo, useRef, useState} from 'react';
import {onAuthStateChanged, User} from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  writeBatch,
} from 'firebase/firestore';
import {
  auth,
  db,
  handleFirestoreError,
  OperationType,
  signInWithGoogle,
  signOutAccount,
} from '../firebase';
import {
  AppSettingsRecord,
  AuditLogRecord,
  BankAccountRecord,
  CardCustomSettings,
  CardExcelConfig,
  CustomTableRecord,
  DashboardLayoutPreset,
  ExpenseRecord,
  GoalRecord,
  IncomeRecord,
  InvestmentRecord,
  LoanRecord,
  MonthlyBudgetRecord,
  NavSection,
  NoteVaultRecord,
  RemittanceRecord,
  StudioThemeConfig,
} from '../types/wallet';

export const DEFAULT_STUDIO_THEME: StudioThemeConfig = {
  themeMode: 'light',
  accentColor: '#2563eb',
  glassBlur: 'medium',
  density: 'comfortable',
  fontSize: 'base',
  gridColumns: 3,
  cardGradient: 'none',
  distractionFree: false,
};

export const DEFAULT_SIDEBAR_ORDER: NavSection[] = [
  'dashboard',
  'france',
  'bangladesh',
  'incomes',
  'expenses',
  'investments',
  'goals',
  'excel',
  'reports',
  'ai',
  'calendar',
  'notifications',
  'data',
  'settings',
];

export const DEFAULT_BD_REF_ORDER = [
  'bd_ref_balance',
  'bd_ref_categories',
  'bd_ref_goal',
  'bd_ref_events',
  'bd_ref_transactions',
  'bd_ref_tiger_ai',
  'bd_ref_actions',
];

export const DEFAULT_FR_REF_ORDER = [
  'fr_ref_balance',
  'fr_ref_categories',
  'fr_ref_goal',
  'fr_ref_events',
  'fr_ref_transactions',
  'fr_ref_robot_ai',
  'fr_ref_actions',
];

export const DEFAULT_SETTINGS: AppSettingsRecord = {
  eurToBdtRate: 132.5,
  usdToBdtRate: 121.0,
  hiddenDashboardCardIds: [],
  franceCardOrder: DEFAULT_FR_REF_ORDER,
  bangladeshCardOrder: DEFAULT_BD_REF_ORDER,
  homeCardOrder: [
    'home_net_worth',
    'home_cashflow',
    'home_recent_tx',
    'home_goals_summary',
    'home_bills_upcoming',
  ],
  sidebarOrder: DEFAULT_SIDEBAR_ORDER,
  pinnedCards: [],
  bookmarks: [],
  language: 'en',
  privacyBlur: false,
  studioTheme: DEFAULT_STUDIO_THEME,
  cardConfigs: {},
  cardCustomizations: {},
  customWidgets: [],
  savedLayouts: [],
  activeLayoutId: 'default_reference',
  dashboardViewMode: 'dual',
};

export type SyncState = 'synced' | 'syncing' | 'offline' | 'error' | 'signed-out';

interface WalletContextValue {
  authReady: boolean;
  user: User | null;
  signIn: () => Promise<void>;
  signOut: () => Promise<void>;
  syncState: SyncState;
  lastSyncedAt: Date | null;
  syncError: string | null;
  activeSection: NavSection;
  setActiveSection: (s: NavSection) => void;
  recentSections: NavSection[];
  incomes: IncomeRecord[];
  expenses: ExpenseRecord[];
  investments: InvestmentRecord[];
  remittances: RemittanceRecord[];
  bankAccounts: BankAccountRecord[];
  loans: LoanRecord[];
  goals: GoalRecord[];
  monthlyBudgets: MonthlyBudgetRecord[];
  customTables: CustomTableRecord[];
  notesVault: NoteVaultRecord[];
  auditLogs: AuditLogRecord[];
  settings: AppSettingsRecord;
  upsertRecord: (
    colName:
      | 'incomes'
      | 'expenses'
      | 'investments'
      | 'remittances'
      | 'bank_accounts'
      | 'loans'
      | 'goals'
      | 'monthly_budgets'
      | 'custom_tables'
      | 'notes_vault',
    record: Record<string, unknown>,
    docId?: string,
    auditDetail?: string,
  ) => Promise<string>;
  bulkUpsertRecords: (
    colName:
      | 'incomes'
      | 'expenses'
      | 'investments'
      | 'remittances'
      | 'bank_accounts'
      | 'loans'
      | 'goals'
      | 'monthly_budgets',
    records: Record<string, unknown>[],
  ) => Promise<{inserted: number; skippedDuplicates: number}>;
  deleteRecord: (
    colName:
      | 'incomes'
      | 'expenses'
      | 'investments'
      | 'remittances'
      | 'bank_accounts'
      | 'loans'
      | 'goals'
      | 'monthly_budgets'
      | 'custom_tables'
      | 'notes_vault',
    docId: string,
    label?: string,
  ) => Promise<void>;
  updateSettings: (
    patch: Partial<AppSettingsRecord>,
    auditDetail?: string,
  ) => Promise<void>;
  updateCardConfig: (cardId: string, patch: Partial<CardExcelConfig>) => Promise<void>;
  updateCardCustomization: (cardId: string, patch: Partial<CardCustomSettings> | null) => Promise<void>;
  restoreDefaultLayout: () => Promise<void>;
  saveNamedLayout: (name: string) => Promise<void>;
  loadNamedLayout: (layoutId: string) => Promise<void>;
  restoreFullBackup: (payload: Record<string, unknown[]>) => Promise<number>;
}

const WalletContext = createContext<WalletContextValue | null>(null);

function normalizeMonthTag(dateStr?: unknown, fallbackMonth?: unknown): string {
  if (typeof fallbackMonth === 'string' && /^\d{4}-\d{2}$/.test(fallbackMonth)) {
    return fallbackMonth;
  }
  if (typeof dateStr === 'string' && /^\d{4}-\d{2}/.test(dateStr)) {
    return dateStr.slice(0, 7);
  }
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
}

function stripUndefined<T extends Record<string, unknown>>(obj: T): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(obj)) {
    if (v !== undefined) {
      out[k] = v;
    }
  }
  return out;
}

export const WalletProvider: React.FC<{children: React.ReactNode}> = ({children}) => {
  const [authReady, setAuthReady] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [syncState, setSyncState] = useState<SyncState>('signed-out');
  const [lastSyncedAt, setLastSyncedAt] = useState<Date | null>(null);
  const [syncError, setSyncError] = useState<string | null>(null);
  const [activeSection, setActiveSectionState] = useState<NavSection>('dashboard');
  const [recentSections, setRecentSections] = useState<NavSection[]>(['dashboard']);

  const [incomes, setIncomes] = useState<IncomeRecord[]>([]);
  const [expenses, setExpenses] = useState<ExpenseRecord[]>([]);
  const [investments, setInvestments] = useState<InvestmentRecord[]>([]);
  const [remittances, setRemittances] = useState<RemittanceRecord[]>([]);
  const [bankAccounts, setBankAccounts] = useState<BankAccountRecord[]>([]);
  const [loans, setLoans] = useState<LoanRecord[]>([]);
  const [goals, setGoals] = useState<GoalRecord[]>([]);
  const [monthlyBudgets, setMonthlyBudgets] = useState<MonthlyBudgetRecord[]>([]);
  const [customTables, setCustomTables] = useState<CustomTableRecord[]>([]);
  const [notesVault, setNotesVault] = useState<NoteVaultRecord[]>([]);
  const [auditLogs, setAuditLogs] = useState<AuditLogRecord[]>([]);
  const [settings, setSettings] = useState<AppSettingsRecord>(() => {
    try {
      const cached = localStorage.getItem('fr_wallet_settings_cache');
      if (cached) {
        return {...DEFAULT_SETTINGS, ...JSON.parse(cached)};
      }
    } catch {
      // ignore storage errors
    }
    return DEFAULT_SETTINGS;
  });
  const settingsDocIdRef = useRef<string>('main');

  const setActiveSection = useCallback((section: NavSection) => {
    setActiveSectionState(section);
    setRecentSections((prev) => [section, ...prev.filter((s) => s !== section)].slice(0, 6));
  }, []);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (u) => {
      setUser(u);
      setAuthReady(true);
      if (!u) {
        setSyncState('signed-out');
        setIncomes([]);
        setExpenses([]);
        setInvestments([]);
        setRemittances([]);
        setBankAccounts([]);
        setLoans([]);
        setGoals([]);
        setMonthlyBudgets([]);
        setCustomTables([]);
        setNotesVault([]);
        setAuditLogs([]);
      } else {
        setSyncState(navigator.onLine ? 'syncing' : 'offline');
      }
    });
    return unsub;
  }, []);

  useEffect(() => {
    const onOnline = () => {
      if (user) setSyncState('synced');
    };
    const onOffline = () => {
      setSyncState('offline');
    };
    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);
    return () => {
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
    };
  }, [user]);

  // Apply Dark/Light/Auto theme and CSS scale cleanly on documentElement
  useEffect(() => {
    const theme = settings.studioTheme ?? DEFAULT_STUDIO_THEME;
    const root = document.documentElement;
    const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
    const shouldDark =
      theme.themeMode === 'dark' || (theme.themeMode === 'auto' && prefersDark);
    root.classList.toggle('dark', shouldDark);
    root.style.setProperty('--studio-accent', theme.accentColor || '#2563eb');
    const fontPx = theme.fontSize === 'sm' ? '14px' : theme.fontSize === 'lg' ? '17px' : '15.5px';
    root.style.fontSize = fontPx;
  }, [settings.studioTheme]);

  const uid = user?.uid;

  useEffect(() => {
    if (!authReady || !uid) return;

    const handleSnapErr = (colName: string) => (err: unknown) => {
      const msg = err instanceof Error ? err.message : String(err);
      setSyncError(`${colName}: ${msg}`);
      setSyncState('error');
      try {
        handleFirestoreError(err, OperationType.LIST, `users/${uid}/${colName}`);
      } catch {
        // already logged structured JSON
      }
    };

    const markSyncMeta = (hasPending: boolean) => {
      if (!navigator.onLine) {
        setSyncState('offline');
      } else if (hasPending) {
        setSyncState('syncing');
      } else {
        setSyncState('synced');
        setLastSyncedAt(new Date());
        setSyncError(null);
      }
    };

    const unsubs: Array<() => void> = [];

    unsubs.push(
      onSnapshot(
        query(collection(db, 'users', uid, 'incomes'), limit(500)),
        {includeMetadataChanges: true},
        (snap) => {
          markSyncMeta(snap.metadata.hasPendingWrites);
          const list: IncomeRecord[] = snap.docs.map((d) => {
            const r = d.data() as Record<string, unknown>;
            const region = r.region === 'BD' || r.currency === 'BDT' ? 'BD' : 'FR';
            return {
              ...r,
              id: d.id,
              title: String(r.title ?? r.source ?? r.name ?? 'Income'),
              category: String(r.category ?? 'Salary'),
              region,
              currency: (r.currency as IncomeRecord['currency']) ?? (region === 'BD' ? 'BDT' : 'EUR'),
              amount: Number(r.amount ?? r.value ?? 0),
              date: String(r.date ?? r.monthTag ?? new Date().toISOString().slice(0, 10)),
              monthTag: normalizeMonthTag(r.date, r.monthTag),
            };
          });
          setIncomes(list);
        },
        handleSnapErr('incomes'),
      ),
    );

    unsubs.push(
      onSnapshot(
        query(collection(db, 'users', uid, 'expenses'), limit(500)),
        {includeMetadataChanges: true},
        (snap) => {
          markSyncMeta(snap.metadata.hasPendingWrites);
          const list: ExpenseRecord[] = snap.docs.map((d) => {
            const r = d.data() as Record<string, unknown>;
            const region = r.region === 'BD' || r.currency === 'BDT' ? 'BD' : 'FR';
            return {
              ...r,
              id: d.id,
              title: String(r.title ?? r.vendor ?? r.name ?? 'Expense'),
              category: String(r.category ?? 'General'),
              region,
              currency: (r.currency as ExpenseRecord['currency']) ?? (region === 'BD' ? 'BDT' : 'EUR'),
              amount: Number(r.amount ?? r.value ?? 0),
              paidAmount: r.paidAmount !== undefined ? Number(r.paidAmount) : undefined,
              paymentStatus: String(r.paymentStatus ?? r.status ?? 'Payé'),
              date: String(r.date ?? r.monthTag ?? new Date().toISOString().slice(0, 10)),
              monthTag: normalizeMonthTag(r.date, r.monthTag),
            };
          });
          setExpenses(list);
        },
        handleSnapErr('expenses'),
      ),
    );

    unsubs.push(
      onSnapshot(
        query(collection(db, 'users', uid, 'investments'), limit(500)),
        {includeMetadataChanges: true},
        (snap) => {
          markSyncMeta(snap.metadata.hasPendingWrites);
          const list: InvestmentRecord[] = snap.docs.map((d) => {
            const r = d.data() as Record<string, unknown>;
            const region = r.region === 'FR' || r.currency === 'EUR' ? 'FR' : 'BD';
            const principal = Number(r.principal ?? r.amount ?? 0);
            return {
              ...r,
              id: d.id,
              name: String(r.name ?? r.title ?? 'Investment'),
              type: String(r.type ?? 'DPS'),
              institution: String(r.institution ?? r.bankName ?? 'Bangladesh Bank'),
              region,
              currency: (r.currency as InvestmentRecord['currency']) ?? (region === 'FR' ? 'EUR' : 'BDT'),
              principal,
              currentValue: Number(r.currentValue ?? r.value ?? principal),
              annualRatePct: Number(r.annualRatePct ?? r.rate ?? 0),
              monthlyContribution: Number(r.monthlyContribution ?? 0),
              tinStatus: (r.tinStatus as 'TIN' | 'No-TIN') ?? 'TIN',
            };
          });
          setInvestments(list);
        },
        handleSnapErr('investments'),
      ),
    );

    unsubs.push(
      onSnapshot(
        query(collection(db, 'users', uid, 'remittances'), limit(500)),
        {includeMetadataChanges: true},
        (snap) => {
          markSyncMeta(snap.metadata.hasPendingWrites);
          const list: RemittanceRecord[] = snap.docs.map((d) => {
            const r = d.data() as Record<string, unknown>;
            const sentEur = Number(r.sentEur ?? r.amountEur ?? 0);
            const appliedRate = Number(r.appliedRate ?? r.rate ?? 0);
            const receivedBdt = Number(r.receivedBdt ?? sentEur * appliedRate);
            return {
              ...r,
              id: d.id,
              channel: String(r.channel ?? 'Bank Transfer'),
              sentEur,
              appliedRate,
              receivedBdt,
              incentiveBdt: Number(r.incentiveBdt ?? receivedBdt * 0.025),
              date: String(r.date ?? new Date().toISOString().slice(0, 10)),
            };
          });
          setRemittances(list);
        },
        handleSnapErr('remittances'),
      ),
    );

    unsubs.push(
      onSnapshot(
        query(collection(db, 'users', uid, 'bank_accounts'), limit(200)),
        {includeMetadataChanges: true},
        (snap) => {
          markSyncMeta(snap.metadata.hasPendingWrites);
          const list: BankAccountRecord[] = snap.docs.map((d) => {
            const r = d.data() as Record<string, unknown>;
            const region = r.region === 'BD' || r.currency === 'BDT' ? 'BD' : 'FR';
            return {
              ...r,
              id: d.id,
              bankName: String(r.bankName ?? r.institution ?? 'Bank'),
              accountName: String(r.accountName ?? r.name ?? 'Main Account'),
              region,
              currency: (r.currency as BankAccountRecord['currency']) ?? (region === 'BD' ? 'BDT' : 'EUR'),
              balance: Number(r.balance ?? 0),
              accountType: String(r.accountType ?? 'Checking'),
            };
          });
          setBankAccounts(list);
        },
        handleSnapErr('bank_accounts'),
      ),
    );

    unsubs.push(
      onSnapshot(
        query(collection(db, 'users', uid, 'loans'), limit(200)),
        {includeMetadataChanges: true},
        (snap) => {
          markSyncMeta(snap.metadata.hasPendingWrites);
          const list: LoanRecord[] = snap.docs.map((d) => {
            const r = d.data() as Record<string, unknown>;
            const region = r.region === 'BD' || r.currency === 'BDT' ? 'BD' : 'FR';
            return {
              ...r,
              id: d.id,
              title: String(r.title ?? r.name ?? 'Loan'),
              lender: String(r.lender ?? 'Bank'),
              region,
              currency: (r.currency as LoanRecord['currency']) ?? (region === 'BD' ? 'BDT' : 'EUR'),
              principal: Number(r.principal ?? 0),
              remainingBalance: Number(r.remainingBalance ?? r.principal ?? 0),
              interestRatePct: Number(r.interestRatePct ?? 0),
              monthlyEmi: Number(r.monthlyEmi ?? 0),
              dueDay: Number(r.dueDay ?? 5),
            };
          });
          setLoans(list);
        },
        handleSnapErr('loans'),
      ),
    );

    unsubs.push(
      onSnapshot(
        query(collection(db, 'users', uid, 'goals'), limit(200)),
        {includeMetadataChanges: true},
        (snap) => {
          markSyncMeta(snap.metadata.hasPendingWrites);
          const list: GoalRecord[] = snap.docs.map((d) => {
            const r = d.data() as Record<string, unknown>;
            const region = r.region === 'BD' || r.currency === 'BDT' ? 'BD' : 'FR';
            return {
              ...r,
              id: d.id,
              title: String(r.title ?? r.name ?? 'Savings Goal'),
              category: String(r.category ?? 'Reserve'),
              region,
              currency: (r.currency as GoalRecord['currency']) ?? (region === 'BD' ? 'BDT' : 'EUR'),
              targetAmount: Number(r.targetAmount ?? 0),
              currentAmount: Number(r.currentAmount ?? 0),
              deadline: String(r.deadline ?? ''),
            };
          });
          setGoals(list);
        },
        handleSnapErr('goals'),
      ),
    );

    unsubs.push(
      onSnapshot(
        query(collection(db, 'users', uid, 'monthly_budgets'), limit(200)),
        {includeMetadataChanges: true},
        (snap) => {
          markSyncMeta(snap.metadata.hasPendingWrites);
          const list: MonthlyBudgetRecord[] = snap.docs.map((d) => {
            const r = d.data() as Record<string, unknown>;
            const region = r.region === 'BD' || r.currency === 'BDT' ? 'BD' : 'FR';
            return {
              ...r,
              id: d.id,
              category: String(r.category ?? 'General'),
              region,
              currency: (r.currency as MonthlyBudgetRecord['currency']) ?? (region === 'BD' ? 'BDT' : 'EUR'),
              limitAmount: Number(r.limitAmount ?? 0),
              rolloverAmount: Number(r.rolloverAmount ?? 0),
              monthTag: normalizeMonthTag(undefined, r.monthTag),
            };
          });
          setMonthlyBudgets(list);
        },
        handleSnapErr('monthly_budgets'),
      ),
    );

    unsubs.push(
      onSnapshot(
        query(collection(db, 'users', uid, 'app_settings'), limit(20)),
        {includeMetadataChanges: true},
        (snap) => {
          markSyncMeta(snap.metadata.hasPendingWrites);
          if (!snap.empty) {
            // Prefer existing APK settings doc (first doc or 'main')
            const preferredDoc =
              snap.docs.find((d) => d.id === 'main' || d.id === 'default' || d.id === 'settings') ||
              snap.docs[0];
            settingsDocIdRef.current = preferredDoc.id;
            const mergedData: Record<string, unknown> = {};
            snap.docs.forEach((d) => Object.assign(mergedData, d.data()));
            const next: AppSettingsRecord = {
              ...DEFAULT_SETTINGS,
              ...(mergedData as Partial<AppSettingsRecord>),
              studioTheme: {
                ...DEFAULT_STUDIO_THEME,
                ...((mergedData.studioTheme as Partial<StudioThemeConfig>) || {}),
              },
            };
            setSettings(next);
            try {
              localStorage.setItem('fr_wallet_settings_cache', JSON.stringify(next));
            } catch {
              // ignore
            }
          }
        },
        handleSnapErr('app_settings'),
      ),
    );

    unsubs.push(
      onSnapshot(
        query(collection(db, 'users', uid, 'custom_tables'), limit(100)),
        (snap) => {
          setCustomTables(
            snap.docs.map((d) => ({...(d.data() as CustomTableRecord), id: d.id})),
          );
        },
        handleSnapErr('custom_tables'),
      ),
    );

    unsubs.push(
      onSnapshot(
        query(collection(db, 'users', uid, 'notes_vault'), limit(200)),
        (snap) => {
          setNotesVault(
            snap.docs.map((d) => ({...(d.data() as NoteVaultRecord), id: d.id})),
          );
        },
        handleSnapErr('notes_vault'),
      ),
    );

    unsubs.push(
      onSnapshot(
        query(collection(db, 'users', uid, 'audit_logs'), limit(100)),
        (snap) => {
          const logs = snap.docs
            .map((d) => ({...(d.data() as AuditLogRecord), id: d.id}))
            .sort((a, b) => (b.timestampIso || '').localeCompare(a.timestampIso || ''));
          setAuditLogs(logs);
        },
        handleSnapErr('audit_logs'),
      ),
    );

    return () => {
      unsubs.forEach((u) => u());
    };
  }, [authReady, uid]);

  const writeAuditLog = useCallback(
    async (action: string, entity: string, detail: string, source: 'PWA' | 'AI' | 'Excel' = 'PWA') => {
      if (!uid) return;
      const logId = `log_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
      try {
        await setDoc(doc(db, 'users', uid, 'audit_logs', logId), {
          action,
          entity,
          detail: detail.slice(0, 400),
          source,
          timestampIso: new Date().toISOString(),
          createdAt: serverTimestamp(),
        });
      } catch {
        // non-blocking audit log
      }
    },
    [uid],
  );

  const upsertRecord = useCallback(
    async (
      colName:
        | 'incomes'
        | 'expenses'
        | 'investments'
        | 'remittances'
        | 'bank_accounts'
        | 'loans'
        | 'goals'
        | 'monthly_budgets'
        | 'custom_tables'
        | 'notes_vault',
      record: Record<string, unknown>,
      docId?: string,
      auditDetail?: string,
    ): Promise<string> => {
      if (!uid) throw new Error('Sign in with Google to sync records.');
      const targetId = docId || `pwa_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
      const isNew = !docId;
      const payload = stripUndefined({
        ...record,
        localId: record.localId || targetId,
        monthTag: normalizeMonthTag(record.date, record.monthTag),
        updatedAt: serverTimestamp(),
        ...(isNew ? {createdAt: serverTimestamp()} : {}),
      });
      delete payload.id;

      const path = `users/${uid}/${colName}/${targetId}`;
      try {
        await setDoc(doc(db, 'users', uid, colName, targetId), payload, {merge: true});
        await writeAuditLog(
          isNew ? 'CREATE' : 'UPDATE',
          colName,
          auditDetail || String(record.title ?? record.name ?? record.category ?? targetId),
          'PWA',
        );
        return targetId;
      } catch (err) {
        handleFirestoreError(err, isNew ? OperationType.CREATE : OperationType.UPDATE, path);
      }
    },
    [uid, writeAuditLog],
  );

  const bulkUpsertRecords = useCallback(
    async (
      colName:
        | 'incomes'
        | 'expenses'
        | 'investments'
        | 'remittances'
        | 'bank_accounts'
        | 'loans'
        | 'goals'
        | 'monthly_budgets',
      records: Record<string, unknown>[],
    ) => {
      if (!uid) throw new Error('Sign in with Google to import records.');
      const existingList =
        colName === 'incomes'
          ? incomes
          : colName === 'expenses'
            ? expenses
            : colName === 'investments'
              ? investments
              : colName === 'remittances'
                ? remittances
                : colName === 'bank_accounts'
                  ? bankAccounts
                  : colName === 'loans'
                    ? loans
                    : colName === 'goals'
                      ? goals
                      : monthlyBudgets;

      const existingFingerprints = new Set(
        existingList.map((item) =>
          `${String(item.title ?? item.name ?? item.bankName ?? item.category ?? '')}|${Number(
            item.amount ?? item.principal ?? item.balance ?? item.sentEur ?? item.targetAmount ?? item.limitAmount ?? 0,
          )}|${String(item.date ?? item.monthTag ?? '')}`,
        ),
      );

      let inserted = 0;
      let skippedDuplicates = 0;
      const batch = writeBatch(db);

      for (const raw of records.slice(0, 200)) {
        const fp = `${String(raw.title ?? raw.name ?? raw.bankName ?? raw.category ?? '')}|${Number(
          raw.amount ?? raw.principal ?? raw.balance ?? raw.sentEur ?? raw.targetAmount ?? raw.limitAmount ?? 0,
        )}|${String(raw.date ?? raw.monthTag ?? '')}`;

        if (!raw.id && existingFingerprints.has(fp)) {
          skippedDuplicates++;
          continue;
        }
        existingFingerprints.add(fp);

        const targetId =
          typeof raw.id === 'string' && raw.id.trim()
            ? raw.id.trim()
            : `imp_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
        const payload = stripUndefined({
          ...raw,
          localId: raw.localId || targetId,
          monthTag: normalizeMonthTag(raw.date, raw.monthTag),
          updatedAt: serverTimestamp(),
          createdAt: serverTimestamp(),
        });
        delete payload.id;
        batch.set(doc(db, 'users', uid, colName, targetId), payload, {merge: true});
        inserted++;
      }

      if (inserted > 0) {
        try {
          await batch.commit();
          await writeAuditLog(
            'BULK_IMPORT',
            colName,
            `Imported ${inserted} row(s), skipped ${skippedDuplicates} duplicate(s)`,
            'Excel',
          );
        } catch (err) {
          handleFirestoreError(err, OperationType.WRITE, `users/${uid}/${colName}`);
        }
      }

      return {inserted, skippedDuplicates};
    },
    [
      uid,
      incomes,
      expenses,
      investments,
      remittances,
      bankAccounts,
      loans,
      goals,
      monthlyBudgets,
      writeAuditLog,
    ],
  );

  const deleteRecord = useCallback(
    async (
      colName:
        | 'incomes'
        | 'expenses'
        | 'investments'
        | 'remittances'
        | 'bank_accounts'
        | 'loans'
        | 'goals'
        | 'monthly_budgets'
        | 'custom_tables'
        | 'notes_vault',
      docId: string,
      label?: string,
    ) => {
      if (!uid) throw new Error('Sign in with Google to delete records.');
      const path = `users/${uid}/${colName}/${docId}`;
      try {
        await deleteDoc(doc(db, 'users', uid, colName, docId));
        await writeAuditLog('DELETE', colName, label || docId, 'PWA');
      } catch (err) {
        handleFirestoreError(err, OperationType.DELETE, path);
      }
    },
    [uid, writeAuditLog],
  );

  const updateSettings = useCallback(
    async (patch: Partial<AppSettingsRecord>, auditDetail?: string) => {
      setSettings((prev) => {
        const next: AppSettingsRecord = {
          ...prev,
          ...patch,
          studioTheme: patch.studioTheme
            ? {...(prev.studioTheme ?? DEFAULT_STUDIO_THEME), ...patch.studioTheme}
            : prev.studioTheme,
        };
        try {
          localStorage.setItem('fr_wallet_settings_cache', JSON.stringify(next));
        } catch {
          // ignore
        }
        return next;
      });

      if (!uid) return;
      const targetDoc = settingsDocIdRef.current || 'main';
      try {
        await setDoc(
          doc(db, 'users', uid, 'app_settings', targetDoc),
          stripUndefined({...patch, updatedAt: serverTimestamp()}),
          {merge: true},
        );
        if (auditDetail) {
          await writeAuditLog('SETTINGS', 'app_settings', auditDetail, 'PWA');
        }
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, `users/${uid}/app_settings/${targetDoc}`);
      }
    },
    [uid, writeAuditLog],
  );

  const updateCardConfig = useCallback(
    async (cardId: string, patch: Partial<CardExcelConfig>) => {
      const existing = settings.cardConfigs?.[cardId] ?? {viewMode: 'card'};
      const nextConfigs = {
        ...(settings.cardConfigs ?? {}),
        [cardId]: {...existing, ...patch},
      };
      await updateSettings({cardConfigs: nextConfigs});
    },
    [settings.cardConfigs, updateSettings],
  );

  const updateCardCustomization = useCallback(
    async (cardId: string, patch: Partial<CardCustomSettings> | null) => {
      const current = {...(settings.cardCustomizations ?? {})};
      if (patch === null) {
        delete current[cardId];
      } else {
        current[cardId] = {...(current[cardId] ?? {}), ...patch};
      }
      await updateSettings({cardCustomizations: current}, `Customize card ${cardId}`);
    },
    [settings.cardCustomizations, updateSettings],
  );

  const restoreDefaultLayout = useCallback(async () => {
    await updateSettings(
      {
        bangladeshCardOrder: DEFAULT_BD_REF_ORDER,
        franceCardOrder: DEFAULT_FR_REF_ORDER,
        hiddenDashboardCardIds: [],
        cardCustomizations: {},
        cardConfigs: {},
        dashboardViewMode: 'dual',
        activeLayoutId: 'default_reference',
        sidebarOrder: DEFAULT_SIDEBAR_ORDER,
      },
      'Restored default FR Wallet Reference layout',
    );
  }, [updateSettings]);

  const saveNamedLayout = useCallback(
    async (name: string) => {
      const cleanName = name.trim();
      if (!cleanName) return;
      const preset: DashboardLayoutPreset = {
        id: `layout_${Date.now()}`,
        name: cleanName,
        dashboardViewMode: settings.dashboardViewMode ?? 'dual',
        franceCardOrder: settings.franceCardOrder ?? DEFAULT_FR_REF_ORDER,
        bangladeshCardOrder: settings.bangladeshCardOrder ?? DEFAULT_BD_REF_ORDER,
        hiddenDashboardCardIds: settings.hiddenDashboardCardIds ?? [],
        cardCustomizations: settings.cardCustomizations ?? {},
      };
      const existing = settings.savedLayouts ?? [];
      await updateSettings(
        {savedLayouts: [...existing, preset], activeLayoutId: preset.id},
        `Saved layout "${cleanName}"`,
      );
    },
    [settings, updateSettings],
  );

  const loadNamedLayout = useCallback(
    async (layoutId: string) => {
      if (layoutId === 'default_reference') {
        await restoreDefaultLayout();
        return;
      }
      const preset = (settings.savedLayouts ?? []).find((l) => l.id === layoutId);
      if (!preset) return;
      await updateSettings(
        {
          dashboardViewMode: preset.dashboardViewMode,
          franceCardOrder: preset.franceCardOrder,
          bangladeshCardOrder: preset.bangladeshCardOrder,
          hiddenDashboardCardIds: preset.hiddenDashboardCardIds,
          cardCustomizations: preset.cardCustomizations,
          activeLayoutId: preset.id,
        },
        `Loaded layout "${preset.name}"`,
      );
    },
    [settings.savedLayouts, restoreDefaultLayout, updateSettings],
  );

  const restoreFullBackup = useCallback(
    async (payload: Record<string, unknown[]>) => {
      if (!uid) throw new Error('Sign in with Google to restore backup.');
      const supported = [
        'incomes',
        'expenses',
        'investments',
        'remittances',
        'bank_accounts',
        'loans',
        'goals',
        'monthly_budgets',
      ] as const;
      let totalRestored = 0;
      for (const col of supported) {
        const rows = payload[col];
        if (Array.isArray(rows) && rows.length > 0) {
          const res = await bulkUpsertRecords(col, rows as Record<string, unknown>[]);
          totalRestored += res.inserted;
        }
      }
      await writeAuditLog('RESTORE', 'backup', `Restored ${totalRestored} records`, 'PWA');
      return totalRestored;
    },
    [uid, bulkUpsertRecords, writeAuditLog],
  );

  const value = useMemo<WalletContextValue>(
    () => ({
      authReady,
      user,
      signIn: async () => {
        await signInWithGoogle();
      },
      signOut: async () => {
        await signOutAccount();
      },
      syncState,
      lastSyncedAt,
      syncError,
      activeSection,
      setActiveSection,
      recentSections,
      incomes,
      expenses,
      investments,
      remittances,
      bankAccounts,
      loans,
      goals,
      monthlyBudgets,
      customTables,
      notesVault,
      auditLogs,
      settings,
      upsertRecord,
      bulkUpsertRecords,
      deleteRecord,
      updateSettings,
      updateCardConfig,
      updateCardCustomization,
      restoreDefaultLayout,
      saveNamedLayout,
      loadNamedLayout,
      restoreFullBackup,
    }),
    [
      authReady,
      user,
      syncState,
      lastSyncedAt,
      syncError,
      activeSection,
      setActiveSection,
      recentSections,
      incomes,
      expenses,
      investments,
      remittances,
      bankAccounts,
      loans,
      goals,
      monthlyBudgets,
      customTables,
      notesVault,
      auditLogs,
      settings,
      upsertRecord,
      bulkUpsertRecords,
      deleteRecord,
      updateSettings,
      updateCardConfig,
      updateCardCustomization,
      restoreDefaultLayout,
      saveNamedLayout,
      loadNamedLayout,
      restoreFullBackup,
    ],
  );

  return <WalletContext.Provider value={value}>{children}</WalletContext.Provider>;
};

export function useWallet() {
  const ctx = useContext(WalletContext);
  if (!ctx) throw new Error('useWallet must be used inside WalletProvider');
  return ctx;
}
