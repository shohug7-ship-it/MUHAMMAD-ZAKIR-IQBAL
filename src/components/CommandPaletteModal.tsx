import React, {useEffect, useMemo, useState} from 'react';
import {
  ArrowRight,
  Download,
  EyeOff,
  Moon,
  Plus,
  Search,
  Sparkles,
  Sun,
  X,
} from 'lucide-react';
import {DEFAULT_STUDIO_THEME, useWallet} from '../context/WalletContext';
import {NavSection} from '../types/wallet';
import {exportWorkbookMultiSheet} from '../utils/excelUtils';
import {formatBdt, formatEur, t} from '../utils/i18n';

interface CommandPaletteModalProps {
  open: boolean;
  onClose: () => void;
  onOpenAI: () => void;
  onQuickAdd: (kind: 'incomes' | 'expenses' | 'investments' | 'goals') => void;
}

const NAV_LIST: NavSection[] = [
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

export const CommandPaletteModal: React.FC<CommandPaletteModalProps> = ({
  open,
  onClose,
  onOpenAI,
  onQuickAdd,
}) => {
  const {
    setActiveSection,
    incomes,
    expenses,
    investments,
    goals,
    bankAccounts,
    remittances,
    loans,
    monthlyBudgets,
    settings,
    updateSettings,
  } = useWallet();
  const [queryText, setQueryText] = useState('');
  const lang = settings.language ?? 'en';

  useEffect(() => {
    if (!open) setQueryText('');
  }, [open]);

  const matchingRecords = useMemo(() => {
    const q = queryText.trim().toLowerCase();
    if (!q) return [];
    const results: {id: string; label: string; sub: string; amountStr: string; section: NavSection}[] = [];

    for (const item of incomes) {
      if (`${item.title} ${item.category}`.toLowerCase().includes(q)) {
        results.push({
          id: item.id,
          label: item.title,
          sub: `Income · ${item.date}`,
          amountStr:
            item.currency === 'BDT'
              ? formatBdt(item.amount, settings.privacyBlur)
              : formatEur(item.amount, settings.privacyBlur),
          section: 'incomes',
        });
      }
    }
    for (const item of expenses) {
      if (`${item.title} ${item.category} ${item.vendor ?? ''}`.toLowerCase().includes(q)) {
        results.push({
          id: item.id,
          label: item.title,
          sub: `Expense · ${item.paymentStatus ?? 'Payé'} · ${item.date}`,
          amountStr:
            item.currency === 'BDT'
              ? formatBdt(item.amount, settings.privacyBlur)
              : formatEur(item.amount, settings.privacyBlur),
          section: 'expenses',
        });
      }
    }
    for (const item of investments) {
      if (`${item.name} ${item.type} ${item.institution}`.toLowerCase().includes(q)) {
        results.push({
          id: item.id,
          label: item.name,
          sub: `${item.type} · ${item.institution}`,
          amountStr:
            item.currency === 'EUR'
              ? formatEur(item.currentValue, settings.privacyBlur)
              : formatBdt(item.currentValue, settings.privacyBlur),
          section: 'investments',
        });
      }
    }
    for (const item of goals) {
      if (`${item.title} ${item.category}`.toLowerCase().includes(q)) {
        results.push({
          id: item.id,
          label: item.title,
          sub: `Goal · ${item.category}`,
          amountStr:
            item.currency === 'BDT'
              ? formatBdt(item.targetAmount, settings.privacyBlur)
              : formatEur(item.targetAmount, settings.privacyBlur),
          section: 'goals',
        });
      }
    }
    return results.slice(0, 8);
  }, [queryText, incomes, expenses, investments, goals, settings.privacyBlur]);

  const matchingNavs = useMemo(() => {
    const q = queryText.trim().toLowerCase();
    return NAV_LIST.filter((sec) => {
      if (!q) return true;
      return `${sec} ${t(lang, sec)}`.toLowerCase().includes(q);
    }).slice(0, 7);
  }, [queryText, lang]);

  if (!open) return null;

  const isDark = (settings.studioTheme?.themeMode ?? 'light') === 'dark';

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center bg-slate-950/50 px-4 pt-20 backdrop-blur-xs"
      onClick={onClose}>
      <div
        className="w-full max-w-2xl overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl dark:border-slate-700 dark:bg-slate-900"
        onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center gap-3 border-b border-slate-200 px-4 py-3 dark:border-slate-800">
          <Search className="h-4 w-4 shrink-0 text-slate-400" />
          <input
            autoFocus
            type="text"
            value={queryText}
            onChange={(e) => setQueryText(e.target.value)}
            placeholder="Search transactions, navigate modules, or run actions..."
            className="w-full bg-transparent text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none dark:text-slate-100"
          />
          <button
            type="button"
            onClick={onClose}
            aria-label="Close search"
            className="rounded-md p-1 text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800">
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="max-h-[65vh] overflow-y-auto p-3 space-y-4">
          {/* Quick Actions */}
          <div>
            <div className="px-2 text-[11px] font-semibold text-slate-400">
              Quick Actions
            </div>
            <div className="mt-1.5 grid grid-cols-2 gap-1.5 sm:grid-cols-4">
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onQuickAdd('expenses');
                }}
                className="flex items-center gap-2 rounded-lg border border-slate-200 px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-800 dark:text-slate-200 dark:hover:bg-slate-800">
                <Plus className="h-3.5 w-3.5 text-blue-600" />
                <span>Add Expense</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onOpenAI();
                }}
                className="flex items-center gap-2 rounded-lg border border-slate-200 px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-800 dark:text-slate-200 dark:hover:bg-slate-800">
                <Sparkles className="h-3.5 w-3.5 text-blue-600" />
                <span>AI Copilot</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  exportWorkbookMultiSheet(`fr-wallet-full-${new Date().toISOString().slice(0, 10)}.xlsx`, [
                    {sheetName: 'Incomes', rows: incomes},
                    {sheetName: 'Expenses', rows: expenses},
                    {sheetName: 'Investments', rows: investments},
                    {sheetName: 'Remittances', rows: remittances},
                    {sheetName: 'Bank Accounts', rows: bankAccounts},
                    {sheetName: 'Loans', rows: loans},
                    {sheetName: 'Goals', rows: goals},
                    {sheetName: 'Budgets', rows: monthlyBudgets},
                  ]);
                  onClose();
                }}
                className="flex items-center gap-2 rounded-lg border border-slate-200 px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-800 dark:text-slate-200 dark:hover:bg-slate-800">
                <Download className="h-3.5 w-3.5 text-emerald-600" />
                <span>Export .XLSX</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  updateSettings({
                    studioTheme: {
                      ...(settings.studioTheme ?? DEFAULT_STUDIO_THEME),
                      themeMode: isDark ? 'light' : 'dark',
                    },
                  });
                  onClose();
                }}
                className="flex items-center gap-2 rounded-lg border border-slate-200 px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-800 dark:text-slate-200 dark:hover:bg-slate-800">
                {isDark ? <Sun className="h-3.5 w-3.5" /> : <Moon className="h-3.5 w-3.5" />}
                <span>{isDark ? 'Light Mode' : 'Dark Mode'}</span>
              </button>
            </div>
            <button
              type="button"
              onClick={() => {
                updateSettings({privacyBlur: !settings.privacyBlur});
                onClose();
              }}
              className="mt-1.5 flex w-full items-center justify-between rounded-lg px-3 py-2 text-xs text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800">
              <span className="inline-flex items-center gap-2">
                <EyeOff className="h-3.5 w-3.5" />
                <span>Toggle Privacy Blur ({settings.privacyBlur ? 'On' : 'Off'})</span>
              </span>
              <span className="font-mono text-[11px] text-slate-400">⌘B</span>
            </button>
          </div>

          {/* Matching Records */}
          {matchingRecords.length > 0 && (
            <div>
              <div className="px-2 text-[11px] font-semibold text-slate-400">
                Synced Records
              </div>
              <div className="mt-1 space-y-1">
                {matchingRecords.map((rec) => (
                  <button
                    key={rec.id}
                    type="button"
                    onClick={() => {
                      setActiveSection(rec.section);
                      onClose();
                    }}
                    className="flex w-full items-center justify-between rounded-lg px-3 py-2 text-left text-xs hover:bg-slate-100 dark:hover:bg-slate-800">
                    <div>
                      <div className="font-medium text-slate-900 dark:text-slate-100">
                        {rec.label}
                      </div>
                      <div className="text-[11px] text-slate-500">{rec.sub}</div>
                    </div>
                    <span className="font-mono font-semibold text-slate-800 tabular-nums dark:text-slate-200">
                      {rec.amountStr}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Navigation */}
          <div>
            <div className="px-2 text-[11px] font-semibold text-slate-400">
              Navigate Sections
            </div>
            <div className="mt-1 space-y-0.5">
              {matchingNavs.map((sec) => (
                <button
                  key={sec}
                  type="button"
                  onClick={() => {
                    setActiveSection(sec);
                    onClose();
                  }}
                  className="flex w-full items-center justify-between rounded-lg px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-slate-800">
                  <span>{t(lang, sec)}</span>
                  <ArrowRight className="h-3.5 w-3.5 text-slate-400" />
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
