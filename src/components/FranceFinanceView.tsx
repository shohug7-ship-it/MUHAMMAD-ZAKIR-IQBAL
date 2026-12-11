import React, {useMemo, useState} from 'react';
import {AlertCircle, Calendar, CheckCircle2, Plus} from 'lucide-react';
import {useWallet} from '../context/WalletContext';
import {formatEur} from '../utils/i18n';
import {RecordModalKind} from './RecordModal';
import {ColumnDef, UniversalDataCard} from './UniversalDataCard';

interface FranceFinanceViewProps {
  onOpenRecordModal: (kind: RecordModalKind, region?: 'FR' | 'BD') => void;
}

export const FranceFinanceView: React.FC<FranceFinanceViewProps> = ({
  onOpenRecordModal,
}) => {
  const {
    incomes,
    expenses,
    monthlyBudgets,
    settings,
    updateCardConfig,
    upsertRecord,
    deleteRecord,
    bulkUpsertRecords,
  } = useWallet();

  const privacy = Boolean(settings.privacyBlur);
  const [selectedMonth, setSelectedMonth] = useState<string>('ALL');
  const [statusFilter, setStatusFilter] = useState<'ALL' | 'Payé' | 'Partiel' | 'Impayé'>('ALL');
  const [cafEstimate, setCafEstimate] = useState(215);
  const [salaryBase, setSalaryBase] = useState(2400);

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
        (e) =>
          e.region === 'FR' &&
          (selectedMonth === 'ALL' || e.monthTag === selectedMonth) &&
          (statusFilter === 'ALL' || e.paymentStatus === statusFilter),
      ),
    [expenses, selectedMonth, statusFilter],
  );

  const frBudgets = useMemo(
    () => monthlyBudgets.filter((b) => b.region === 'FR'),
    [monthlyBudgets],
  );

  const months = useMemo(() => {
    const s = new Set<string>();
    expenses.filter((e) => e.region === 'FR').forEach((e) => e.monthTag && s.add(e.monthTag));
    incomes.filter((i) => i.region === 'FR').forEach((i) => i.monthTag && s.add(i.monthTag));
    return ['ALL', ...Array.from(s).sort().reverse()];
  }, [expenses, incomes]);

  // Payé / Partiel / Impayé Split Metrics (EUR)
  const splitTotals = useMemo(() => {
    let total = 0;
    let paid = 0;
    let partialRemaining = 0;
    let unpaid = 0;
    for (const e of frExpenses) {
      total += e.amount;
      if (e.paymentStatus === 'Payé') {
        paid += e.amount;
      } else if (e.paymentStatus === 'Partiel') {
        const p = e.paidAmount ?? 0;
        paid += p;
        partialRemaining += Math.max(0, e.amount - p);
      } else {
        unpaid += e.amount;
      }
    }
    return {total, paid, partialRemaining, unpaid};
  }, [frExpenses]);

  // Vendor Heatmap & Duplicate Detection
  const vendorBreakdown = useMemo(() => {
    const map = new Map<string, {vendor: string; total: number; count: number}>();
    for (const e of frExpenses) {
      const v = e.vendor || e.title || 'Other';
      const cur = map.get(v) ?? {vendor: v, total: 0, count: 0};
      cur.total += e.amount;
      cur.count += 1;
      map.set(v, cur);
    }
    return Array.from(map.values()).sort((a, b) => b.total - a.total);
  }, [frExpenses]);

  const duplicateAlerts = useMemo(() => {
    const seen = new Map<string, number>();
    const dupes: string[] = [];
    for (const e of frExpenses) {
      const key = `${e.title.toLowerCase()}|${e.amount}|${e.date}`;
      const c = (seen.get(key) ?? 0) + 1;
      seen.set(key, c);
      if (c === 2) dupes.push(`${e.title} (${formatEur(e.amount, privacy)}) on ${e.date}`);
    }
    return dupes;
  }, [frExpenses, privacy]);

  const incomeCols: ColumnDef[] = [
    {key: 'title', label: 'Source', format: 'text'},
    {key: 'category', label: 'Category', format: 'text'},
    {key: 'amount', label: 'Amount (EUR)', format: 'currency', defaultCurrency: 'EUR', align: 'right'},
    {key: 'date', label: 'Date', format: 'date'},
    {key: 'monthTag', label: 'Month', format: 'text'},
    {key: 'status', label: 'Status', format: 'text'},
  ];

  const expenseCols: ColumnDef[] = [
    {key: 'title', label: 'Expense Details', format: 'text'},
    {key: 'vendor', label: 'Vendor', format: 'text'},
    {key: 'category', label: 'Category', format: 'text'},
    {key: 'expenseType', label: 'Type', format: 'text'},
    {key: 'amount', label: 'Total (EUR)', format: 'currency', defaultCurrency: 'EUR', align: 'right'},
    {key: 'paidAmount', label: 'Paid (EUR)', format: 'currency', defaultCurrency: 'EUR', align: 'right'},
    {key: 'paymentStatus', label: 'Status', format: 'text'},
    {key: 'date', label: 'Date', format: 'date'},
  ];

  const budgetCols: ColumnDef[] = [
    {key: 'category', label: 'Category', format: 'text'},
    {key: 'limitAmount', label: 'Monthly Cap (EUR)', format: 'currency', defaultCurrency: 'EUR', align: 'right'},
    {key: 'rolloverAmount', label: 'Rollover (EUR)', format: 'currency', defaultCurrency: 'EUR', align: 'right'},
    {key: 'monthTag', label: 'Month', format: 'text'},
  ];

  const cardOrder = settings.franceCardOrder?.length
    ? settings.franceCardOrder
    : ['fr_income_ledger', 'fr_expense_ledger', 'fr_budget_caps', 'fr_caf_forecast', 'fr_vendor_heatmap'];

  const totalFrIncome = frIncomes.reduce((s, r) => s + r.amount, 0);

  return (
    <div className="space-y-6">
      {/* France Header Controls */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="text-xs text-slate-500 dark:text-slate-400">
            France Budget Suite · Strictly EUR (€)
          </div>
          <h2 className="font-display text-xl font-bold text-slate-900 dark:text-slate-100">
            France Income, Expenses &amp; Rollover Ledger
          </h2>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            value={selectedMonth}
            onChange={(e) => setSelectedMonth(e.target.value)}
            aria-label="Filter France month"
            className="h-9 rounded-lg border border-slate-200 bg-white px-3 text-xs font-medium dark:border-slate-800 dark:bg-slate-900">
            {months.map((m) => (
              <option key={m} value={m}>
                {m === 'ALL' ? 'All Months' : m}
              </option>
            ))}
          </select>

          <div className="flex items-center gap-0.5 rounded-lg border border-slate-200 bg-white p-0.5 dark:border-slate-800 dark:bg-slate-900">
            {(['ALL', 'Payé', 'Partiel', 'Impayé'] as const).map((st) => (
              <button
                key={st}
                type="button"
                onClick={() => setStatusFilter(st)}
                className={`rounded-md px-2.5 py-1 text-xs font-medium ${
                  statusFilter === st
                    ? 'bg-blue-600 text-white'
                    : 'text-slate-600 hover:text-slate-900 dark:text-slate-300'
                }`}>
                {st}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={() => onOpenRecordModal('expenses', 'FR')}
            className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-blue-600 px-3.5 text-xs font-medium text-white hover:bg-blue-700">
            <Plus className="h-3.5 w-3.5" />
            <span>Add EUR Expense</span>
          </button>
        </div>
      </div>

      {/* France EUR KPI Summary Strip */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
          <div className="text-xs text-slate-500">Total France Income EUR</div>
          <div className="mt-1.5 font-mono text-xl font-bold text-emerald-700 tabular-nums dark:text-emerald-400">
            {formatEur(totalFrIncome, privacy)}
          </div>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
          <div className="text-xs text-slate-500">Total Expenses EUR</div>
          <div className="mt-1.5 font-mono text-xl font-bold text-slate-900 tabular-nums dark:text-slate-100">
            {formatEur(splitTotals.total, privacy)}
          </div>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
          <div className="text-xs text-slate-500">Payé (Cleared)</div>
          <div className="mt-1.5 font-mono text-xl font-bold text-blue-600 tabular-nums">
            {formatEur(splitTotals.paid, privacy)}
          </div>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
          <div className="text-xs text-slate-500">Partiel + Impayé Due</div>
          <div className="mt-1.5 font-mono text-xl font-bold text-amber-600 tabular-nums">
            {formatEur(splitTotals.partialRemaining + splitTotals.unpaid, privacy)}
          </div>
        </div>
      </div>

      {duplicateAlerts.length > 0 && (
        <div className="flex items-start gap-2.5 rounded-xl border border-amber-300 bg-amber-50 px-4 py-3 text-xs text-amber-900 dark:border-amber-800 dark:bg-amber-950/60 dark:text-amber-200">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
          <div>
            <span className="font-semibold">Duplicate Detection:</span> Potential repeated entries
            found: {duplicateAlerts.join('; ')}
          </div>
        </div>
      )}

      {/* Ordered France Modules */}
      {cardOrder.map((cardId) => {
        if (cardId === 'fr_income_ledger') {
          return (
            <UniversalDataCard
              key={cardId}
              cardId="fr_income_ledger"
              title="France Income Ledger (EUR)"
              subtitle="Salary, CAF allowances, freelance & recurring EUR inflows"
              accentRegion="FR"
              rows={frIncomes}
              columns={incomeCols}
              config={settings.cardConfigs?.['fr_income_ledger']}
              privacyBlur={privacy}
              onConfigChange={(p) => updateCardConfig('fr_income_ledger', p)}
              onUpdateCell={async (id, key, val) => {
                await upsertRecord('incomes', {[key]: val}, id);
              }}
              onBulkDelete={async (ids) => {
                for (const id of ids) await deleteRecord('incomes', id);
              }}
              onImportRows={async (parsed) => {
                await bulkUpsertRecords(
                  'incomes',
                  parsed.map((r) => ({
                    title: String(r.Source || r.title || 'FR Income'),
                    category: String(r.Category || 'Salary'),
                    region: 'FR',
                    currency: 'EUR',
                    amount: Number(r['Amount (EUR)'] || r.amount || 0),
                    date: String(r.Date || new Date().toISOString().slice(0, 10)),
                  })),
                );
              }}
              onAddNew={() => onOpenRecordModal('incomes', 'FR')}
            />
          );
        }

        if (cardId === 'fr_expense_ledger') {
          return (
            <UniversalDataCard
              key={cardId}
              cardId="fr_expense_ledger"
              title="Expense Details EUR (Payé / Partiel / Impayé)"
              subtitle="Full Navigo, Loyer, EDF/Engie, groceries & split payment tracker"
              accentRegion="FR"
              rows={frExpenses}
              columns={expenseCols}
              config={settings.cardConfigs?.['fr_expense_ledger']}
              privacyBlur={privacy}
              onConfigChange={(p) => updateCardConfig('fr_expense_ledger', p)}
              onUpdateCell={async (id, key, val) => {
                await upsertRecord('expenses', {[key]: val}, id);
              }}
              onBulkUpdate={async (ids, patch) => {
                for (const id of ids) await upsertRecord('expenses', patch, id);
              }}
              onBulkDelete={async (ids) => {
                for (const id of ids) await deleteRecord('expenses', id);
              }}
              onImportRows={async (parsed) => {
                await bulkUpsertRecords(
                  'expenses',
                  parsed.map((r) => ({
                    title: String(r['Expense Details'] || r.title || 'FR Expense'),
                    vendor: String(r.Vendor || r.vendor || ''),
                    category: String(r.Category || 'General'),
                    region: 'FR',
                    currency: 'EUR',
                    amount: Number(r['Total (EUR)'] || r.amount || 0),
                    paymentStatus: String(r.Status || 'Payé'),
                    date: String(r.Date || new Date().toISOString().slice(0, 10)),
                  })),
                );
              }}
              onAddNew={() => onOpenRecordModal('expenses', 'FR')}
            />
          );
        }

        if (cardId === 'fr_budget_caps') {
          return (
            <UniversalDataCard
              key={cardId}
              cardId="fr_budget_caps"
              title="France Category Caps & Rollover Ledger"
              accentRegion="FR"
              rows={frBudgets}
              columns={budgetCols}
              config={settings.cardConfigs?.['fr_budget_caps']}
              privacyBlur={privacy}
              onConfigChange={(p) => updateCardConfig('fr_budget_caps', p)}
              onUpdateCell={async (id, key, val) => {
                await upsertRecord('monthly_budgets', {[key]: val}, id);
              }}
              onAddNew={() => onOpenRecordModal('monthly_budgets', 'FR')}
              renderCardItem={(b) => {
                const spent = frExpenses
                  .filter((e) => e.category.toLowerCase() === b.category.toLowerCase())
                  .reduce((s, e) => s + e.amount, 0);
                const cap = b.limitAmount + (b.rolloverAmount ?? 0);
                const pct = cap > 0 ? Math.min(100, Math.round((spent / cap) * 100)) : 0;
                return (
                  <div className="rounded-xl border border-slate-200/80 bg-slate-50/70 p-4 dark:border-slate-800 dark:bg-slate-950/40">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-semibold text-slate-900 dark:text-slate-100">
                        {b.category}
                      </span>
                      <span
                        className={`font-mono font-semibold tabular-nums ${
                          pct >= 95 ? 'text-rose-600' : 'text-slate-600 dark:text-slate-300'
                        }`}>
                        {pct}%
                      </span>
                    </div>
                    <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800">
                      <div
                        style={{width: `${pct}%`}}
                        className={`h-full rounded-full ${
                          pct >= 95 ? 'bg-rose-600' : pct >= 75 ? 'bg-amber-500' : 'bg-blue-600'
                        }`}
                      />
                    </div>
                    <div className="mt-2 flex justify-between font-mono text-[11px] text-slate-500 tabular-nums">
                      <span>Spent: {formatEur(spent, privacy)}</span>
                      <span>Cap: {formatEur(cap, privacy)}</span>
                    </div>
                  </div>
                );
              }}
            />
          );
        }

        if (cardId === 'fr_caf_forecast') {
          return (
            <section
              key={cardId}
              className="grid grid-cols-1 gap-4 lg:grid-cols-2">
              <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
                <div className="flex items-center gap-2 text-xs text-slate-500">
                  <Calendar className="h-3.5 w-3.5" />
                  <span>CAF &amp; Net Salary Forecast (EUR)</span>
                </div>
                <h3 className="mt-1 font-display text-base font-semibold text-slate-900 dark:text-slate-100">
                  Monthly Net Runway Estimator
                </h3>
                <div className="mt-4 grid grid-cols-2 gap-3 text-xs">
                  <label>
                    <span className="text-slate-500">Expected Salary (EUR)</span>
                    <input
                      type="number"
                      value={salaryBase}
                      onChange={(e) => setSalaryBase(Number(e.target.value) || 0)}
                      className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 font-mono dark:border-slate-700 dark:bg-slate-800"
                    />
                  </label>
                  <label>
                    <span className="text-slate-500">CAF / APL Aid (EUR)</span>
                    <input
                      type="number"
                      value={cafEstimate}
                      onChange={(e) => setCafEstimate(Number(e.target.value) || 0)}
                      className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 font-mono dark:border-slate-700 dark:bg-slate-800"
                    />
                  </label>
                </div>
                <div className="mt-4 flex items-center justify-between rounded-xl bg-slate-50 p-3.5 dark:bg-slate-950/60">
                  <span className="text-xs text-slate-600 dark:text-slate-300">
                    Projected Monthly Surplus after Current Expenses
                  </span>
                  <span className="font-mono text-base font-bold text-blue-600 tabular-nums">
                    {formatEur(salaryBase + cafEstimate - splitTotals.total, privacy)}
                  </span>
                </div>
              </div>

              <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
                <div className="flex items-center gap-2 text-xs text-slate-500">
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  <span>Vendor Spending Heatmap (EUR)</span>
                </div>
                <h3 className="mt-1 font-display text-base font-semibold text-slate-900 dark:text-slate-100">
                  Top France Merchants
                </h3>
                {vendorBreakdown.length === 0 ? (
                  <p className="mt-4 text-xs text-slate-500">
                    No vendor records yet for this filter.
                  </p>
                ) : (
                  <div className="mt-3 space-y-2.5">
                    {vendorBreakdown.slice(0, 5).map((v) => {
                      const share =
                        splitTotals.total > 0
                          ? Math.round((v.total / splitTotals.total) * 100)
                          : 0;
                      return (
                        <div key={v.vendor} className="text-xs">
                          <div className="flex justify-between">
                            <span className="font-medium text-slate-800 dark:text-slate-200">
                              {v.vendor} ({v.count}x)
                            </span>
                            <span className="font-mono font-semibold tabular-nums">
                              {formatEur(v.total, privacy)} · {share}%
                            </span>
                          </div>
                          <div className="mt-1 h-1.5 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                            <div
                              style={{width: `${share}%`}}
                              className="h-full rounded-full bg-blue-600"
                            />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </section>
          );
        }

        return null;
      })}
    </div>
  );
};
