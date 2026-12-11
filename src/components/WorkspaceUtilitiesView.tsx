import React, {useMemo, useRef, useState} from 'react';
import {
  ArrowDown,
  ArrowUp,
  Check,
  Database,
  Download,
  FileSpreadsheet,
  Plus,
  ShieldCheck,
  Trash2,
  Upload,
} from 'lucide-react';
import {DEFAULT_SIDEBAR_ORDER, DEFAULT_STUDIO_THEME, useWallet} from '../context/WalletContext';
import {FIREBASE_META} from '../firebase';
import {AppLanguage, CustomColumnDef, NavSection} from '../types/wallet';
import {exportWorkbookMultiSheet} from '../utils/excelUtils';
import {formatBdt, formatEur, t} from '../utils/i18n';
import {PWAInstallButton} from './PWAInstallButton';
import {RecordModalKind} from './RecordModal';
import {ColumnDef, UniversalDataCard} from './UniversalDataCard';

/* ===================== EXCEL WORKSPACE ===================== */
export const ExcelWorkspaceView: React.FC<{
  onOpenRecordModal: (kind: RecordModalKind, region?: 'FR' | 'BD') => void;
}> = ({onOpenRecordModal}) => {
  const {
    incomes,
    expenses,
    investments,
    remittances,
    bankAccounts,
    loans,
    goals,
    monthlyBudgets,
    customTables,
    settings,
    updateCardConfig,
    upsertRecord,
    deleteRecord,
    bulkUpsertRecords,
  } = useWallet();

  const [activeSheet, setActiveSheet] = useState<
    | 'incomes'
    | 'expenses'
    | 'investments'
    | 'remittances'
    | 'bank_accounts'
    | 'loans'
    | 'goals'
    | 'monthly_budgets'
  >('expenses');
  const [newTableName, setNewTableName] = useState('');
  const [newColText, setNewColText] = useState('Item, Amount, Status');
  const privacy = Boolean(settings.privacyBlur);

  const sheetSpec: Record<
    typeof activeSheet,
    {title: string; rows: Array<{id: string; [k: string]: unknown}>; cols: ColumnDef[]}
  > = {
    incomes: {
      title: 'Incomes Master Sheet',
      rows: incomes,
      cols: [
        {key: 'title', label: 'Source', format: 'text'},
        {key: 'region', label: 'Region', format: 'text'},
        {key: 'category', label: 'Category', format: 'text'},
        {key: 'amount', label: 'Amount', format: 'currency', currencyKey: 'currency', align: 'right'},
        {key: 'date', label: 'Date', format: 'date'},
        {key: 'status', label: 'Status', format: 'text'},
      ],
    },
    expenses: {
      title: 'Expenses Master Sheet',
      rows: expenses,
      cols: [
        {key: 'title', label: 'Title', format: 'text'},
        {key: 'vendor', label: 'Vendor', format: 'text'},
        {key: 'region', label: 'Region', format: 'text'},
        {key: 'category', label: 'Category', format: 'text'},
        {key: 'amount', label: 'Amount', format: 'currency', currencyKey: 'currency', align: 'right'},
        {key: 'paymentStatus', label: 'Status', format: 'text'},
        {key: 'date', label: 'Date', format: 'date'},
      ],
    },
    investments: {
      title: 'Investments Master Sheet',
      rows: investments,
      cols: [
        {key: 'name', label: 'Instrument', format: 'text'},
        {key: 'type', label: 'Type', format: 'text'},
        {key: 'institution', label: 'Institution', format: 'text'},
        {key: 'principal', label: 'Principal', format: 'currency', currencyKey: 'currency', align: 'right'},
        {key: 'currentValue', label: 'Current Value', format: 'currency', currencyKey: 'currency', align: 'right'},
        {key: 'annualRatePct', label: 'Rate %', format: 'percent', align: 'right'},
      ],
    },
    remittances: {
      title: 'Remittances Master Sheet',
      rows: remittances,
      cols: [
        {key: 'date', label: 'Date', format: 'date'},
        {key: 'channel', label: 'Channel', format: 'text'},
        {key: 'sentEur', label: 'Sent EUR', format: 'currency', defaultCurrency: 'EUR', align: 'right'},
        {key: 'receivedBdt', label: 'Received BDT', format: 'currency', defaultCurrency: 'BDT', align: 'right'},
        {key: 'incentiveBdt', label: '2.5% Incentive', format: 'currency', defaultCurrency: 'BDT', align: 'right'},
      ],
    },
    bank_accounts: {
      title: 'Bank Accounts Ledger',
      rows: bankAccounts,
      cols: [
        {key: 'bankName', label: 'Bank', format: 'text'},
        {key: 'accountName', label: 'Account', format: 'text'},
        {key: 'region', label: 'Region', format: 'text'},
        {key: 'balance', label: 'Balance', format: 'currency', currencyKey: 'currency', align: 'right'},
      ],
    },
    loans: {
      title: 'Loans & EMIs Sheet',
      rows: loans,
      cols: [
        {key: 'title', label: 'Loan', format: 'text'},
        {key: 'lender', label: 'Lender', format: 'text'},
        {key: 'remainingBalance', label: 'Remaining', format: 'currency', currencyKey: 'currency', align: 'right'},
        {key: 'monthlyEmi', label: 'Monthly EMI', format: 'currency', currencyKey: 'currency', align: 'right'},
        {key: 'interestRatePct', label: 'APR %', format: 'percent', align: 'right'},
      ],
    },
    goals: {
      title: 'Savings & Goals Sheet',
      rows: goals,
      cols: [
        {key: 'title', label: 'Goal', format: 'text'},
        {key: 'category', label: 'Category', format: 'text'},
        {key: 'currentAmount', label: 'Saved', format: 'currency', currencyKey: 'currency', align: 'right'},
        {key: 'targetAmount', label: 'Target', format: 'currency', currencyKey: 'currency', align: 'right'},
        {key: 'deadline', label: 'Deadline', format: 'date'},
      ],
    },
    monthly_budgets: {
      title: 'Monthly Budgets Sheet',
      rows: monthlyBudgets,
      cols: [
        {key: 'category', label: 'Category', format: 'text'},
        {key: 'region', label: 'Region', format: 'text'},
        {key: 'limitAmount', label: 'Limit', format: 'currency', currencyKey: 'currency', align: 'right'},
        {key: 'rolloverAmount', label: 'Rollover', format: 'currency', currencyKey: 'currency', align: 'right'},
        {key: 'monthTag', label: 'Month', format: 'text'},
      ],
    },
  };

  const current = sheetSpec[activeSheet];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="text-xs text-slate-500">Universal Spreadsheet Engine</div>
          <h2 className="font-display text-xl font-bold text-slate-900 dark:text-slate-100">
            Excel Workspace &amp; Custom Sheet Builder
          </h2>
        </div>

        <button
          type="button"
          onClick={() =>
            exportWorkbookMultiSheet(`fr-wallet-workbook-${new Date().toISOString().slice(0, 10)}.xlsx`, [
              {sheetName: 'Incomes', rows: incomes},
              {sheetName: 'Expenses', rows: expenses},
              {sheetName: 'Investments', rows: investments},
              {sheetName: 'Remittances', rows: remittances},
              {sheetName: 'Bank Accounts', rows: bankAccounts},
              {sheetName: 'Loans', rows: loans},
              {sheetName: 'Goals', rows: goals},
              {sheetName: 'Budgets', rows: monthlyBudgets},
            ])
          }
          className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-emerald-600 px-3.5 text-xs font-medium text-white hover:bg-emerald-700">
          <FileSpreadsheet className="h-3.5 w-3.5" />
          <span>Export All 8 Sheets (.XLSX)</span>
        </button>
      </div>

      {/* Sheet Tabs */}
      <div className="flex flex-wrap gap-1 rounded-xl border border-slate-200 bg-white p-1 dark:border-slate-800 dark:bg-slate-900">
        {(Object.keys(sheetSpec) as Array<keyof typeof sheetSpec>).map((k) => (
          <button
            key={k}
            type="button"
            onClick={() => setActiveSheet(k)}
            className={`rounded-lg px-3 py-1.5 text-xs font-medium capitalize ${
              activeSheet === k
                ? 'bg-blue-600 text-white'
                : 'text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800'
            }`}>
            {k.replace('_', ' ')} ({sheetSpec[k].rows.length})
          </button>
        ))}
      </div>

      <UniversalDataCard
        cardId={`excel_${activeSheet}`}
        title={current.title}
        rows={current.rows}
        columns={current.cols}
        config={{...(settings.cardConfigs?.[`excel_${activeSheet}`] ?? {}), viewMode: settings.cardConfigs?.[`excel_${activeSheet}`]?.viewMode ?? 'excel'}}
        privacyBlur={privacy}
        onConfigChange={(p) => updateCardConfig(`excel_${activeSheet}`, p)}
        onUpdateCell={async (id, key, val) => {
          await upsertRecord(activeSheet, {[key]: val}, id);
        }}
        onBulkDelete={async (ids) => {
          for (const id of ids) await deleteRecord(activeSheet, id);
        }}
        onImportRows={async (parsed) => {
          await bulkUpsertRecords(activeSheet, parsed);
        }}
        onAddNew={() => onOpenRecordModal(activeSheet)}
      />

      {/* Custom Excel Table Builder */}
      <section className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
        <h3 className="font-display text-base font-semibold text-slate-900 dark:text-slate-100">
          Create Custom Excel Table (Synced to Cloud)
        </h3>
        <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-3">
          <input
            type="text"
            value={newTableName}
            onChange={(e) => setNewTableName(e.target.value)}
            placeholder="Table title (e.g. Paris Rent Split)"
            className="rounded-lg border border-slate-200 px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-800"
          />
          <input
            type="text"
            value={newColText}
            onChange={(e) => setNewColText(e.target.value)}
            placeholder="Comma-separated columns"
            className="rounded-lg border border-slate-200 px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-800"
          />
          <button
            type="button"
            onClick={async () => {
              if (!newTableName.trim()) return;
              const cols: CustomColumnDef[] = newColText
                .split(',')
                .map((s) => s.trim())
                .filter(Boolean)
                .map((label) => ({
                  key: label.toLowerCase().replace(/[^a-z0-9]+/g, '_'),
                  label,
                  format: /amount|price|cost|total/i.test(label) ? 'number' : 'text',
                }));
              await upsertRecord('custom_tables', {
                name: newTableName.trim(),
                columns: cols,
                rows: [{id: 'row_1', ...Object.fromEntries(cols.map((c) => [c.key, '']))}],
              });
              setNewTableName('');
            }}
            className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-slate-900 px-4 py-2 text-xs font-medium text-white hover:bg-slate-800 dark:bg-slate-100 dark:text-slate-900">
            <Plus className="h-3.5 w-3.5" />
            <span>Create Custom Table</span>
          </button>
        </div>

        {customTables.length > 0 && (
          <div className="mt-4 space-y-4">
            {customTables.map((tbl) => (
              <div
                key={tbl.id}
                className="rounded-xl border border-slate-200 p-4 dark:border-slate-800">
                <div className="flex items-center justify-between">
                  <h4 className="font-display text-sm font-semibold">{tbl.name}</h4>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={async () => {
                        const newRow: Record<string, string | number> = {
                          id: `r_${Date.now()}`,
                        };
                        tbl.columns.forEach((c) => (newRow[c.key] = ''));
                        await upsertRecord(
                          'custom_tables',
                          {rows: [...(tbl.rows || []), newRow]},
                          tbl.id,
                        );
                      }}
                      className="rounded bg-blue-600 px-2.5 py-1 text-xs font-medium text-white">
                      + Row
                    </button>
                    <button
                      type="button"
                      onClick={() => deleteRecord('custom_tables', tbl.id, tbl.name)}
                      className="text-rose-600 hover:underline">
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
                <div className="mt-3 overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead>
                      <tr className="border-b border-slate-200 dark:border-slate-700">
                        {(tbl.columns || []).map((c) => (
                          <th key={c.key} className="px-2 py-1.5 font-semibold">
                            {c.label}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {(tbl.rows || []).map((r, rIdx) => (
                        <tr key={String(r.id || rIdx)} className="border-b border-slate-100 dark:border-slate-800">
                          {(tbl.columns || []).map((c) => (
                            <td key={c.key} className="px-2 py-1">
                              <input
                                type="text"
                                defaultValue={String(r[c.key] ?? '')}
                                onBlur={async (e) => {
                                  const nextRows = [...tbl.rows];
                                  nextRows[rIdx] = {...nextRows[rIdx], [c.key]: e.target.value};
                                  await upsertRecord('custom_tables', {rows: nextRows}, tbl.id);
                                }}
                                className="w-full rounded border border-transparent bg-transparent px-1.5 py-1 hover:border-slate-200 focus:border-blue-500 focus:outline-none dark:hover:border-slate-700"
                              />
                            </td>
                          ))}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
};

/* ===================== CALENDAR, NOTES & VAULT ===================== */
export const CalendarRemindersView: React.FC = () => {
  const {expenses, investments, loans, notesVault, upsertRecord, deleteRecord} = useWallet();
  const [title, setTitle] = useState('');
  const [kind, setKind] = useState<'Note' | 'Receipt' | 'Document' | 'Reminder'>('Reminder');
  const [expiryDate, setExpiryDate] = useState('');
  const [content, setContent] = useState('');

  const events = useMemo(() => {
    const list: {id: string; date: string; title: string; type: string}[] = [];
    expenses
      .filter((e) => e.recurring || e.paymentStatus !== 'Payé')
      .forEach((e) =>
        list.push({
          id: `exp_${e.id}`,
          date: e.date,
          title: `${e.title} (${e.paymentStatus || 'Recurring'})`,
          type: 'Bill',
        }),
      );
    investments
      .filter((i) => i.maturityDate)
      .forEach((i) =>
        list.push({
          id: `inv_${i.id}`,
          date: i.maturityDate!,
          title: `${i.name} (${i.type} Maturity)`,
          type: 'Maturity',
        }),
      );
    loans.forEach((l) =>
      list.push({
        id: `loan_${l.id}`,
        date: `Day ${l.dueDay}`,
        title: `${l.title} EMI`,
        type: 'EMI',
      }),
    );
    return list;
  }, [expenses, investments, loans]);

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
      <section className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
        <h3 className="font-display text-lg font-semibold text-slate-900 dark:text-slate-100">
          Bills, EMI &amp; Maturity Calendar
        </h3>
        {events.length === 0 ? (
          <p className="mt-4 text-xs text-slate-500">
            No upcoming recurring bills, loan due days, or maturity dates yet.
          </p>
        ) : (
          <div className="mt-4 divide-y divide-slate-100 dark:divide-slate-800">
            {events.map((ev) => (
              <div key={ev.id} className="flex items-center justify-between py-2.5 text-xs">
                <div>
                  <span className="font-semibold text-slate-900 dark:text-slate-100">
                    {ev.title}
                  </span>
                  <div className="text-[11px] text-slate-500">{ev.type}</div>
                </div>
                <span className="font-mono text-slate-600 dark:text-slate-300">{ev.date}</span>
              </div>
            ))}
          </div>
        )}
      </section>

      <section className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
        <h3 className="font-display text-lg font-semibold text-slate-900 dark:text-slate-100">
          Notes, Receipts &amp; Document Expiry Vault
        </h3>
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            if (!title.trim()) return;
            await upsertRecord('notes_vault', {
              title: title.trim(),
              kind,
              expiryDate,
              content: content.trim(),
              completed: false,
            });
            setTitle('');
            setContent('');
            setExpiryDate('');
          }}
          className="mt-3 space-y-2.5 text-xs">
          <div className="grid grid-cols-3 gap-2">
            <input
              required
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Title (e.g. Titre de séjour)"
              className="col-span-2 rounded-lg border border-slate-200 px-3 py-2 dark:border-slate-700 dark:bg-slate-800"
            />
            <select
              value={kind}
              onChange={(e) =>
                setKind(e.target.value as 'Note' | 'Receipt' | 'Document' | 'Reminder')
              }
              className="rounded-lg border border-slate-200 px-2 py-2 dark:border-slate-700 dark:bg-slate-800">
              <option value="Reminder">Reminder</option>
              <option value="Document">Document</option>
              <option value="Receipt">Receipt</option>
              <option value="Note">Note</option>
            </select>
          </div>
          <div className="grid grid-cols-3 gap-2">
            <input
              type="text"
              value={content}
              onChange={(e) => setContent(e.target.value)}
              placeholder="Details or receipt reference..."
              className="col-span-2 rounded-lg border border-slate-200 px-3 py-2 dark:border-slate-700 dark:bg-slate-800"
            />
            <input
              type="date"
              value={expiryDate}
              onChange={(e) => setExpiryDate(e.target.value)}
              className="rounded-lg border border-slate-200 px-2 py-2 dark:border-slate-700 dark:bg-slate-800"
            />
          </div>
          <button
            type="submit"
            className="rounded-lg bg-blue-600 px-4 py-2 font-medium text-white hover:bg-blue-700">
            Save to Vault
          </button>
        </form>

        <div className="mt-4 divide-y divide-slate-100 dark:divide-slate-800">
          {notesVault.map((n) => (
            <div key={n.id} className="flex items-start justify-between py-2.5 text-xs">
              <div>
                <div className="font-semibold text-slate-900 dark:text-slate-100">
                  {n.title}{' '}
                  <span className="font-normal text-slate-400">
                    · {n.kind}
                    {n.expiryDate ? ` · Exp ${n.expiryDate}` : ''}
                  </span>
                </div>
                {n.content && <p className="mt-0.5 text-slate-500">{n.content}</p>}
              </div>
              <button
                type="button"
                onClick={() => deleteRecord('notes_vault', n.id, n.title)}
                className="text-rose-600 hover:underline">
                Delete
              </button>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
};

/* ===================== NOTIFICATIONS ===================== */
export const NotificationsView: React.FC = () => {
  const {expenses, monthlyBudgets, investments, syncError, settings} = useWallet();
  const privacy = Boolean(settings.privacyBlur);

  const alerts = useMemo(() => {
    const list: {id: string; level: 'warn' | 'info'; title: string; detail: string}[] = [];
    if (syncError) {
      list.push({
        id: 'sync_err',
        level: 'warn',
        title: 'Synchronization Warning',
        detail: syncError,
      });
    }
    expenses
      .filter((e) => e.paymentStatus === 'Impayé' || e.paymentStatus === 'Partiel')
      .forEach((e) =>
        list.push({
          id: `bill_${e.id}`,
          level: 'warn',
          title: `Pending France Bill: ${e.title}`,
          detail: `${e.paymentStatus} · ${formatEur(e.amount, privacy)} due (${e.date})`,
        }),
      );

    monthlyBudgets.forEach((b) => {
      const spent = expenses
        .filter(
          (e) =>
            e.region === b.region &&
            e.category.toLowerCase() === b.category.toLowerCase(),
        )
        .reduce((s, e) => s + e.amount, 0);
      if (b.limitAmount > 0 && spent >= b.limitAmount * 0.85) {
        list.push({
          id: `bud_${b.id}`,
          level: 'warn',
          title: `Budget Cap Alert: ${b.category}`,
          detail: `Spent ${
            b.currency === 'BDT' ? formatBdt(spent, privacy) : formatEur(spent, privacy)
          } of ${
            b.currency === 'BDT'
              ? formatBdt(b.limitAmount, privacy)
              : formatEur(b.limitAmount, privacy)
          }`,
        });
      }
    });

    investments
      .filter((i) => i.maturityDate)
      .forEach((i) =>
        list.push({
          id: `mat_${i.id}`,
          level: 'info',
          title: `Maturity Scheduled: ${i.name}`,
          detail: `${i.type} matures on ${i.maturityDate}`,
        }),
      );

    return list;
  }, [expenses, monthlyBudgets, investments, syncError, privacy]);

  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
      <h2 className="font-display text-lg font-semibold text-slate-900 dark:text-slate-100">
        Notifications &amp; Smart Alerts
      </h2>
      {alerts.length === 0 ? (
        <p className="mt-4 text-xs text-slate-500">
          All budgets, bills, and sync listeners are nominal.
        </p>
      ) : (
        <div className="mt-4 space-y-2.5">
          {alerts.map((a) => (
            <div
              key={a.id}
              className={`rounded-xl border p-3.5 text-xs ${
                a.level === 'warn'
                  ? 'border-amber-200 bg-amber-50/70 text-amber-900 dark:border-amber-800 dark:bg-amber-950/50 dark:text-amber-200'
                  : 'border-slate-200 bg-slate-50 text-slate-800 dark:border-slate-800 dark:bg-slate-950/60 dark:text-slate-200'
              }`}>
              <div className="font-semibold">{a.title}</div>
              <div className="mt-0.5 opacity-85">{a.detail}</div>
            </div>
          ))}
        </div>
      )}
    </section>
  );
};

/* ===================== DATA MANAGEMENT & AUDIT LOGS ===================== */
export const DataManagementView: React.FC = () => {
  const {
    incomes,
    expenses,
    investments,
    remittances,
    bankAccounts,
    loans,
    goals,
    monthlyBudgets,
    auditLogs,
    restoreFullBackup,
  } = useWallet();
  const [restoreStatus, setRestoreStatus] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement | null>(null);

  const handleDownloadJsonBackup = () => {
    const bundle = {
      exportedAt: new Date().toISOString(),
      source: 'FR Wallet Cloud PWA',
      projectId: FIREBASE_META.projectId,
      databaseId: FIREBASE_META.databaseId,
      incomes,
      expenses,
      investments,
      remittances,
      bank_accounts: bankAccounts,
      loans,
      goals,
      monthly_budgets: monthlyBudgets,
    };
    const blob = new Blob([JSON.stringify(bundle, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `fr-wallet-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleRestoreFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const json = JSON.parse(text) as Record<string, unknown[]>;
      const count = await restoreFullBackup(json);
      setRestoreStatus(`Restored ${count} record(s) safely with deduplication.`);
    } catch (err) {
      setRestoreStatus(err instanceof Error ? err.message : 'Invalid backup JSON file.');
    }
    e.target.value = '';
  };

  return (
    <div className="space-y-6">
      <section className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-display text-lg font-semibold text-slate-900 dark:text-slate-100">
              Backup, Portability &amp; Data Recovery
            </h2>
            <p className="mt-0.5 text-xs text-slate-500">
              Connected to Firestore <span className="font-mono">{FIREBASE_META.databaseId}</span>
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={handleDownloadJsonBackup}
              className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-slate-900 px-3.5 text-xs font-medium text-white hover:bg-slate-800 dark:bg-slate-100 dark:text-slate-900">
              <Download className="h-3.5 w-3.5" />
              <span>Download JSON Backup</span>
            </button>
            <input
              ref={fileRef}
              type="file"
              accept=".json"
              onChange={handleRestoreFile}
              className="hidden"
            />
            <button
              type="button"
              onClick={() => fileRef.current?.click()}
              className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-slate-200 px-3.5 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200">
              <Upload className="h-3.5 w-3.5" />
              <span>Restore JSON</span>
            </button>
          </div>
        </div>
        {restoreStatus && (
          <p className="mt-3 text-xs font-medium text-emerald-600">{restoreStatus}</p>
        )}
      </section>

      <section className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
        <div className="flex items-center gap-2">
          <ShieldCheck className="h-4 w-4 text-blue-600" />
          <h3 className="font-display text-base font-semibold text-slate-900 dark:text-slate-100">
            Immutable Activity &amp; Sync Audit Log
          </h3>
        </div>
        <div className="mt-3 max-h-96 overflow-y-auto divide-y divide-slate-100 text-xs dark:divide-slate-800">
          {auditLogs.length === 0 ? (
            <p className="py-6 text-center text-slate-500">No audit entries logged yet.</p>
          ) : (
            auditLogs.map((log) => (
              <div key={log.id} className="flex items-center justify-between gap-4 py-2.5">
                <div>
                  <span className="font-mono font-semibold text-slate-800 dark:text-slate-200">
                    {log.action}
                  </span>{' '}
                  <span className="text-slate-500">on {log.entity}</span> —{' '}
                  <span className="text-slate-700 dark:text-slate-300">{log.detail}</span>
                </div>
                <span className="shrink-0 font-mono text-[11px] text-slate-400 tabular-nums">
                  {log.timestampIso?.slice(0, 19).replace('T', ' ')}
                </span>
              </div>
            ))
          )}
        </div>
      </section>
    </div>
  );
};

/* ===================== SETTINGS ===================== */
export const SettingsView: React.FC = () => {
  const {user, signOut, settings, updateSettings} = useWallet();
  const [eurRate, setEurRate] = useState(String(settings.eurToBdtRate || 132.5));
  const [usdRate, setUsdRate] = useState(String(settings.usdToBdtRate || 121.0));
  const [savedFlag, setSavedFlag] = useState(false);

  const theme = settings.studioTheme ?? DEFAULT_STUDIO_THEME;
  const sidebarOrder = settings.sidebarOrder ?? DEFAULT_SIDEBAR_ORDER;
  const lang = settings.language ?? 'en';

  const moveSidebarItem = (idx: number, dir: -1 | 1) => {
    const target = idx + dir;
    if (target < 0 || target >= sidebarOrder.length) return;
    const next = [...sidebarOrder];
    const [moved] = next.splice(idx, 1);
    next.splice(target, 0, moved);
    updateSettings({sidebarOrder: next}, 'Reordered sidebar navigation');
  };

  return (
    <div className="space-y-6">
      {/* Manual Currency Rates (Settings Only) */}
      <section className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
        <div className="flex items-center gap-2">
          <Database className="h-4 w-4 text-blue-600" />
          <h2 className="font-display text-lg font-semibold text-slate-900 dark:text-slate-100">
            Exchange Rates (Synced with Android APK)
          </h2>
        </div>
        <p className="mt-1 text-xs text-slate-500">
          Manually editable EUR and USD rates. Stored inside Settings only without automatic lookups or GBP.
        </p>

        <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-3">
          <label className="text-xs">
            <span className="font-medium text-slate-600 dark:text-slate-300">
              EUR to BDT Rate (৳ / €1)
            </span>
            <input
              type="number"
              step="0.01"
              value={eurRate}
              onChange={(e) => setEurRate(e.target.value)}
              className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 font-mono text-sm dark:border-slate-700 dark:bg-slate-800"
            />
          </label>
          <label className="text-xs">
            <span className="font-medium text-slate-600 dark:text-slate-300">
              USD to BDT Rate (৳ / $1)
            </span>
            <input
              type="number"
              step="0.01"
              value={usdRate}
              onChange={(e) => setUsdRate(e.target.value)}
              className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 font-mono text-sm dark:border-slate-700 dark:bg-slate-800"
            />
          </label>
          <div className="flex items-end">
            <button
              type="button"
              onClick={async () => {
                await updateSettings(
                  {
                    eurToBdtRate: Number(eurRate) || 132.5,
                    usdToBdtRate: Number(usdRate) || 121.0,
                  },
                  'Updated exchange rates',
                );
                setSavedFlag(true);
                setTimeout(() => setSavedFlag(false), 2000);
              }}
              className="inline-flex h-10 items-center gap-1.5 rounded-lg bg-blue-600 px-4 text-xs font-medium text-white hover:bg-blue-700">
              {savedFlag && <Check className="h-3.5 w-3.5" />}
              <span>{savedFlag ? 'Synced!' : 'Save & Sync Rates'}</span>
            </button>
          </div>
        </div>
      </section>

      {/* Appearance, Density, Language */}
      <section className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
        <h3 className="font-display text-base font-semibold text-slate-900 dark:text-slate-100">
          Desktop Appearance, Density &amp; Language
        </h3>
        <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4 text-xs">
          <label>
            <span className="text-slate-500">Theme Mode</span>
            <select
              value={theme.themeMode}
              onChange={(e) =>
                updateSettings({
                  studioTheme: {
                    ...theme,
                    themeMode: e.target.value as 'light' | 'dark' | 'auto',
                  },
                })
              }
              className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 dark:border-slate-700 dark:bg-slate-800">
              <option value="light">Light Mode</option>
              <option value="dark">Dark Mode</option>
              <option value="auto">System Auto</option>
            </select>
          </label>

          <label>
            <span className="text-slate-500">Interface Density</span>
            <select
              value={theme.density}
              onChange={(e) =>
                updateSettings({
                  studioTheme: {
                    ...theme,
                    density: e.target.value as 'compact' | 'comfortable' | 'spacious',
                  },
                })
              }
              className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 dark:border-slate-700 dark:bg-slate-800">
              <option value="compact">Compact</option>
              <option value="comfortable">Comfortable</option>
              <option value="spacious">Spacious</option>
            </select>
          </label>

          <label>
            <span className="text-slate-500">Font Size</span>
            <select
              value={theme.fontSize}
              onChange={(e) =>
                updateSettings({
                  studioTheme: {
                    ...theme,
                    fontSize: e.target.value as 'sm' | 'base' | 'lg',
                  },
                })
              }
              className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 dark:border-slate-700 dark:bg-slate-800">
              <option value="sm">Small (14px)</option>
              <option value="base">Standard (15.5px)</option>
              <option value="lg">Large (17px)</option>
            </select>
          </label>

          <label>
            <span className="text-slate-500">Language (EN / বাংলা / FR)</span>
            <select
              value={lang}
              onChange={(e) => updateSettings({language: e.target.value as AppLanguage})}
              className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 dark:border-slate-700 dark:bg-slate-800">
              <option value="en">English</option>
              <option value="bn">বাংলা (Bengali)</option>
              <option value="fr">Français</option>
            </select>
          </label>
        </div>
      </section>

      {/* Sidebar Order & PWA Session */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <section className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center justify-between">
            <h3 className="font-display text-base font-semibold text-slate-900 dark:text-slate-100">
              Customize Sidebar Order
            </h3>
            <button
              type="button"
              onClick={() => updateSettings({sidebarOrder: DEFAULT_SIDEBAR_ORDER})}
              className="text-xs font-medium text-blue-600 hover:underline">
              Reset
            </button>
          </div>
          <div className="mt-3 max-h-64 space-y-1 overflow-y-auto">
            {sidebarOrder.map((item: NavSection, idx: number) => (
              <div
                key={item}
                className="flex items-center justify-between rounded-lg border border-slate-100 px-3 py-1.5 text-xs dark:border-slate-800">
                <span>{t(lang, item)}</span>
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => moveSidebarItem(idx, -1)}
                    className="rounded p-1 hover:bg-slate-100 dark:hover:bg-slate-800">
                    <ArrowUp className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => moveSidebarItem(idx, 1)}
                    className="rounded p-1 hover:bg-slate-100 dark:hover:bg-slate-800">
                    <ArrowDown className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </section>

        <section className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
          <h3 className="font-display text-base font-semibold text-slate-900 dark:text-slate-100">
            Account, PWA Install &amp; Cloud Sync Info
          </h3>
          <div className="mt-3 space-y-2 text-xs text-slate-600 dark:text-slate-300">
            <div>
              Signed in as: <span className="font-semibold">{user?.email || 'Not signed in'}</span>
            </div>
            <div>
              UID Path: <span className="font-mono">users/{user?.uid || '...'}</span>
            </div>
            <div>
              Project ID: <span className="font-mono">{FIREBASE_META.projectId}</span>
            </div>
            <div>
              Database ID: <span className="font-mono">{FIREBASE_META.databaseId}</span>
            </div>
          </div>
          <div className="mt-5 flex flex-wrap items-center gap-3">
            <div className="w-44">
              <PWAInstallButton />
            </div>
            {user && (
              <button
                type="button"
                onClick={signOut}
                className="rounded-lg border border-rose-200 px-4 py-2 text-xs font-medium text-rose-700 hover:bg-rose-50 dark:border-rose-800 dark:text-rose-300">
                Sign Out
              </button>
            )}
          </div>
        </section>
      </div>
    </div>
  );
};
