import React, {useMemo, useState} from 'react';
import {Download, Printer} from 'lucide-react';
import {useWallet} from '../context/WalletContext';
import {exportRowsToCsv, exportWorkbookMultiSheet} from '../utils/excelUtils';
import {formatBdt, formatEur, formatUsd} from '../utils/i18n';

type ReportKind =
  | 'monthly'
  | 'yearly'
  | 'income'
  | 'expense'
  | 'investment'
  | 'savings'
  | 'profit';

export const AnalyticsReportsView: React.FC = () => {
  const {
    incomes,
    expenses,
    investments,
    remittances,
    bankAccounts,
    loans,
    goals,
    settings,
  } = useWallet();

  const privacy = Boolean(settings.privacyBlur);
  const [reportKind, setReportKind] = useState<ReportKind>('monthly');
  const [startDate, setStartDate] = useState('2026-01-01');
  const [endDate, setEndDate] = useState('2026-12-31');

  // Wealth Simulator State
  const [simMonthly, setSimMonthly] = useState(800);
  const [simYears, setSimYears] = useState(10);
  const [simReturnPct, setSimReturnPct] = useState(7.5);
  const [simInflationPct, setSimInflationPct] = useState(2.2);

  // FIRE Calculator State
  const [fireAnnualExpense, setFireAnnualExpense] = useState(24000);
  const [fireCurrentAssets, setFireCurrentAssets] = useState(35000);
  const [fireMonthlySave, setFireMonthlySave] = useState(900);

  // EMI Amortization State
  const [emiPrincipal, setEmiPrincipal] = useState(15000);
  const [emiRatePct, setEmiRatePct] = useState(4.2);
  const [emiMonths, setEmiMonths] = useState(36);

  // Manual FX Converter (uses Settings rate, no auto lookup, no GBP)
  const [fxEur, setFxEur] = useState(1000);

  const filteredIncomes = useMemo(
    () => incomes.filter((i) => i.date >= startDate && i.date <= endDate),
    [incomes, startDate, endDate],
  );
  const filteredExpenses = useMemo(
    () => expenses.filter((e) => e.date >= startDate && e.date <= endDate),
    [expenses, startDate, endDate],
  );

  // Simulator calculation
  const simResult = useMemo(() => {
    const months = simYears * 12;
    const realAnnual = ((1 + simReturnPct / 100) / (1 + simInflationPct / 100) - 1);
    const rNom = simReturnPct / 100 / 12;
    const rReal = realAnnual / 12;
    const nominal =
      rNom > 0 ? simMonthly * ((Math.pow(1 + rNom, months) - 1) / rNom) : simMonthly * months;
    const real =
      rReal > 0 ? simMonthly * ((Math.pow(1 + rReal, months) - 1) / rReal) : simMonthly * months;
    const contributed = simMonthly * months;
    return {nominal, real, contributed};
  }, [simMonthly, simYears, simReturnPct, simInflationPct]);

  // FIRE calculation
  const fireTarget = fireAnnualExpense * 25;
  const yearsToFire = useMemo(() => {
    let bal = fireCurrentAssets;
    let months = 0;
    const r = 0.07 / 12;
    while (bal < fireTarget && months < 600) {
      bal = bal * (1 + r) + fireMonthlySave;
      months++;
    }
    return (months / 12).toFixed(1);
  }, [fireCurrentAssets, fireTarget, fireMonthlySave]);

  // EMI Amortization
  const emiSchedule = useMemo(() => {
    const r = emiRatePct / 100 / 12;
    const emi =
      r > 0
        ? (emiPrincipal * r * Math.pow(1 + r, emiMonths)) / (Math.pow(1 + r, emiMonths) - 1)
        : emiPrincipal / Math.max(1, emiMonths);
    let balance = emiPrincipal;
    const rows: {month: number; emi: number; interest: number; principalPaid: number; balance: number}[] = [];
    for (let m = 1; m <= Math.min(emiMonths, 12); m++) {
      const interest = balance * r;
      const principalPaid = Math.max(0, emi - interest);
      balance = Math.max(0, balance - principalPaid);
      rows.push({month: m, emi, interest, principalPaid, balance});
    }
    return {emi, totalInterest: emi * emiMonths - emiPrincipal, rows};
  }, [emiPrincipal, emiRatePct, emiMonths]);

  const frNet =
    filteredIncomes.filter((i) => i.region === 'FR').reduce((s, i) => s + i.amount, 0) -
    filteredExpenses.filter((e) => e.region === 'FR').reduce((s, e) => s + e.amount, 0);
  const bdNetWealth =
    investments.filter((i) => i.region === 'BD').reduce((s, i) => s + i.currentValue, 0) +
    bankAccounts.filter((b) => b.region === 'BD').reduce((s, b) => s + b.balance, 0);

  const handleExportReportXlsx = () => {
    exportWorkbookMultiSheet(`fr-wallet-${reportKind}-report.xlsx`, [
      {sheetName: 'Incomes', rows: filteredIncomes},
      {sheetName: 'Expenses', rows: filteredExpenses},
      {sheetName: 'Investments', rows: investments},
      {sheetName: 'Remittances', rows: remittances},
      {sheetName: 'Goals', rows: goals},
      {sheetName: 'Loans', rows: loans},
    ]);
  };

  const handleExportReportCsv = () => {
    const rows =
      reportKind === 'income'
        ? filteredIncomes
        : reportKind === 'investment' || reportKind === 'profit'
          ? investments
          : reportKind === 'savings'
            ? goals
            : filteredExpenses;
    exportRowsToCsv(`fr-wallet-${reportKind}-report.csv`, rows);
  };

  return (
    <div className="space-y-6">
      {/* Executive Report Generator */}
      <section className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 pb-4 dark:border-slate-800">
          <div>
            <div className="text-xs text-slate-500">Executive Reporting &amp; Export</div>
            <h2 className="font-display text-xl font-bold text-slate-900 dark:text-slate-100">
              Reports, Forecasting &amp; Financial Calculators
            </h2>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleExportReportXlsx}
              className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-emerald-600 px-3.5 text-xs font-medium text-white hover:bg-emerald-700">
              <Download className="h-3.5 w-3.5" />
              <span>Export Excel (.XLSX)</span>
            </button>
            <button
              type="button"
              onClick={handleExportReportCsv}
              className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-slate-200 px-3 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200">
              <span>Export .CSV</span>
            </button>
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-slate-200 px-3 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200">
              <Printer className="h-3.5 w-3.5" />
              <span>Print PDF</span>
            </button>
          </div>
        </div>

        <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap gap-1 rounded-lg border border-slate-200 bg-slate-50 p-1 dark:border-slate-800 dark:bg-slate-950">
            {(
              [
                ['monthly', 'Monthly'],
                ['yearly', 'Yearly'],
                ['income', 'Income'],
                ['expense', 'Expense'],
                ['investment', 'Investment'],
                ['savings', 'Savings'],
                ['profit', 'Profit'],
              ] as const
            ).map(([k, lbl]) => (
              <button
                key={k}
                type="button"
                onClick={() => setReportKind(k)}
                className={`rounded-md px-3 py-1.5 text-xs font-medium ${
                  reportKind === k
                    ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-800 dark:text-slate-100'
                    : 'text-slate-600 dark:text-slate-400'
                }`}>
                {lbl}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-2 text-xs">
            <input
              type="date"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
              className="rounded-lg border border-slate-200 px-2.5 py-1.5 dark:border-slate-700 dark:bg-slate-800"
            />
            <span className="text-slate-400">to</span>
            <input
              type="date"
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
              className="rounded-lg border border-slate-200 px-2.5 py-1.5 dark:border-slate-700 dark:bg-slate-800"
            />
          </div>
        </div>

        <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div className="rounded-xl border border-slate-200/80 bg-slate-50/70 p-4 dark:border-slate-800 dark:bg-slate-950/50">
            <div className="text-xs text-slate-500">France Net Cashflow (Date Range)</div>
            <div className="mt-1 font-mono text-xl font-bold text-blue-600 tabular-nums">
              {formatEur(frNet, privacy)}
            </div>
          </div>
          <div className="rounded-xl border border-slate-200/80 bg-slate-50/70 p-4 dark:border-slate-800 dark:bg-slate-950/50">
            <div className="text-xs text-slate-500">Bangladesh Total Assets (BDT)</div>
            <div className="mt-1 font-mono text-xl font-bold text-emerald-600 tabular-nums">
              {formatBdt(bdNetWealth, privacy)}
            </div>
          </div>
          <div className="rounded-xl border border-slate-200/80 bg-slate-50/70 p-4 dark:border-slate-800 dark:bg-slate-950/50">
            <div className="text-xs text-slate-500">
              Combined Net Worth Equivalent (at Settings Rate)
            </div>
            <div className="mt-1 font-mono text-xl font-bold text-slate-900 tabular-nums dark:text-slate-100">
              {formatEur(frNet + bdNetWealth / (settings.eurToBdtRate || 132.5), privacy)}
            </div>
          </div>
        </div>
      </section>

      {/* Calculators Grid */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* 5-20 Year Wealth Simulator */}
        <section className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
          <h3 className="font-display text-base font-semibold text-slate-900 dark:text-slate-100">
            5–20 Year Wealth &amp; Inflation Simulator (EUR)
          </h3>
          <div className="mt-3 grid grid-cols-2 gap-3 text-xs sm:grid-cols-4">
            <label>
              <span className="text-slate-500">Monthly €</span>
              <input
                type="number"
                value={simMonthly}
                onChange={(e) => setSimMonthly(Number(e.target.value) || 0)}
                className="mt-1 w-full rounded-lg border border-slate-200 px-2.5 py-1.5 font-mono dark:border-slate-700 dark:bg-slate-800"
              />
            </label>
            <label>
              <span className="text-slate-500">Horizon (Yrs)</span>
              <input
                type="number"
                min={1}
                max={35}
                value={simYears}
                onChange={(e) => setSimYears(Number(e.target.value) || 1)}
                className="mt-1 w-full rounded-lg border border-slate-200 px-2.5 py-1.5 font-mono dark:border-slate-700 dark:bg-slate-800"
              />
            </label>
            <label>
              <span className="text-slate-500">Return %</span>
              <input
                type="number"
                step="0.25"
                value={simReturnPct}
                onChange={(e) => setSimReturnPct(Number(e.target.value) || 0)}
                className="mt-1 w-full rounded-lg border border-slate-200 px-2.5 py-1.5 font-mono dark:border-slate-700 dark:bg-slate-800"
              />
            </label>
            <label>
              <span className="text-slate-500">Inflation %</span>
              <input
                type="number"
                step="0.1"
                value={simInflationPct}
                onChange={(e) => setSimInflationPct(Number(e.target.value) || 0)}
                className="mt-1 w-full rounded-lg border border-slate-200 px-2.5 py-1.5 font-mono dark:border-slate-700 dark:bg-slate-800"
              />
            </label>
          </div>
          <div className="mt-4 grid grid-cols-3 gap-2 rounded-xl bg-slate-50 p-3.5 text-xs dark:bg-slate-950/60">
            <div>
              <div className="text-slate-500">Contributed</div>
              <div className="mt-0.5 font-mono font-semibold tabular-nums">
                {formatEur(simResult.contributed, privacy)}
              </div>
            </div>
            <div>
              <div className="text-slate-500">Nominal Value</div>
              <div className="mt-0.5 font-mono font-bold text-blue-600 tabular-nums">
                {formatEur(simResult.nominal, privacy)}
              </div>
            </div>
            <div>
              <div className="text-slate-500">Inflation-Adjusted</div>
              <div className="mt-0.5 font-mono font-bold text-emerald-600 tabular-nums">
                {formatEur(simResult.real, privacy)}
              </div>
            </div>
          </div>
        </section>

        {/* FIRE + Manual EUR/BDT/USD Converter */}
        <section className="space-y-4 rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
          <div>
            <h3 className="font-display text-base font-semibold text-slate-900 dark:text-slate-100">
              FIRE Independence Calculator
            </h3>
            <div className="mt-3 grid grid-cols-3 gap-2 text-xs">
              <label>
                <span className="text-slate-500">Annual Spend €</span>
                <input
                  type="number"
                  value={fireAnnualExpense}
                  onChange={(e) => setFireAnnualExpense(Number(e.target.value) || 0)}
                  className="mt-1 w-full rounded-lg border border-slate-200 px-2 py-1.5 font-mono dark:border-slate-700 dark:bg-slate-800"
                />
              </label>
              <label>
                <span className="text-slate-500">Current Assets €</span>
                <input
                  type="number"
                  value={fireCurrentAssets}
                  onChange={(e) => setFireCurrentAssets(Number(e.target.value) || 0)}
                  className="mt-1 w-full rounded-lg border border-slate-200 px-2 py-1.5 font-mono dark:border-slate-700 dark:bg-slate-800"
                />
              </label>
              <label>
                <span className="text-slate-500">Monthly Save €</span>
                <input
                  type="number"
                  value={fireMonthlySave}
                  onChange={(e) => setFireMonthlySave(Number(e.target.value) || 0)}
                  className="mt-1 w-full rounded-lg border border-slate-200 px-2 py-1.5 font-mono dark:border-slate-700 dark:bg-slate-800"
                />
              </label>
            </div>
            <div className="mt-3 flex items-center justify-between rounded-xl bg-slate-50 px-3.5 py-2.5 text-xs dark:bg-slate-950/60">
              <span>Target (25x): {formatEur(fireTarget, privacy)}</span>
              <span className="font-mono font-bold text-blue-600 tabular-nums">
                {yearsToFire} Years to FIRE
              </span>
            </div>
          </div>

          <div className="border-t border-slate-100 pt-4 dark:border-slate-800">
            <h4 className="font-display text-sm font-semibold text-slate-900 dark:text-slate-100">
              EUR ↔ BDT ↔ USD Manual Rate Converter
            </h4>
            <div className="mt-2 grid grid-cols-3 gap-2 text-xs">
              <label>
                <span className="text-slate-500">EUR Amount</span>
                <input
                  type="number"
                  value={fxEur}
                  onChange={(e) => setFxEur(Number(e.target.value) || 0)}
                  className="mt-1 w-full rounded-lg border border-slate-200 px-2.5 py-1.5 font-mono dark:border-slate-700 dark:bg-slate-800"
                />
              </label>
              <div className="rounded-lg bg-slate-50 p-2 dark:bg-slate-950/60">
                <div className="text-[11px] text-slate-500">BDT Equivalent</div>
                <div className="mt-0.5 font-mono font-semibold text-emerald-600 tabular-nums">
                  {formatBdt(fxEur * (settings.eurToBdtRate || 132.5), privacy)}
                </div>
              </div>
              <div className="rounded-lg bg-slate-50 p-2 dark:bg-slate-950/60">
                <div className="text-[11px] text-slate-500">USD Equivalent</div>
                <div className="mt-0.5 font-mono font-semibold text-blue-600 tabular-nums">
                  {formatUsd(
                    (fxEur * (settings.eurToBdtRate || 132.5)) / (settings.usdToBdtRate || 121),
                    privacy,
                  )}
                </div>
              </div>
            </div>
          </div>
        </section>
      </div>

      {/* EMI Loan Amortization Schedule */}
      <section className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="font-display text-base font-semibold text-slate-900 dark:text-slate-100">
              EMI &amp; Loan Amortization Schedule
            </h3>
            <p className="text-xs text-slate-500">
              Monthly Payment: <span className="font-mono font-semibold">{formatEur(emiSchedule.emi, privacy)}</span> · Total Interest:{' '}
              <span className="font-mono font-semibold">{formatEur(emiSchedule.totalInterest, privacy)}</span>
            </p>
          </div>
          <div className="flex flex-wrap gap-2 text-xs">
            <input
              type="number"
              value={emiPrincipal}
              onChange={(e) => setEmiPrincipal(Number(e.target.value) || 0)}
              aria-label="Loan principal"
              className="w-28 rounded-lg border border-slate-200 px-2.5 py-1.5 font-mono dark:border-slate-700 dark:bg-slate-800"
            />
            <input
              type="number"
              step="0.1"
              value={emiRatePct}
              onChange={(e) => setEmiRatePct(Number(e.target.value) || 0)}
              aria-label="Annual rate %"
              className="w-20 rounded-lg border border-slate-200 px-2.5 py-1.5 font-mono dark:border-slate-700 dark:bg-slate-800"
            />
            <input
              type="number"
              value={emiMonths}
              onChange={(e) => setEmiMonths(Math.max(1, Number(e.target.value) || 12))}
              aria-label="Months"
              className="w-20 rounded-lg border border-slate-200 px-2.5 py-1.5 font-mono dark:border-slate-700 dark:bg-slate-800"
            />
          </div>
        </div>

        <div className="mt-4 overflow-x-auto rounded-xl border border-slate-200 dark:border-slate-800">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 text-slate-500 dark:bg-slate-800 dark:text-slate-300">
              <tr>
                <th className="px-3 py-2">Month</th>
                <th className="px-3 py-2 text-right">EMI</th>
                <th className="px-3 py-2 text-right">Principal</th>
                <th className="px-3 py-2 text-right">Interest</th>
                <th className="px-3 py-2 text-right">Remaining</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 font-mono tabular-nums dark:divide-slate-800">
              {emiSchedule.rows.map((r) => (
                <tr key={r.month}>
                  <td className="px-3 py-2">#{r.month}</td>
                  <td className="px-3 py-2 text-right">{formatEur(r.emi, privacy)}</td>
                  <td className="px-3 py-2 text-right text-emerald-600">
                    {formatEur(r.principalPaid, privacy)}
                  </td>
                  <td className="px-3 py-2 text-right text-rose-600">
                    {formatEur(r.interest, privacy)}
                  </td>
                  <td className="px-3 py-2 text-right font-semibold">
                    {formatEur(r.balance, privacy)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
};
