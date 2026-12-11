import React, {useMemo, useState} from 'react';
import {AlertTriangle, Calculator, Plus} from 'lucide-react';
import {useWallet} from '../context/WalletContext';
import {formatBdt, formatEur} from '../utils/i18n';
import {RecordModalKind} from './RecordModal';
import {ColumnDef, UniversalDataCard} from './UniversalDataCard';

interface BangladeshWealthViewProps {
  onOpenRecordModal: (kind: RecordModalKind, region?: 'FR' | 'BD') => void;
}

export const BangladeshWealthView: React.FC<BangladeshWealthViewProps> = ({
  onOpenRecordModal,
}) => {
  const {
    investments,
    remittances,
    bankAccounts,
    settings,
    updateCardConfig,
    upsertRecord,
    deleteRecord,
    bulkUpsertRecords,
  } = useWallet();

  const privacy = Boolean(settings.privacyBlur);
  const [dpsMonthly, setDpsMonthly] = useState(10000);
  const [dpsYears, setDpsYears] = useState(5);
  const [dpsRate, setDpsRate] = useState(8.75);
  const [fdrPrincipal, setFdrPrincipal] = useState(500000);
  const [fdrRate, setFdrRate] = useState(9.0);
  const [hasTin, setHasTin] = useState(true);
  const [zakatDebts, setZakatDebts] = useState(0);

  const bdInvestments = useMemo(
    () => investments.filter((i) => i.region === 'BD'),
    [investments],
  );
  const bdBanks = useMemo(
    () => bankAccounts.filter((b) => b.region === 'BD'),
    [bankAccounts],
  );

  const totalPortfolio = bdInvestments.reduce((s, i) => s + i.currentValue, 0);
  const totalPrincipal = bdInvestments.reduce((s, i) => s + i.principal, 0);
  const totalBanks = bdBanks.reduce((s, b) => s + b.balance, 0);
  const totalIncentive = remittances.reduce((s, r) => s + r.incentiveBdt, 0);

  // DPS Compounder
  const dpsProjection = useMemo(() => {
    const months = dpsYears * 12;
    const r = dpsRate / 100 / 12;
    const maturity =
      r > 0 ? dpsMonthly * ((Math.pow(1 + r, months) - 1) / r) * (1 + r) : dpsMonthly * months;
    const deposited = dpsMonthly * months;
    return {maturity, deposited, profit: maturity - deposited};
  }, [dpsMonthly, dpsYears, dpsRate]);

  // FDR Tax & Excise Duty Engine (BD: 10% TIN vs 15% Non-TIN + Excise duty slab)
  const fdrAnalysis = useMemo(() => {
    const grossInterest = fdrPrincipal * (fdrRate / 100);
    const sourceTaxRate = hasTin ? 0.1 : 0.15;
    const sourceTax = grossInterest * sourceTaxRate;
    const exciseDuty =
      fdrPrincipal >= 5000000
        ? 15000
        : fdrPrincipal >= 1000000
          ? 3000
          : fdrPrincipal >= 500000
            ? 500
            : fdrPrincipal >= 100000
              ? 150
              : 0;
    const netProfit = Math.max(0, grossInterest - sourceTax - exciseDuty);
    return {grossInterest, sourceTax, exciseDuty, netProfit};
  }, [fdrPrincipal, fdrRate, hasTin]);

  // Maturity Countdown Alerts (within 90 days)
  const upcomingMaturities = useMemo(() => {
    const now = Date.now();
    return bdInvestments
      .filter((i) => i.maturityDate)
      .map((i) => {
        const diffDays = Math.ceil(
          (new Date(i.maturityDate!).getTime() - now) / (1000 * 60 * 60 * 24),
        );
        return {...i, diffDays};
      })
      .filter((i) => Number.isFinite(i.diffDays) && i.diffDays >= 0 && i.diffDays <= 120)
      .sort((a, b) => a.diffDays - b.diffDays);
  }, [bdInvestments]);

  // Zakat Estimator (2.5% on net eligible BDT wealth)
  const netZakatableBdt = Math.max(0, totalPortfolio + totalBanks - zakatDebts);
  const zakatDueBdt = netZakatableBdt * 0.025;

  const invCols: ColumnDef[] = [
    {key: 'name', label: 'Instrument Name', format: 'text'},
    {key: 'type', label: 'Type', format: 'text'},
    {key: 'institution', label: 'Bank / Post Office', format: 'text'},
    {key: 'principal', label: 'Principal (BDT)', format: 'currency', defaultCurrency: 'BDT', align: 'right'},
    {key: 'currentValue', label: 'Current Value (BDT)', format: 'currency', defaultCurrency: 'BDT', align: 'right'},
    {key: 'annualRatePct', label: 'Rate %', format: 'percent', align: 'right'},
    {key: 'tinStatus', label: 'TIN', format: 'text'},
    {key: 'maturityDate', label: 'Maturity', format: 'date'},
  ];

  const remCols: ColumnDef[] = [
    {key: 'date', label: 'Date', format: 'date'},
    {key: 'channel', label: 'Channel', format: 'text'},
    {key: 'recipientBank', label: 'Recipient Bank', format: 'text'},
    {key: 'sentEur', label: 'Sent EUR', format: 'currency', defaultCurrency: 'EUR', align: 'right'},
    {key: 'receivedBdt', label: 'Received BDT', format: 'currency', defaultCurrency: 'BDT', align: 'right'},
    {key: 'incentiveBdt', label: '2.5% Incentive BDT', format: 'currency', defaultCurrency: 'BDT', align: 'right'},
  ];

  const bankCols: ColumnDef[] = [
    {key: 'bankName', label: 'Bank', format: 'text'},
    {key: 'accountName', label: 'Account', format: 'text'},
    {key: 'accountType', label: 'Type', format: 'text'},
    {key: 'balance', label: 'Balance (BDT)', format: 'currency', defaultCurrency: 'BDT', align: 'right'},
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="text-xs text-slate-500 dark:text-slate-400">
            Bangladesh Wealth Suite · Strictly BDT (৳)
          </div>
          <h2 className="font-display text-xl font-bold text-slate-900 dark:text-slate-100">
            DPS, Sanchaypatra, FDR, Mutual Funds &amp; Bank Ledger
          </h2>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => onOpenRecordModal('remittances', 'BD')}
            className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200">
            <Plus className="h-3.5 w-3.5 text-emerald-600" />
            <span>Add Remittance</span>
          </button>
          <button
            type="button"
            onClick={() => onOpenRecordModal('investments', 'BD')}
            className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-emerald-600 px-3.5 text-xs font-medium text-white hover:bg-emerald-700">
            <Plus className="h-3.5 w-3.5" />
            <span>Add BD Investment</span>
          </button>
        </div>
      </div>

      {/* BDT KPI Strip */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
          <div className="text-xs text-slate-500">Total Investment Value (BDT)</div>
          <div className="mt-1.5 font-mono text-xl font-bold text-emerald-700 tabular-nums dark:text-emerald-400">
            {formatBdt(totalPortfolio, privacy)}
          </div>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
          <div className="text-xs text-slate-500">Total Accrued Profit (BDT)</div>
          <div className="mt-1.5 font-mono text-xl font-bold text-blue-600 tabular-nums">
            {formatBdt(totalPortfolio - totalPrincipal, privacy)}
          </div>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
          <div className="text-xs text-slate-500">BD Bank Balances (BDT)</div>
          <div className="mt-1.5 font-mono text-xl font-bold text-slate-900 tabular-nums dark:text-slate-100">
            {formatBdt(totalBanks, privacy)}
          </div>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
          <div className="text-xs text-slate-500">2.5% Remittance Incentives</div>
          <div className="mt-1.5 font-mono text-xl font-bold text-emerald-600 tabular-nums">
            {formatBdt(totalIncentive, privacy)}
          </div>
        </div>
      </div>

      {/* Maturity Countdown Alert */}
      {upcomingMaturities.length > 0 && (
        <div className="rounded-xl border border-amber-300 bg-amber-50 p-3.5 text-xs text-amber-900 dark:border-amber-800 dark:bg-amber-950/60 dark:text-amber-200">
          <div className="flex items-center gap-2 font-semibold">
            <AlertTriangle className="h-4 w-4 text-amber-600" />
            <span>Upcoming Investment Maturities</span>
          </div>
          <div className="mt-1.5 flex flex-wrap gap-3">
            {upcomingMaturities.map((m) => (
              <span key={m.id} className="font-mono">
                {m.name} ({m.type}) matures in {m.diffDays} days ·{' '}
                {formatBdt(m.currentValue, privacy)}
              </span>
            ))}
          </div>
        </div>
      )}

      {/* Bangladesh Investments Table / Excel */}
      <UniversalDataCard
        cardId="bd_investments"
        title="Bangladesh Investment Portfolio (DPS / Sanchaypatra / FDR / Mutual Funds / Shares)"
        accentRegion="BD"
        rows={bdInvestments}
        columns={invCols}
        config={settings.cardConfigs?.['bd_investments']}
        privacyBlur={privacy}
        onConfigChange={(p) => updateCardConfig('bd_investments', p)}
        onUpdateCell={async (id, key, val) => {
          await upsertRecord('investments', {[key]: val}, id);
        }}
        onBulkDelete={async (ids) => {
          for (const id of ids) await deleteRecord('investments', id);
        }}
        onImportRows={async (parsed) => {
          await bulkUpsertRecords(
            'investments',
            parsed.map((r) => ({
              name: String(r['Instrument Name'] || r.name || 'BD Asset'),
              type: String(r.Type || 'DPS'),
              institution: String(r['Bank / Post Office'] || r.institution || 'Bank'),
              region: 'BD',
              currency: 'BDT',
              principal: Number(r['Principal (BDT)'] || r.principal || 0),
              currentValue: Number(r['Current Value (BDT)'] || r.currentValue || 0),
              annualRatePct: Number(r['Rate %'] || r.annualRatePct || 0),
            })),
          );
        }}
        onAddNew={() => onOpenRecordModal('investments', 'BD')}
      />

      {/* Remittance & Bank Accounts */}
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">
        <UniversalDataCard
          cardId="bd_remittances"
          title="Remittance & 2.5% Govt Incentive Ledger"
          accentRegion="BD"
          rows={remittances}
          columns={remCols}
          config={settings.cardConfigs?.['bd_remittances']}
          privacyBlur={privacy}
          onConfigChange={(p) => updateCardConfig('bd_remittances', p)}
          onUpdateCell={async (id, key, val) => {
            await upsertRecord('remittances', {[key]: val}, id);
          }}
          onAddNew={() => onOpenRecordModal('remittances', 'BD')}
          renderCardItem={(r) => (
            <div className="rounded-xl border border-slate-200/80 bg-slate-50/70 p-3.5 dark:border-slate-800 dark:bg-slate-950/40">
              <div className="flex justify-between text-xs text-slate-500">
                <span>{r.channel}</span>
                <span>{r.date}</span>
              </div>
              <div className="mt-1 flex items-baseline justify-between font-mono text-sm font-semibold tabular-nums">
                <span>{formatEur(r.sentEur, privacy)}</span>
                <span className="text-emerald-600">{formatBdt(r.receivedBdt, privacy)}</span>
              </div>
              <div className="mt-1 text-[11px] text-slate-500">
                2.5% Incentive: {formatBdt(r.incentiveBdt, privacy)}
              </div>
            </div>
          )}
        />

        <UniversalDataCard
          cardId="bd_bank_accounts"
          title="Bangladesh Multi-Bank Account Ledger"
          accentRegion="BD"
          rows={bdBanks}
          columns={bankCols}
          config={settings.cardConfigs?.['bd_bank_accounts']}
          privacyBlur={privacy}
          onConfigChange={(p) => updateCardConfig('bd_bank_accounts', p)}
          onUpdateCell={async (id, key, val) => {
            await upsertRecord('bank_accounts', {[key]: val}, id);
          }}
          onAddNew={() => onOpenRecordModal('bank_accounts', 'BD')}
        />
      </div>

      {/* Specialized Bangladesh Wealth Calculators: DPS, FDR Tax + Excise, Zakat */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center gap-2 text-xs text-slate-500">
            <Calculator className="h-3.5 w-3.5" />
            <span>DPS Compounder (BDT)</span>
          </div>
          <h3 className="mt-1 font-display text-base font-semibold text-slate-900 dark:text-slate-100">
            Monthly DPS Maturity
          </h3>
          <div className="mt-3 grid grid-cols-3 gap-2 text-xs">
            <label>
              <span className="text-slate-500">Monthly ৳</span>
              <input
                type="number"
                value={dpsMonthly}
                onChange={(e) => setDpsMonthly(Number(e.target.value) || 0)}
                className="mt-1 w-full rounded-lg border border-slate-200 px-2 py-1.5 font-mono dark:border-slate-700 dark:bg-slate-800"
              />
            </label>
            <label>
              <span className="text-slate-500">Years</span>
              <input
                type="number"
                value={dpsYears}
                onChange={(e) => setDpsYears(Number(e.target.value) || 1)}
                className="mt-1 w-full rounded-lg border border-slate-200 px-2 py-1.5 font-mono dark:border-slate-700 dark:bg-slate-800"
              />
            </label>
            <label>
              <span className="text-slate-500">Rate %</span>
              <input
                type="number"
                step="0.25"
                value={dpsRate}
                onChange={(e) => setDpsRate(Number(e.target.value) || 0)}
                className="mt-1 w-full rounded-lg border border-slate-200 px-2 py-1.5 font-mono dark:border-slate-700 dark:bg-slate-800"
              />
            </label>
          </div>
          <div className="mt-4 space-y-1 rounded-xl bg-slate-50 p-3 text-xs dark:bg-slate-950/50">
            <div className="flex justify-between">
              <span className="text-slate-500">Deposited</span>
              <span className="font-mono tabular-nums">
                {formatBdt(dpsProjection.deposited, privacy)}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">Projected Maturity</span>
              <span className="font-mono font-bold text-emerald-600 tabular-nums">
                {formatBdt(dpsProjection.maturity, privacy)}
              </span>
            </div>
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
          <div className="text-xs text-slate-500">FDR Source Tax (10%/15%) &amp; Excise Duty</div>
          <h3 className="mt-1 font-display text-base font-semibold text-slate-900 dark:text-slate-100">
            Net Annual FDR Yield
          </h3>
          <div className="mt-3 grid grid-cols-2 gap-2 text-xs">
            <label>
              <span className="text-slate-500">FDR Principal ৳</span>
              <input
                type="number"
                value={fdrPrincipal}
                onChange={(e) => setFdrPrincipal(Number(e.target.value) || 0)}
                className="mt-1 w-full rounded-lg border border-slate-200 px-2 py-1.5 font-mono dark:border-slate-700 dark:bg-slate-800"
              />
            </label>
            <label>
              <span className="text-slate-500">Annual Rate %</span>
              <input
                type="number"
                step="0.25"
                value={fdrRate}
                onChange={(e) => setFdrRate(Number(e.target.value) || 0)}
                className="mt-1 w-full rounded-lg border border-slate-200 px-2 py-1.5 font-mono dark:border-slate-700 dark:bg-slate-800"
              />
            </label>
          </div>
          <label className="mt-2.5 flex items-center gap-2 text-xs text-slate-600 dark:text-slate-300">
            <input
              type="checkbox"
              checked={hasTin}
              onChange={(e) => setHasTin(e.target.checked)}
            />
            <span>e-TIN Submitted (10% Tax vs 15%)</span>
          </label>
          <div className="mt-3 space-y-1 rounded-xl bg-slate-50 p-3 text-xs dark:bg-slate-950/50">
            <div className="flex justify-between">
              <span className="text-slate-500">Source Tax + Excise</span>
              <span className="font-mono text-rose-600 tabular-nums">
                -{formatBdt(fdrAnalysis.sourceTax + fdrAnalysis.exciseDuty, privacy)}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">Net Take-Home Profit</span>
              <span className="font-mono font-bold text-emerald-600 tabular-nums">
                {formatBdt(fdrAnalysis.netProfit, privacy)}
              </span>
            </div>
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
          <div className="text-xs text-slate-500">Annual 2.5% Zakat Calculator</div>
          <h3 className="mt-1 font-display text-base font-semibold text-slate-900 dark:text-slate-100">
            BD Wealth Zakat Estimator
          </h3>
          <div className="mt-3 text-xs">
            <label>
              <span className="text-slate-500">Deductible Short-Term Liabilities (BDT)</span>
              <input
                type="number"
                value={zakatDebts}
                onChange={(e) => setZakatDebts(Number(e.target.value) || 0)}
                className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-1.5 font-mono dark:border-slate-700 dark:bg-slate-800"
              />
            </label>
          </div>
          <div className="mt-4 space-y-1 rounded-xl bg-slate-50 p-3 text-xs dark:bg-slate-950/50">
            <div className="flex justify-between">
              <span className="text-slate-500">Net Zakatable Wealth</span>
              <span className="font-mono tabular-nums">{formatBdt(netZakatableBdt, privacy)}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">2.5% Zakat Due</span>
              <span className="font-mono font-bold text-blue-600 tabular-nums">
                {formatBdt(zakatDueBdt, privacy)}
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
