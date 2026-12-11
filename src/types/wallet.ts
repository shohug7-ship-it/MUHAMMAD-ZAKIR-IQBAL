export type RegionCode = 'FR' | 'BD';
export type CurrencyCode = 'EUR' | 'BDT' | 'USD';
export type AppLanguage = 'en' | 'bn' | 'fr';

export type NavSection =
  | 'dashboard'
  | 'france'
  | 'bangladesh'
  | 'incomes'
  | 'expenses'
  | 'investments'
  | 'goals'
  | 'excel'
  | 'reports'
  | 'ai'
  | 'calendar'
  | 'notifications'
  | 'data'
  | 'settings';

export type CardViewMode = 'card' | 'table' | 'excel' | 'compact' | 'detailed';

export interface BaseSyncedRecord {
  id: string;
  localId?: string;
  monthTag?: string;
  createdAt?: unknown;
  updatedAt?: unknown;
  [key: string]: unknown;
}

export interface IncomeRecord extends BaseSyncedRecord {
  title: string;
  source?: string;
  category: string;
  region: RegionCode;
  currency: CurrencyCode;
  amount: number;
  date: string;
  recurring?: boolean;
  status?: 'Received' | 'Pending' | 'Expected';
  notes?: string;
}

export type FrancePaymentStatus = 'Payé' | 'Partiel' | 'Impayé';

export interface ExpenseRecord extends BaseSyncedRecord {
  title: string;
  vendor?: string;
  category: string;
  region: RegionCode;
  currency: CurrencyCode;
  amount: number;
  paidAmount?: number;
  paymentStatus?: FrancePaymentStatus | string;
  expenseType?: 'Fixed' | 'Variable';
  date: string;
  recurring?: boolean;
  receiptRef?: string;
  splitWith?: string;
  notes?: string;
}

export type BDInvestmentType =
  | 'DPS'
  | 'Sanchaypatra'
  | 'FDR'
  | 'Mutual Fund'
  | 'Shares'
  | 'FR ETF / Savings';

export interface InvestmentRecord extends BaseSyncedRecord {
  name: string;
  type: BDInvestmentType | string;
  institution: string;
  region: RegionCode;
  currency: CurrencyCode;
  principal: number;
  currentValue: number;
  annualRatePct: number;
  monthlyContribution?: number;
  tinStatus?: 'TIN' | 'No-TIN';
  startDate?: string;
  maturityDate?: string;
  dividendYtd?: number;
  notes?: string;
}

export interface RemittanceRecord extends BaseSyncedRecord {
  channel: string;
  recipientBank?: string;
  sentEur: number;
  appliedRate: number;
  receivedBdt: number;
  incentiveBdt: number;
  date: string;
}

export interface BankAccountRecord extends BaseSyncedRecord {
  bankName: string;
  accountName: string;
  region: RegionCode;
  currency: CurrencyCode;
  balance: number;
  accountType: string;
}

export interface LoanRecord extends BaseSyncedRecord {
  title: string;
  lender: string;
  region: RegionCode;
  currency: CurrencyCode;
  principal: number;
  remainingBalance: number;
  interestRatePct: number;
  monthlyEmi: number;
  dueDay: number;
}

export interface GoalRecord extends BaseSyncedRecord {
  title: string;
  category: string;
  region: RegionCode;
  currency: CurrencyCode;
  targetAmount: number;
  currentAmount: number;
  deadline: string;
}

export interface MonthlyBudgetRecord extends BaseSyncedRecord {
  category: string;
  region: RegionCode;
  currency: CurrencyCode;
  limitAmount: number;
  rolloverAmount?: number;
}

export interface CustomColumnDef {
  key: string;
  label: string;
  format: 'text' | 'currency' | 'date' | 'percent' | 'number';
  width?: number;
  hidden?: boolean;
}

export interface CardExcelConfig {
  viewMode: CardViewMode;
  customColumns?: CustomColumnDef[];
  hiddenColumnKeys?: string[];
  columnOrder?: string[];
  sortBy?: string;
  sortDir?: 'asc' | 'desc';
  currencyFormat?: 'symbol' | 'iso';
  dateFormat?: 'YYYY-MM-DD' | 'DD/MM/YYYY';
  highlightThreshold?: number;
}

export interface CustomWidgetDef {
  id: string;
  title: string;
  region: 'home' | 'france' | 'bangladesh';
  kind: 'kpi' | 'chart' | 'excel' | 'calculator';
  metricFormula: string;
  currency: CurrencyCode;
  accent?: string;
}

export interface StudioThemeConfig {
  themeMode: 'light' | 'dark' | 'auto';
  accentColor: string;
  glassBlur: 'subtle' | 'medium' | 'high';
  density: 'compact' | 'comfortable' | 'spacious';
  fontSize: 'sm' | 'base' | 'lg';
  gridColumns: 2 | 3 | 4;
  cardGradient: 'none' | 'aurora' | 'cobalt' | 'emerald';
  distractionFree?: boolean;
}

export type CardDesignStyle = 'reference' | 'glass' | 'gradient' | 'flat';
export type CardSizeOption = 'sm' | 'md' | 'wide';

export interface CardCustomSettings {
  title?: string;
  design?: CardDesignStyle;
  color?: string;
  iconKey?: string;
  size?: CardSizeOption;
  minHeightPx?: number;
}

export interface DashboardLayoutPreset {
  id: string;
  name: string;
  dashboardViewMode: 'dual' | 'bangladesh' | 'france';
  franceCardOrder: string[];
  bangladeshCardOrder: string[];
  hiddenDashboardCardIds: string[];
  cardCustomizations: Record<string, CardCustomSettings>;
}

export interface AppSettingsRecord {
  eurToBdtRate: number;
  usdToBdtRate: number;
  hiddenDashboardCardIds: string[];
  franceCardOrder: string[];
  bangladeshCardOrder: string[];
  homeCardOrder?: string[];
  sidebarOrder?: NavSection[];
  pinnedCards?: string[];
  bookmarks?: string[];
  language?: AppLanguage;
  privacyBlur?: boolean;
  studioTheme?: StudioThemeConfig;
  cardConfigs?: Record<string, CardExcelConfig>;
  cardCustomizations?: Record<string, CardCustomSettings>;
  customWidgets?: CustomWidgetDef[];
  savedLayouts?: DashboardLayoutPreset[];
  activeLayoutId?: string;
  dashboardViewMode?: 'dual' | 'bangladesh' | 'france';
  updatedAt?: unknown;
}

export interface CustomTableRecord extends BaseSyncedRecord {
  name: string;
  description?: string;
  columns: CustomColumnDef[];
  rows: Record<string, string | number>[];
}

export interface NoteVaultRecord extends BaseSyncedRecord {
  title: string;
  kind: 'Note' | 'Receipt' | 'Document' | 'Reminder';
  expiryDate?: string;
  completed?: boolean;
  content: string;
  region?: RegionCode;
}

export interface AuditLogRecord extends BaseSyncedRecord {
  action: string;
  entity: string;
  detail: string;
  source: 'PWA' | 'AI' | 'Excel';
  timestampIso: string;
}

export interface AIActionItem {
  type: string;
  description: string;
  payloadJson: string;
}

export interface AICommandHistoryEntry {
  id: string;
  timestamp: string;
  prompt: string;
  reply: string;
  actions: AIActionItem[];
  applied: boolean;
  previousSnapshot?: {
    settings: AppSettingsRecord;
    activeSection: NavSection;
  };
}
