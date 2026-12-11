import React, {useMemo, useState} from 'react';
import {
  ArrowDownRight,
  ArrowUpRight,
  Bookmark,
  Eye,
  EyeOff,
  Pin,
  Plus,
  SlidersHorizontal,
} from 'lucide-react';
import {useWallet} from '../context/WalletContext';
import {formatBdt, formatEur} from '../utils/i18n';
import {RecordModalKind} from './RecordModal';
import {ColumnDef, UniversalDataCard} from './UniversalDataCard';

interface DashboardHomeProps {
  onOpenRecordModal: (kind: RecordModalKind, region?: 'FR' | 'BD') => void;
}

export const DashboardHome: React.FC<DashboardHomeProps> = ({onOpenRecordModal}) => {
  const {
    incomes,
    expenses,
    investments,
    bankAccounts,
    loans,
    goals,
    settings,
    updateSettings,
    updateCardConfig,
    upsertRecord,
    deleteRecord,
    bulkUpsertRecords,
    setActiveSection,
  } = useWallet();

  const [showWidgetPanel, setShowWidgetPanel] = useState(false);
  const [selectedMonth, setSelectedMonth] = useState<string>('ALL');
  const privacy = Boolean(settings.privacyBlur);
  const hiddenSet = useMemo(
    () => new Set(settings.hiddenDashboardCardIds ?? []),
    [settings.hiddenDashboardCardIds],
  );
  const pinnedSet = useMemo(
    () => new Set(settings.pinnedCards ?? []),
    [settings.pinnedCards],
  );

  const monthOptions = useMemo(() => {
    const set = new Set<string>();
    incomes.forEach((i) => i.monthTag && set.add(i.monthTag));
    expenses.forEach((e) => e.monthTag && set.add(e.monthTag));
    return ['ALL', ...Array.from(set).sort().reverse()];
  }, [incomes, expenses]);

  // France totals strictly in EUR
  const frIncomes = useMemo(
    () =>
      incomes.filter(
        (i) => i.region === 'FR' && (selectedMonth === 'ALL' || i.monthTag === selectedMonth),
      ),
    [incomes, selectedMonth],
  );
  const frExpenses = useMemo(
    () =>
      expenses.filter(
        (e) => e.region === 'FR' && (selectedMonth === 'ALL' || e.monthTag === selectedMonth),
      ),
    [expenses, selectedMonth],
  );

  const frIncomeSum = frIncomes.reduce((s, r) => s + r.amount, 0);
  const frExpenseSum = frExpenses.reduce((s, r) => s + r.amount, 0);
  const frBankSum = bankAccounts
    .filter((b) => b.region === 'FR')
    .reduce((s, b) => s + b.balance, 0);
  const frLoanSum = loans
    .filter((l) => l.region === 'FR')
    .reduce((s, l) => s + l.remainingBalance, 0);

  // Bangladesh totals strictly in BDT
  const bdInvSum = investments
    .filter((inv) => inv.region === 'BD')
    .reduce((s, inv) => s + inv.currentValue, 0);
  const bdBankSum = bankAccounts
    .filter((b) => b.region === 'BD')
    .reduce((s, b) => s + b.balance, 0);
  const bdIncomeSum = incomes
    .filter((i) => i.region === 'BD' && (selectedMonth === 'ALL' || i.monthTag === selectedMonth))
    .reduce((s, i) => s + i.amount, 0);
  const bdExpenseSum = expenses
    .filter((e) => e.region === 'BD' && (selectedMonth === 'ALL' || e.monthTag === selectedMonth))
    .reduce((s, e) => s + e.amount, 0);

  const monthlySeries = useMemo(() => {
    const map = new Map<string, {month: string; frIncome: number; frExpense: number}>();
    incomes
      .filter((i) => i.region === 'FR')
      .forEach((i) => {
        const m = i.monthTag || '2026-01';
        const cur = map.get(m) ?? {month: m, frIncome: 0, frExpense: 0};
        cur.frIncome += i.amount;
        map.set(m, cur);
      });
    expenses
      .filter((e) => e.region === 'FR')
      .forEach((e) => {
        const m = e.monthTag || '2026-01';
        const cur = map.get(m) ?? {month: m, frIncome: 0, frExpense: 0};
        cur.frExpense += e.amount;
        map.set(m, cur);
      });
    return Array.from(map.values())
      .sort((a, b) => a.month.localeCompare(b.month))
      .slice(-6);
  }, [incomes, expenses]);

  const maxChartVal = Math.max(
    1,
    ...monthlySeries.map((m) => Math.max(m.frIncome, m.frExpense)),
  );

  const combinedTransactions = useMemo(() => {
    const list = [
      ...incomes.map((i) => ({
        ...i,
        flowType: 'Income',
        displayStatus: i.status || 'Received',
      })),
      ...expenses.map((e) => ({
        ...e,
        flowType: 'Expense',
        displayStatus: e.paymentStatus || 'Payé',
      })),
    ];
    return list.sort((a, b) => String(b.date).localeCompare(String(a.date)));
  }, [incomes, expenses]);

  const txColumns: ColumnDef[] = [
    {key: 'title', label: 'Description', format: 'text'},
    {key: 'flowType', label: 'Type', format: 'text', editable: false},
    {key: 'region', label: 'Region', format: 'text'},
    {key: 'category', label: 'Category', format: 'text'},
    {key: 'amount', label: 'Amount', format: 'currency', currencyKey: 'currency', align: 'right'},
    {key: 'displayStatus', label: 'Status', format: 'text', editable: false},
    {key: 'date', label: 'Date', format: 'date'},
  ];

  const goalColumns: ColumnDef[] = [
    {key: 'title', label: 'Goal', format: 'text'},
    {key: 'region', label: 'Region', format: 'text'},
    {key: 'currentAmount', label: 'Saved', format: 'currency', currencyKey: 'currency', align: 'right'},
    {key: 'targetAmount', label: 'Target', format: 'currency', currencyKey: 'currency', align: 'right'},
    {key: 'deadline', label: 'Deadline', format: 'date'},
  ];

  const toggleCardHidden = (cardId: string) => {
    const next = new Set(hiddenSet);
    if (next.has(cardId)) next.delete(cardId);
    else next.add(cardId);
    updateSettings({hiddenDashboardCardIds: Array.from(next)}, `Toggle card ${cardId}`);
  };

  const togglePin = (cardId: string) => {
    const next = new Set(pinnedSet);
    if (next.has(cardId)) next.delete(cardId);
    else next.add(cardId);
    updateSettings({pinnedCards: Array.from(next)});
  };

  const applyPreset = (preset: 'balanced' | 'france' | 'bangladesh' | 'excel') => {
    if (preset === 'balanced') {
      updateSettings({hiddenDashboardCardIds: []});
    } else if (preset === 'france') {
      updateSettings({hiddenDashboardCardIds: ['home_bd_summary']});
    } else if (preset === 'bangladesh') {
      updateSettings({hiddenDashboardCardIds: ['home_fr_summary']});
    } else if (preset === 'excel') {
      updateCardConfig('home_recent_tx', {viewMode: 'excel'});
      updateCardConfig('home_goals_summary', {viewMode: 'excel'});
    }
  };

  const gridColsClass =
    settings.studioTheme?.gridColumns === 2
      ? 'lg:grid-cols-2'
      : settings.studioTheme?.gridColumns === 4
        ? 'lg:grid-cols-4'
        : 'lg:grid-cols-3';

  const cardOrder = settings.homeCardOrder ?? [
    'home_net_worth',
    'home_cashflow',
    'home_recent_tx',
    'home_goals_summary',
    'home_bills_upcoming',
  ];

  const orderedCards = [...cardOrder].sort((a, b) => {
    const ap = pinnedSet.has(a) ? 0 : 1;
    const bp = pinnedSet.has(b) ? 0 : 1;
    return ap - bp;
  });

  const upcomingBills = useMemo(
    () =>
      expenses.filter(
        (e) =>
          e.region === 'FR' &&
          (e.paymentStatus === 'Impayé' || e.paymentStatus === 'Partiel' || e.recurring),
      ),
    [expenses],
  );

  return (
    <div className="space-y-6">
      {/* Top Workspace Control Strip */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <select
            value={selectedMonth}
            onChange={(e) => setSelectedMonth(e.target.value)}
            aria-label="Filter dashboard month"
            className="h-9 rounded-lg border border-slate-200 bg-white px-3 text-xs font-medium text-slate-700 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200">
            {monthOptions.map((m) => (
              <option key={m} value={m}>
                {m === 'ALL' ? 'All Synced Months' : `Month: ${m}`}
              </option>
            ))}
          </select>

          <div className="hidden sm:flex items-center gap-1 rounded-lg border border-slate-200 bg-white p-0.5 dark:border-slate-800 dark:bg-slate-900">
            {(['balanced', 'france', 'bangladesh', 'excel'] as const).map((p) => (
              <button
                key={p}
                type="button"
                onClick={() => applyPreset(p)}
                className="rounded-md px-2.5 py-1 text-xs font-medium capitalize text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-slate-800">
                {p}
              </button>
            ))}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setShowWidgetPanel((v) => !v)}
            className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200">
            <SlidersHorizontal className="h-3.5 w-3.5" />
            <span>Customize Widgets</span>
          </button>
          <button
            type="button"
            onClick={() => onOpenRecordModal('incomes', 'FR')}
            className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200">
            <Plus className="h-3.5 w-3.5 text-emerald-600" />
            <span>Income</span>
          </button>
          <button
            type="button"
            onClick={() => onOpenRecordModal('expenses', 'FR')}
            className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-blue-600 px-3.5 text-xs font-medium text-white hover:bg-blue-700">
            <Plus className="h-3.5 w-3.5" />
            <span>Expense</span>
          </button>
        </div>
      </div>

      {/* Widget Visibility & Order Drawer */}
      {showWidgetPanel && (
        <div className="rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center justify-between">
            <h4 className="font-display text-sm font-semibold text-slate-900 dark:text-slate-100">
              Dashboard Widget Visibility (Synced with Android APK)
            </h4>
            <button
              type="button"
              onClick={() => updateSettings({hiddenDashboardCardIds: []})}
              className="text-xs font-medium text-blue-600 hover:underline">
              Show All
            </button>
          </div>
          <div className="mt-3 flex flex-wrap gap-2">
            {[
              {id: 'home_net_worth', label: 'Dual-Region KPI Summary'},
              {id: 'home_cashflow', label: 'France Monthly Cashflow'},
              {id: 'home_recent_tx', label: 'Unified Ledger Sheet'},
              {id: 'home_goals_summary', label: 'Savings & Goals'},
              {id: 'home_bills_upcoming', label: 'Upcoming Bills & Maturities'},
            ].map((w) => {
              const hidden = hiddenSet.has(w.id);
              return (
                <button
                  key={w.id}
                  type="button"
                  onClick={() => toggleCardHidden(w.id)}
                  className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium ${
                    hidden
                      ? 'border-slate-200 bg-slate-50 text-slate-400 dark:border-slate-800 dark:bg-slate-950'
                      : 'border-blue-200 bg-blue-50 text-blue-800 dark:border-blue-800 dark:bg-blue-950/60 dark:text-blue-200'
                  }`}>
                  {hidden ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
                  <span>{w.label}</span>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Dual-Region KPI Split (Strictly EUR for France, Strictly BDT for Bangladesh) */}
      {!hiddenSet.has('home_net_worth') && (
        <div className={`grid grid-cols-1 gap-4 ${gridColsClass}`}>
          {!hiddenSet.has('home_fr_summary') && (
            <div className="rounded-2xl border border-slate-200/90 bg-white/85 p-5 shadow-xs backdrop-blur-md dark:border-slate-800 dark:bg-slate-900/80">
              <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
                <span>France Ledger · EUR</span>
                <button
                  type="button"
                  onClick={() => setActiveSection('france')}
                  className="font-medium text-blue-600 hover:underline">
                  Open France Suite
                </button>
              </div>
              <div className="mt-3 font-mono text-2xl font-bold text-slate-900 tabular-nums dark:text-slate-100">
                {formatEur(frIncomeSum - frExpenseSum, privacy)}
              </div>
              <div className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                Net EUR Cashflow ({selectedMonth === 'ALL' ? 'All Months' : selectedMonth})
              </div>
              <div className="mt-4 grid grid-cols-2 gap-3 border-t border-slate-100 pt-3 text-xs dark:border-slate-800">
                <div>
                  <div className="flex items-center gap-1 text-slate-500">
                    <ArrowUpRight className="h-3.5 w-3.5 text-emerald-600" />
                    <span>Income EUR</span>
                  </div>
                  <div className="mt-0.5 font-mono font-semibold text-emerald-700 tabular-nums dark:text-emerald-400">
                    {formatEur(frIncomeSum, privacy)}
                  </div>
                </div>
                <div>
                  <div className="flex items-center gap-1 text-slate-500">
                    <ArrowDownRight className="h-3.5 w-3.5 text-rose-600" />
                    <span>Total Expenses EUR</span>
                  </div>
                  <div className="mt-0.5 font-mono font-semibold text-rose-700 tabular-nums dark:text-rose-400">
                    {formatEur(frExpenseSum, privacy)}
                  </div>
                </div>
              </div>
              <div className="mt-3 flex items-center justify-between border-t border-slate-100 pt-2.5 text-xs text-slate-500 dark:border-slate-800">
                <span>FR Banks: {formatEur(frBankSum, privacy)}</span>
                <span>Loans: {formatEur(frLoanSum, privacy)}</span>
              </div>
            </div>
          )}

          {!hiddenSet.has('home_bd_summary') && (
            <div className="rounded-2xl border border-slate-200/90 bg-white/85 p-5 shadow-xs backdrop-blur-md dark:border-slate-800 dark:bg-slate-900/80">
              <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
                <span>Bangladesh Wealth · BDT</span>
                <button
                  type="button"
                  onClick={() => setActiveSection('bangladesh')}
                  className="font-medium text-emerald-600 hover:underline">
                  Open BD Suite
                </button>
              </div>
              <div className="mt-3 font-mono text-2xl font-bold text-slate-900 tabular-nums dark:text-slate-100">
                {formatBdt(bdInvSum + bdBankSum, privacy)}
              </div>
              <div className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                Total BD Investments &amp; Bank Balances
              </div>
              <div className="mt-4 grid grid-cols-2 gap-3 border-t border-slate-100 pt-3 text-xs dark:border-slate-800">
                <div>
                  <div className="text-slate-500">Portfolio Value</div>
                  <div className="mt-0.5 font-mono font-semibold text-emerald-700 tabular-nums dark:text-emerald-400">
                    {formatBdt(bdInvSum, privacy)}
                  </div>
                </div>
                <div>
                  <div className="text-slate-500">BD Bank Ledger</div>
                  <div className="mt-0.5 font-mono font-semibold text-slate-900 tabular-nums dark:text-slate-100">
                    {formatBdt(bdBankSum, privacy)}
                  </div>
                </div>
              </div>
              <div className="mt-3 flex items-center justify-between border-t border-slate-100 pt-2.5 text-xs text-slate-500 dark:border-slate-800">
                <span>BD Income: {formatBdt(bdIncomeSum, privacy)}</span>
                <span>BD Expense: {formatBdt(bdExpenseSum, privacy)}</span>
              </div>
            </div>
          )}

          {/* Quick Shortcuts & Bookmarks Card */}
          <div className="rounded-2xl border border-slate-200/90 bg-white/85 p-5 shadow-xs backdrop-blur-md dark:border-slate-800 dark:bg-slate-900/80">
            <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
              <span>Quick Shortcuts</span>
              <Bookmark className="h-3.5 w-3.5" />
            </div>
            <h3 className="mt-2 font-display text-base font-semibold text-slate-900 dark:text-slate-100">
              Workspace Launchpad
            </h3>
            <div className="mt-3 grid grid-cols-2 gap-2 text-xs">
              <button
                type="button"
                onClick={() => onOpenRecordModal('investments', 'BD')}
                className="rounded-lg border border-slate-200 px-3 py-2 text-left font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-800 dark:text-slate-200 dark:hover:bg-slate-800">
                + BD Investment
              </button>
              <button
                type="button"
                onClick={() => onOpenRecordModal('remittances', 'BD')}
                className="rounded-lg border border-slate-200 px-3 py-2 text-left font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-800 dark:text-slate-200 dark:hover:bg-slate-800">
                + Remittance 2.5%
              </button>
              <button
                type="button"
                onClick={() => setActiveSection('excel')}
                className="rounded-lg border border-slate-200 px-3 py-2 text-left font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-800 dark:text-slate-200 dark:hover:bg-slate-800">
                Excel Workspace
              </button>
              <button
                type="button"
                onClick={() => setActiveSection('reports')}
                className="rounded-lg border border-slate-200 px-3 py-2 text-left font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-800 dark:text-slate-200 dark:hover:bg-slate-800">
                Executive Reports
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Custom AI / User Widgets */}
      {(settings.customWidgets ?? []).length > 0 && (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
          {(settings.customWidgets ?? []).map((w) => (
            <div
              key={w.id}
              className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
              <div className="flex items-center justify-between text-xs text-slate-500">
                <span>
                  Custom Widget · {w.region.toUpperCase()} · {w.currency}
                </span>
                <button
                  type="button"
                  onClick={() =>
                    updateSettings({
                      customWidgets: (settings.customWidgets ?? []).filter((x) => x.id !== w.id),
                    })
                  }
                  className="text-rose-600 hover:underline">
                  Remove
                </button>
              </div>
              <h4 className="mt-1 font-display text-base font-semibold text-slate-900 dark:text-slate-100">
                {w.title}
              </h4>
              <div className="mt-3 font-mono text-2xl font-bold text-slate-900 tabular-nums dark:text-slate-100">
                {w.currency === 'BDT'
                  ? formatBdt(bdInvSum, privacy)
                  : formatEur(frIncomeSum - frExpenseSum, privacy)}
              </div>
              <div className="mt-1 text-xs text-slate-500">Formula: {w.metricFormula}</div>
            </div>
          ))}
        </div>
      )}

      {/* Ordered Dashboard Sections */}
      {orderedCards.map((cardId) => {
        if (hiddenSet.has(cardId)) return null;

        if (cardId === 'home_cashflow') {
          return (
            <section
              key={cardId}
              className="rounded-2xl border border-slate-200/90 bg-white/85 p-5 shadow-xs backdrop-blur-md dark:border-slate-800 dark:bg-slate-900/80">
              <div className="flex items-center justify-between">
                <div>
                  <div className="text-xs text-slate-500 dark:text-slate-400">
                    France · Last 6 Months (EUR)
                  </div>
                  <h3 className="font-display text-lg font-semibold text-slate-900 dark:text-slate-100">
                    Monthly EUR Income vs Expenses
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => togglePin(cardId)}
                  aria-label="Pin card"
                  className={`rounded-lg border p-2 text-xs ${
                    pinnedSet.has(cardId)
                      ? 'border-blue-300 bg-blue-50 text-blue-600'
                      : 'border-slate-200 text-slate-400 dark:border-slate-700'
                  }`}>
                  <Pin className="h-3.5 w-3.5" />
                </button>
              </div>

              {monthlySeries.length === 0 ? (
                <p className="mt-6 text-center text-xs text-slate-500">
                  Add France income or expense entries to render the monthly EUR cashflow chart.
                </p>
              ) : (
                <div className="mt-5 grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-6">
                  {monthlySeries.map((m) => {
                    const incH = Math.max(8, Math.round((m.frIncome / maxChartVal) * 120));
                    const expH = Math.max(8, Math.round((m.frExpense / maxChartVal) * 120));
                    return (
                      <div key={m.month} className="flex flex-col items-center">
                        <div className="flex h-32 items-end gap-2">
                          <div
                            title={`Income: ${formatEur(m.frIncome, privacy)}`}
                            style={{height: `${incH}px`}}
                            className="w-5 rounded-t-md bg-emerald-500/85"
                          />
                          <div
                            title={`Expense: ${formatEur(m.frExpense, privacy)}`}
                            style={{height: `${expH}px`}}
                            className="w-5 rounded-t-md bg-blue-600/85"
                          />
                        </div>
                        <div className="mt-2 font-mono text-[11px] font-medium text-slate-600 dark:text-slate-300">
                          {m.month}
                        </div>
                        <div className="font-mono text-[10px] text-slate-400 tabular-nums">
                          {formatEur(m.frIncome - m.frExpense, privacy)}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </section>
          );
        }

        if (cardId === 'home_recent_tx') {
          return (
            <UniversalDataCard
              key={cardId}
              cardId="home_recent_tx"
              title="Synchronized Ledger (Incomes & Expenses)"
              subtitle="Switch to Excel mode for inline cell editing, sorting, formulas, and .xlsx export"
              rows={combinedTransactions}
              columns={txColumns}
              config={settings.cardConfigs?.['home_recent_tx']}
              privacyBlur={privacy}
              onConfigChange={(patch) => updateCardConfig('home_recent_tx', patch)}
              onUpdateCell={async (rowId, key, val) => {
                const target = combinedTransactions.find((r) => r.id === rowId);
                if (!target) return;
                await upsertRecord(
                  target.flowType === 'Income' ? 'incomes' : 'expenses',
                  {[key]: val},
                  rowId,
                );
              }}
              onBulkDelete={async (ids) => {
                for (const id of ids) {
                  const target = combinedTransactions.find((r) => r.id === id);
                  if (target) {
                    await deleteRecord(
                      target.flowType === 'Income' ? 'incomes' : 'expenses',
                      id,
                      target.title,
                    );
                  }
                }
              }}
              onImportRows={async (parsed) => {
                await bulkUpsertRecords(
                  'expenses',
                  parsed.map((r) => ({
                    title: String(r.Description || r.title || 'Imported Entry'),
                    category: String(r.Category || r.category || 'General'),
                    region: String(r.Region || 'FR') === 'BD' ? 'BD' : 'FR',
                    currency: String(r.Region || 'FR') === 'BD' ? 'BDT' : 'EUR',
                    amount: Number(r.Amount || r.amount || 0),
                    date: String(r.Date || new Date().toISOString().slice(0, 10)),
                  })),
                );
              }}
              onAddNew={() => onOpenRecordModal('expenses', 'FR')}
            />
          );
        }

        if (cardId === 'home_goals_summary') {
          return (
            <UniversalDataCard
              key={cardId}
              cardId="home_goals_summary"
              title="Savings & Emergency Goals"
              rows={goals}
              columns={goalColumns}
              config={settings.cardConfigs?.['home_goals_summary']}
              privacyBlur={privacy}
              onConfigChange={(patch) => updateCardConfig('home_goals_summary', patch)}
              onUpdateCell={async (rowId, key, val) => {
                await upsertRecord('goals', {[key]: val}, rowId);
              }}
              onAddNew={() => onOpenRecordModal('goals', 'FR')}
              renderCardItem={(g) => {
                const pct =
                  g.targetAmount > 0
                    ? Math.min(100, Math.round((g.currentAmount / g.targetAmount) * 100))
                    : 0;
                return (
                  <div className="rounded-xl border border-slate-200/80 bg-slate-50/70 p-4 dark:border-slate-800 dark:bg-slate-950/40">
                    <div className="flex items-center justify-between text-xs text-slate-500">
                      <span>
                        {g.region} · {g.category}
                      </span>
                      <span className="font-mono font-semibold tabular-nums">{pct}%</span>
                    </div>
                    <div className="mt-1 font-display text-sm font-semibold text-slate-900 dark:text-slate-100">
                      {g.title}
                    </div>
                    <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800">
                      <div
                        style={{width: `${pct}%`}}
                        className="h-full rounded-full bg-blue-600"
                      />
                    </div>
                    <div className="mt-2 flex justify-between font-mono text-xs text-slate-600 tabular-nums dark:text-slate-300">
                      <span>
                        {g.currency === 'BDT'
                          ? formatBdt(g.currentAmount, privacy)
                          : formatEur(g.currentAmount, privacy)}
                      </span>
                      <span>
                        {g.currency === 'BDT'
                          ? formatBdt(g.targetAmount, privacy)
                          : formatEur(g.targetAmount, privacy)}
                      </span>
                    </div>
                  </div>
                );
              }}
            />
          );
        }

        if (cardId === 'home_bills_upcoming') {
          return (
            <section
              key={cardId}
              className="rounded-2xl border border-slate-200/90 bg-white/85 p-5 shadow-xs backdrop-blur-md dark:border-slate-800 dark:bg-slate-900/80">
              <div className="flex items-center justify-between">
                <h3 className="font-display text-base font-semibold text-slate-900 dark:text-slate-100">
                  Upcoming Recurring Bills &amp; Unpaid France Splits
                </h3>
                <button
                  type="button"
                  onClick={() => setActiveSection('calendar')}
                  className="text-xs font-medium text-blue-600 hover:underline">
                  Calendar View
                </button>
              </div>
              {upcomingBills.length === 0 ? (
                <p className="mt-3 text-xs text-slate-500">
                  No pending or recurring France bills flagged.
                </p>
              ) : (
                <div className="mt-3 divide-y divide-slate-100 dark:divide-slate-800">
                  {upcomingBills.slice(0, 6).map((b) => (
                    <div key={b.id} className="flex items-center justify-between py-2.5 text-xs">
                      <div>
                        <span className="font-medium text-slate-900 dark:text-slate-100">
                          {b.title}
                        </span>
                        <span className="ml-2 text-slate-400">
                          {b.paymentStatus} · {b.date}
                        </span>
                      </div>
                      <span className="font-mono font-semibold text-slate-900 tabular-nums dark:text-slate-100">
                        {formatEur(b.amount, privacy)}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </section>
          );
        }

        return null;
      })}
    </div>
  );
};
