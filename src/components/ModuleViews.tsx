import React from 'react';
import {Plus} from 'lucide-react';
import {useWallet} from '../context/WalletContext';
import {formatBdt, formatEur} from '../utils/i18n';
import {RecordModalKind} from './RecordModal';
import {ColumnDef, UniversalDataCard} from './UniversalDataCard';

export const IncomesModuleView: React.FC<{
  onOpenRecordModal: (kind: RecordModalKind, region?: 'FR' | 'BD') => void;
}> = ({onOpenRecordModal}) => {
  const {incomes, settings, updateCardConfig, upsertRecord, deleteRecord, bulkUpsertRecords} =
    useWallet();
  const privacy = Boolean(settings.privacyBlur);

  const cols: ColumnDef[] = [
    {key: 'title', label: 'Income Source', format: 'text'},
    {key: 'region', label: 'Region', format: 'text'},
    {key: 'category', label: 'Category', format: 'text'},
    {key: 'amount', label: 'Amount', format: 'currency', currencyKey: 'currency', align: 'right'},
    {key: 'date', label: 'Date', format: 'date'},
    {key: 'status', label: 'Status', format: 'text'},
    {key: 'recurring', label: 'Recurring', format: 'text'},
  ];

  return (
    <UniversalDataCard
      cardId="mod_incomes"
      title="Income Management (France EUR & Bangladesh BDT)"
      subtitle="Salary history, CAF allowances, bonuses, and recurring income streams"
      rows={incomes}
      columns={cols}
      config={settings.cardConfigs?.['mod_incomes']}
      privacyBlur={privacy}
      onConfigChange={(p) => updateCardConfig('mod_incomes', p)}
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
            title: String(r['Income Source'] || r.title || 'Income'),
            region: String(r.Region || 'FR') === 'BD' ? 'BD' : 'FR',
            currency: String(r.Region || 'FR') === 'BD' ? 'BDT' : 'EUR',
            category: String(r.Category || 'Salary'),
            amount: Number(r.Amount || r.amount || 0),
            date: String(r.Date || new Date().toISOString().slice(0, 10)),
          })),
        );
      }}
      onAddNew={() => onOpenRecordModal('incomes', 'FR')}
    />
  );
};

export const ExpensesModuleView: React.FC<{
  onOpenRecordModal: (kind: RecordModalKind, region?: 'FR' | 'BD') => void;
}> = ({onOpenRecordModal}) => {
  const {expenses, settings, updateCardConfig, upsertRecord, deleteRecord, bulkUpsertRecords} =
    useWallet();
  const privacy = Boolean(settings.privacyBlur);

  const cols: ColumnDef[] = [
    {key: 'title', label: 'Expense Details', format: 'text'},
    {key: 'vendor', label: 'Vendor', format: 'text'},
    {key: 'region', label: 'Region', format: 'text'},
    {key: 'category', label: 'Category', format: 'text'},
    {key: 'expenseType', label: 'Fixed/Var', format: 'text'},
    {key: 'amount', label: 'Amount', format: 'currency', currencyKey: 'currency', align: 'right'},
    {key: 'paymentStatus', label: 'Status', format: 'text'},
    {key: 'date', label: 'Date', format: 'date'},
  ];

  return (
    <UniversalDataCard
      cardId="mod_expenses"
      title="Expense Management (Fixed, Variable & Split Bills)"
      subtitle="Inline Excel editing, bulk categorization, and Payé/Partiel/Impayé tracking"
      rows={expenses}
      columns={cols}
      config={settings.cardConfigs?.['mod_expenses']}
      privacyBlur={privacy}
      onConfigChange={(p) => updateCardConfig('mod_expenses', p)}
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
            title: String(r['Expense Details'] || r.title || 'Expense'),
            vendor: String(r.Vendor || ''),
            region: String(r.Region || 'FR') === 'BD' ? 'BD' : 'FR',
            currency: String(r.Region || 'FR') === 'BD' ? 'BDT' : 'EUR',
            category: String(r.Category || 'General'),
            amount: Number(r.Amount || r.amount || 0),
            paymentStatus: String(r.Status || 'Payé'),
            date: String(r.Date || new Date().toISOString().slice(0, 10)),
          })),
        );
      }}
      onAddNew={() => onOpenRecordModal('expenses', 'FR')}
    />
  );
};

export const InvestmentsModuleView: React.FC<{
  onOpenRecordModal: (kind: RecordModalKind, region?: 'FR' | 'BD') => void;
}> = ({onOpenRecordModal}) => {
  const {investments, settings, updateCardConfig, upsertRecord, deleteRecord} = useWallet();
  const privacy = Boolean(settings.privacyBlur);

  const cols: ColumnDef[] = [
    {key: 'name', label: 'Instrument', format: 'text'},
    {key: 'type', label: 'Type', format: 'text'},
    {key: 'institution', label: 'Institution', format: 'text'},
    {key: 'region', label: 'Region', format: 'text'},
    {key: 'principal', label: 'Principal', format: 'currency', currencyKey: 'currency', align: 'right'},
    {key: 'currentValue', label: 'Current Value', format: 'currency', currencyKey: 'currency', align: 'right'},
    {key: 'annualRatePct', label: 'Rate %', format: 'percent', align: 'right'},
    {key: 'maturityDate', label: 'Maturity', format: 'date'},
  ];

  return (
    <UniversalDataCard
      cardId="mod_investments"
      title="Investment Portfolio (DPS, Sanchaypatra, FDR, Mutual Funds & Shares)"
      accentRegion="BD"
      rows={investments}
      columns={cols}
      config={settings.cardConfigs?.['mod_investments']}
      privacyBlur={privacy}
      onConfigChange={(p) => updateCardConfig('mod_investments', p)}
      onUpdateCell={async (id, key, val) => {
        await upsertRecord('investments', {[key]: val}, id);
      }}
      onBulkDelete={async (ids) => {
        for (const id of ids) await deleteRecord('investments', id);
      }}
      onAddNew={() => onOpenRecordModal('investments', 'BD')}
    />
  );
};

export const GoalsLoansModuleView: React.FC<{
  onOpenRecordModal: (kind: RecordModalKind, region?: 'FR' | 'BD') => void;
}> = ({onOpenRecordModal}) => {
  const {goals, loans, settings, updateCardConfig, upsertRecord, deleteRecord} = useWallet();
  const privacy = Boolean(settings.privacyBlur);

  const goalCols: ColumnDef[] = [
    {key: 'title', label: 'Goal', format: 'text'},
    {key: 'category', label: 'Category', format: 'text'},
    {key: 'region', label: 'Region', format: 'text'},
    {key: 'currentAmount', label: 'Saved', format: 'currency', currencyKey: 'currency', align: 'right'},
    {key: 'targetAmount', label: 'Target', format: 'currency', currencyKey: 'currency', align: 'right'},
    {key: 'deadline', label: 'Deadline', format: 'date'},
  ];

  const loanCols: ColumnDef[] = [
    {key: 'title', label: 'Loan', format: 'text'},
    {key: 'lender', label: 'Lender', format: 'text'},
    {key: 'region', label: 'Region', format: 'text'},
    {key: 'remainingBalance', label: 'Remaining', format: 'currency', currencyKey: 'currency', align: 'right'},
    {key: 'monthlyEmi', label: 'Monthly EMI', format: 'currency', currencyKey: 'currency', align: 'right'},
    {key: 'interestRatePct', label: 'Rate %', format: 'percent', align: 'right'},
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="font-display text-xl font-bold text-slate-900 dark:text-slate-100">
          Savings Goals, Emergency Funds &amp; Loans
        </h2>
        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => onOpenRecordModal('loans', 'FR')}
            className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200">
            <Plus className="h-3.5 w-3.5" />
            <span>Add Loan</span>
          </button>
          <button
            type="button"
            onClick={() => onOpenRecordModal('goals', 'FR')}
            className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-blue-600 px-3.5 text-xs font-medium text-white hover:bg-blue-700">
            <Plus className="h-3.5 w-3.5" />
            <span>Add Savings Goal</span>
          </button>
        </div>
      </div>

      <UniversalDataCard
        cardId="mod_goals"
        title="Savings & Emergency Fund Goals"
        rows={goals}
        columns={goalCols}
        config={settings.cardConfigs?.['mod_goals']}
        privacyBlur={privacy}
        onConfigChange={(p) => updateCardConfig('mod_goals', p)}
        onUpdateCell={async (id, key, val) => {
          await upsertRecord('goals', {[key]: val}, id);
        }}
        onBulkDelete={async (ids) => {
          for (const id of ids) await deleteRecord('goals', id);
        }}
        onAddNew={() => onOpenRecordModal('goals', 'FR')}
        renderCardItem={(g) => {
          const pct =
            g.targetAmount > 0 ? Math.min(100, Math.round((g.currentAmount / g.targetAmount) * 100)) : 0;
          return (
            <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 dark:border-slate-800 dark:bg-slate-950/40">
              <div className="flex justify-between text-xs text-slate-500">
                <span>
                  {g.region} · {g.category}
                </span>
                <span className="font-mono font-semibold tabular-nums">{pct}%</span>
              </div>
              <div className="mt-1 font-display text-sm font-semibold text-slate-900 dark:text-slate-100">
                {g.title}
              </div>
              <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800">
                <div style={{width: `${pct}%`}} className="h-full rounded-full bg-blue-600" />
              </div>
              <div className="mt-2 flex justify-between font-mono text-xs tabular-nums">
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

      <UniversalDataCard
        cardId="mod_loans"
        title="Loans & EMI Liabilities"
        rows={loans}
        columns={loanCols}
        config={settings.cardConfigs?.['mod_loans']}
        privacyBlur={privacy}
        onConfigChange={(p) => updateCardConfig('mod_loans', p)}
        onUpdateCell={async (id, key, val) => {
          await upsertRecord('loans', {[key]: val}, id);
        }}
        onBulkDelete={async (ids) => {
          for (const id of ids) await deleteRecord('loans', id);
        }}
        onAddNew={() => onOpenRecordModal('loans', 'FR')}
      />
    </div>
  );
};
