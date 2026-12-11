import React, {useState} from 'react';
import {X} from 'lucide-react';
import {useWallet} from '../context/WalletContext';
import {CurrencyCode, RegionCode} from '../types/wallet';

export type RecordModalKind =
  | 'incomes'
  | 'expenses'
  | 'investments'
  | 'remittances'
  | 'bank_accounts'
  | 'loans'
  | 'goals'
  | 'monthly_budgets';

interface RecordModalProps {
  kind: RecordModalKind | null;
  defaultRegion?: RegionCode;
  onClose: () => void;
}

export const RecordModal: React.FC<RecordModalProps> = ({
  kind,
  defaultRegion = 'FR',
  onClose,
}) => {
  const {upsertRecord, settings} = useWallet();
  const [region, setRegion] = useState<RegionCode>(
    kind === 'investments' || kind === 'remittances' ? 'BD' : defaultRegion,
  );
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState(kind === 'investments' ? 'DPS' : 'General');
  const [amount, setAmount] = useState('');
  const [paidAmount, setPaidAmount] = useState('');
  const [paymentStatus, setPaymentStatus] = useState('Payé');
  const [expenseType, setExpenseType] = useState<'Fixed' | 'Variable'>('Fixed');
  const [institution, setInstitution] = useState('');
  const [annualRatePct, setAnnualRatePct] = useState('8.5');
  const [monthlyContribution, setMonthlyContribution] = useState('5000');
  const [tinStatus, setTinStatus] = useState<'TIN' | 'No-TIN'>('TIN');
  const [maturityDate, setMaturityDate] = useState('');
  const [date, setDate] = useState(new Date().toISOString().slice(0, 10));
  const [recurring, setRecurring] = useState(false);
  const [notes, setNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!kind) return null;

  const currency: CurrencyCode = region === 'BD' ? 'BDT' : 'EUR';

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    const numAmount = Number(amount);
    if (!Number.isFinite(numAmount) || numAmount < 0) {
      setError('Enter a valid non-negative numeric amount.');
      return;
    }
    setSubmitting(true);
    try {
      if (kind === 'incomes') {
        await upsertRecord('incomes', {
          title: title.trim() || 'Income',
          source: title.trim() || 'Income',
          category: category.trim() || 'Salary',
          region,
          currency,
          amount: numAmount,
          date,
          recurring,
          status: 'Received',
          notes,
        });
      } else if (kind === 'expenses') {
        await upsertRecord('expenses', {
          title: title.trim() || 'Expense',
          vendor: institution.trim() || title.trim() || 'Vendor',
          category: category.trim() || 'General',
          region,
          currency,
          amount: numAmount,
          paidAmount:
            paymentStatus === 'Partiel'
              ? Number(paidAmount) || 0
              : paymentStatus === 'Payé'
                ? numAmount
                : 0,
          paymentStatus,
          expenseType,
          date,
          recurring,
          notes,
        });
      } else if (kind === 'investments') {
        await upsertRecord('investments', {
          name: title.trim() || 'Bangladesh Investment',
          type: category,
          institution: institution.trim() || 'Bank',
          region,
          currency,
          principal: numAmount,
          currentValue: numAmount,
          annualRatePct: Number(annualRatePct) || 0,
          monthlyContribution: Number(monthlyContribution) || 0,
          tinStatus,
          startDate: date,
          maturityDate,
          notes,
        });
      } else if (kind === 'remittances') {
        const appliedRate = Number(annualRatePct) || settings.eurToBdtRate;
        const receivedBdt = numAmount * appliedRate;
        await upsertRecord('remittances', {
          channel: title.trim() || 'Bank Wire / Remitly',
          recipientBank: institution.trim() || 'Dutch-Bangla Bank',
          sentEur: numAmount,
          appliedRate,
          receivedBdt,
          incentiveBdt: receivedBdt * 0.025,
          date,
        });
      } else if (kind === 'bank_accounts') {
        await upsertRecord('bank_accounts', {
          bankName: institution.trim() || 'Bank',
          accountName: title.trim() || 'Main Account',
          region,
          currency,
          balance: numAmount,
          accountType: category || 'Checking',
        });
      } else if (kind === 'loans') {
        await upsertRecord('loans', {
          title: title.trim() || 'Loan',
          lender: institution.trim() || 'Bank',
          region,
          currency,
          principal: numAmount,
          remainingBalance: numAmount,
          interestRatePct: Number(annualRatePct) || 3.5,
          monthlyEmi: Number(monthlyContribution) || 250,
          dueDay: 5,
        });
      } else if (kind === 'goals') {
        await upsertRecord('goals', {
          title: title.trim() || 'Savings Goal',
          category: category || 'Reserve',
          region,
          currency,
          targetAmount: numAmount,
          currentAmount: Number(paidAmount) || 0,
          deadline: maturityDate || date,
        });
      } else if (kind === 'monthly_budgets') {
        await upsertRecord('monthly_budgets', {
          category: category || title.trim() || 'Groceries',
          region,
          currency,
          limitAmount: numAmount,
          rolloverAmount: Number(paidAmount) || 0,
          monthTag: date.slice(0, 7),
        });
      }
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save record');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4 backdrop-blur-xs"
      onClick={onClose}>
      <div
        className="w-full max-w-lg rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl dark:border-slate-800 dark:bg-slate-900"
        onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center justify-between border-b border-slate-200 pb-3 dark:border-slate-800">
          <h3 className="font-display text-lg font-semibold capitalize text-slate-900 dark:text-slate-100">
            Add {kind.replace('_', ' ')}
          </h3>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800">
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-4 space-y-3.5 text-sm">
          {kind !== 'remittances' && (
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setRegion('FR')}
                className={`rounded-lg border py-2 text-xs font-medium transition-colors ${
                  region === 'FR'
                    ? 'border-blue-600 bg-blue-50 text-blue-800 dark:bg-blue-950/60 dark:text-blue-200'
                    : 'border-slate-200 text-slate-600 dark:border-slate-700 dark:text-slate-300'
                }`}>
                France (EUR €)
              </button>
              <button
                type="button"
                onClick={() => setRegion('BD')}
                className={`rounded-lg border py-2 text-xs font-medium transition-colors ${
                  region === 'BD'
                    ? 'border-emerald-600 bg-emerald-50 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-200'
                    : 'border-slate-200 text-slate-600 dark:border-slate-700 dark:text-slate-300'
                }`}>
                Bangladesh (BDT ৳)
              </button>
            </div>
          )}

          <div>
            <label className="block text-xs font-medium text-slate-600 dark:text-slate-300">
              {kind === 'remittances' ? 'Transfer Channel' : 'Title / Name'}
            </label>
            <input
              required
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder={
                kind === 'investments'
                  ? 'e.g. Poribar Sanchaypatra 2026'
                  : kind === 'remittances'
                    ? 'e.g. Wise / Remitly'
                    : 'e.g. Monthly Salary / Navigo Pass'
              }
              className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-300">
                {kind === 'remittances'
                  ? 'Sent Amount (EUR €)'
                  : kind === 'goals'
                    ? `Target (${currency})`
                    : `Amount (${currency})`}
              </label>
              <input
                required
                type="number"
                step="any"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                placeholder="0.00"
                className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 font-mono text-sm dark:border-slate-700 dark:bg-slate-800"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-300">
                {kind === 'investments' ? 'Type' : 'Category'}
              </label>
              {kind === 'investments' ? (
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800">
                  <option value="DPS">DPS</option>
                  <option value="Sanchaypatra">Sanchaypatra</option>
                  <option value="FDR">FDR</option>
                  <option value="Mutual Fund">Mutual Fund</option>
                  <option value="Shares">Shares</option>
                  <option value="FR ETF / Savings">FR ETF / Savings</option>
                </select>
              ) : (
                <input
                  type="text"
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800"
                />
              )}
            </div>
          </div>

          {kind === 'expenses' && (
            <div className="grid grid-cols-3 gap-2">
              <div>
                <label className="block text-xs font-medium text-slate-600 dark:text-slate-300">
                  Status
                </label>
                <select
                  value={paymentStatus}
                  onChange={(e) => setPaymentStatus(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-2.5 py-2 text-xs dark:border-slate-700 dark:bg-slate-800">
                  <option value="Payé">Payé</option>
                  <option value="Partiel">Partiel</option>
                  <option value="Impayé">Impayé</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 dark:text-slate-300">
                  Type
                </label>
                <select
                  value={expenseType}
                  onChange={(e) => setExpenseType(e.target.value as 'Fixed' | 'Variable')}
                  className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-2.5 py-2 text-xs dark:border-slate-700 dark:bg-slate-800">
                  <option value="Fixed">Fixed</option>
                  <option value="Variable">Variable</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 dark:text-slate-300">
                  Paid ({currency})
                </label>
                <input
                  type="number"
                  step="any"
                  disabled={paymentStatus !== 'Partiel'}
                  value={paymentStatus === 'Partiel' ? paidAmount : ''}
                  onChange={(e) => setPaidAmount(e.target.value)}
                  placeholder={paymentStatus === 'Payé' ? amount : '0'}
                  className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-2.5 py-2 font-mono text-xs disabled:opacity-50 dark:border-slate-700 dark:bg-slate-800"
                />
              </div>
            </div>
          )}

          {(kind === 'investments' || kind === 'loans' || kind === 'remittances' || kind === 'bank_accounts') && (
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-slate-600 dark:text-slate-300">
                  {kind === 'remittances' ? 'Recipient Bank' : 'Bank / Institution'}
                </label>
                <input
                  type="text"
                  value={institution}
                  onChange={(e) => setInstitution(e.target.value)}
                  placeholder="e.g. BRAC Bank / BNP Paribas"
                  className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800"
                />
              </div>
              {kind !== 'bank_accounts' && (
                <div>
                  <label className="block text-xs font-medium text-slate-600 dark:text-slate-300">
                    {kind === 'remittances' ? 'Applied Rate (BDT/EUR)' : 'Annual Rate (%)'}
                  </label>
                  <input
                    type="number"
                    step="any"
                    value={
                      kind === 'remittances' && annualRatePct === '8.5'
                        ? String(settings.eurToBdtRate)
                        : annualRatePct
                    }
                    onChange={(e) => setAnnualRatePct(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 font-mono text-sm dark:border-slate-700 dark:bg-slate-800"
                  />
                </div>
              )}
            </div>
          )}

          {kind === 'investments' && (
            <div className="grid grid-cols-3 gap-2">
              <div>
                <label className="block text-xs font-medium text-slate-600 dark:text-slate-300">
                  Monthly SIP/DPS
                </label>
                <input
                  type="number"
                  value={monthlyContribution}
                  onChange={(e) => setMonthlyContribution(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-2.5 py-2 font-mono text-xs dark:border-slate-700 dark:bg-slate-800"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 dark:text-slate-300">
                  Tax Status
                </label>
                <select
                  value={tinStatus}
                  onChange={(e) => setTinStatus(e.target.value as 'TIN' | 'No-TIN')}
                  className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-2.5 py-2 text-xs dark:border-slate-700 dark:bg-slate-800">
                  <option value="TIN">TIN (10% Tax)</option>
                  <option value="No-TIN">No-TIN (15% Tax)</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 dark:text-slate-300">
                  Maturity Date
                </label>
                <input
                  type="date"
                  value={maturityDate}
                  onChange={(e) => setMaturityDate(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-2 py-2 text-xs dark:border-slate-700 dark:bg-slate-800"
                />
              </div>
            </div>
          )}

          {(kind === 'goals' || kind === 'monthly_budgets') && (
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-300">
                {kind === 'goals' ? `Current Saved (${currency})` : `Rollover Amount (${currency})`}
              </label>
              <input
                type="number"
                step="any"
                value={paidAmount}
                onChange={(e) => setPaidAmount(e.target.value)}
                placeholder="0"
                className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 font-mono text-sm dark:border-slate-700 dark:bg-slate-800"
              />
            </div>
          )}

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-300">
                Date
              </label>
              <input
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800"
              />
            </div>
            {(kind === 'incomes' || kind === 'expenses') && (
              <label className="mt-5 flex cursor-pointer items-center gap-2 text-xs font-medium text-slate-700 dark:text-slate-300">
                <input
                  type="checkbox"
                  checked={recurring}
                  onChange={(e) => setRecurring(e.target.checked)}
                />
                <span>Recurring monthly entry</span>
              </label>
            )}
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-600 dark:text-slate-300">
              Notes
            </label>
            <input
              type="text"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Optional reference or receipt tag"
              className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800"
            />
          </div>

          {error && <p className="text-xs font-medium text-rose-600">{error}</p>}

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-slate-200 px-4 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200">
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="rounded-lg bg-blue-600 px-4 py-2 text-xs font-medium text-white hover:bg-blue-700 disabled:opacity-50">
              {submitting ? 'Syncing...' : 'Save & Sync to Cloud'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
