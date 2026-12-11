import React, {useMemo, useState} from 'react';
import {
  ArrowRight,
  Bell,
  CalendarClock,
  CheckCircle2,
  ChevronDown,
  Eye,
  FileSpreadsheet,
  FolderKanban,
  LayoutTemplate,
  Leaf,
  Minus,
  PieChart,
  Plus,
  RotateCcw,
  Save,
  Sparkles,
  Target,
  TrendingUp,
} from 'lucide-react';
import {
  DEFAULT_BD_REF_ORDER,
  DEFAULT_FR_REF_ORDER,
  useWallet,
} from '../context/WalletContext';
import {
  AppLanguage,
  CardCustomSettings,
  CardExcelConfig,
  CustomWidgetDef,
} from '../types/wallet';
import {exportRowsToXlsx} from '../utils/excelUtils';
import {formatBdt, formatEur} from '../utils/i18n';
import {EditableCardDataProps, EditableDashboardCard} from './EditableDashboardCard';
import {
  Airplane3D,
  Bank3D,
  CardCustomIcon,
  Chart3D,
  Coins3D,
  FlagBD,
  FlagFR,
  House3D,
  Piggy3D,
  Robot3D,
  Shares3D,
  Tiger3D,
  Trophy3D,
  Wallet3D,
} from './Illustrations3D';
import {RecordModalKind} from './RecordModal';
import {ColumnDef} from './UniversalDataCard';

interface ReferenceDualDashboardProps {
  onOpenRecordModal: (kind: RecordModalKind, region?: 'FR' | 'BD') => void;
  onOpenAI: () => void;
}

const FULL_WIDTH_CARD_IDS = new Set([
  'bd_ref_balance',
  'bd_ref_categories',
  'bd_ref_actions',
  'fr_ref_balance',
  'fr_ref_categories',
  'fr_ref_actions',
]);

function isKnownRefOrCustomCard(id: string, customIds: Set<string>): boolean {
  return (
    DEFAULT_BD_REF_ORDER.includes(id) ||
    DEFAULT_FR_REF_ORDER.includes(id) ||
    customIds.has(id)
  );
}

function resolvePanelOrder(
  savedOrder: string[] | undefined,
  otherPanelOrder: string[] | undefined,
  defaultOrder: string[],
  panelRegion: 'bangladesh' | 'france',
  customWidgets: CustomWidgetDef[],
): string[] {
  const customIds = new Set(customWidgets.map((w) => w.id));
  const otherSet = new Set(otherPanelOrder ?? []);
  const result: string[] = [];
  const seen = new Set<string>();

  for (const id of savedOrder ?? []) {
    if (isKnownRefOrCustomCard(id, customIds) && !seen.has(id)) {
      result.push(id);
      seen.add(id);
    }
  }
  for (const id of defaultOrder) {
    if (!seen.has(id) && !otherSet.has(id)) {
      result.push(id);
      seen.add(id);
    }
  }
  for (const w of customWidgets) {
    const matchesPanel =
      w.region === panelRegion || (w.region === 'home' && panelRegion === 'france');
    if (matchesPanel && !seen.has(w.id) && !otherSet.has(w.id)) {
      result.push(w.id);
      seen.add(w.id);
    }
  }
  return result;
}

export const ReferenceDualDashboard: React.FC<ReferenceDualDashboardProps> = ({
  onOpenRecordModal,
  onOpenAI,
}) => {
  const {
    user,
    incomes,
    expenses,
    investments,
    bankAccounts,
    loans,
    goals,
    notesVault,
    settings,
    updateSettings,
    updateCardConfig,
    updateCardCustomization,
    restoreDefaultLayout,
    saveNamedLayout,
    loadNamedLayout,
    upsertRecord,
    deleteRecord,
    bulkUpsertRecords,
    setActiveSection,
  } = useWallet();

  const [dragInfo, setDragInfo] = useState<{cardId: string; fromPanel: 'BD' | 'FR'} | null>(null);
  const [newLayoutName, setNewLayoutName] = useState('');
  const [showSaveLayout, setShowSaveLayout] = useState(false);
  const [showCreateCard, setShowCreateCard] = useState(false);
  const [showHiddenDrawer, setShowHiddenDrawer] = useState(false);
  const [bdLangMenuOpen, setBdLangMenuOpen] = useState(false);
  const [frLangMenuOpen, setFrLangMenuOpen] = useState(false);

  // New custom card creator state
  const [newCardTitle, setNewCardTitle] = useState('');
  const [newCardRegion, setNewCardRegion] = useState<'bangladesh' | 'france'>('bangladesh');
  const [newCardFormula, setNewCardFormula] = useState('NET_SAVINGS');
  const [newCardKind, setNewCardKind] = useState<'kpi' | 'excel' | 'chart'>('kpi');

  const privacy = Boolean(settings.privacyBlur);
  const viewMode = settings.dashboardViewMode ?? 'dual';
  const hiddenSet = useMemo(
    () => new Set(settings.hiddenDashboardCardIds ?? []),
    [settings.hiddenDashboardCardIds],
  );
  const customWidgets = useMemo(
    () => settings.customWidgets ?? [],
    [settings.customWidgets],
  );

  const bdOrder = useMemo(
    () =>
      resolvePanelOrder(
        settings.bangladeshCardOrder,
        settings.franceCardOrder,
        DEFAULT_BD_REF_ORDER,
        'bangladesh',
        customWidgets,
      ),
    [settings.bangladeshCardOrder, settings.franceCardOrder, customWidgets],
  );

  const frOrder = useMemo(
    () =>
      resolvePanelOrder(
        settings.franceCardOrder,
        settings.bangladeshCardOrder,
        DEFAULT_FR_REF_ORDER,
        'france',
        customWidgets,
      ),
    [settings.franceCardOrder, settings.bangladeshCardOrder, customWidgets],
  );

  // ===== Live Bangladesh Financial Metrics (Strictly BDT ৳) =====
  const bdInvestments = useMemo(
    () => investments.filter((i) => i.region === 'BD'),
    [investments],
  );
  const bdBanks = useMemo(
    () => bankAccounts.filter((b) => b.region === 'BD'),
    [bankAccounts],
  );
  const bdIncomes = useMemo(
    () => incomes.filter((i) => i.region === 'BD'),
    [incomes],
  );
  const bdExpenses = useMemo(
    () => expenses.filter((e) => e.region === 'BD'),
    [expenses],
  );
  const bdGoals = useMemo(
    () => goals.filter((g) => g.region === 'BD'),
    [goals],
  );

  const bdSanchaypatraSum = bdInvestments
    .filter((i) => i.type.toLowerCase().includes('sanchay'))
    .reduce((s, i) => s + i.currentValue, 0);
  const bdDpsSum = bdInvestments
    .filter((i) => i.type.toLowerCase().includes('dps'))
    .reduce((s, i) => s + i.currentValue, 0);
  const bdFundSum = bdInvestments
    .filter(
      (i) =>
        i.type.toLowerCase().includes('mutual') ||
        i.type.toLowerCase().includes('share'),
    )
    .reduce((s, i) => s + i.currentValue, 0);
  const bdFdrSum = bdInvestments
    .filter((i) => i.type.toLowerCase().includes('fdr'))
    .reduce((s, i) => s + i.currentValue, 0);
  const bdBankSum = bdBanks.reduce((s, b) => s + b.balance, 0);
  const bdInvTotal = bdInvestments.reduce((s, i) => s + i.currentValue, 0);
  const bdTotalWealth = bdInvTotal + bdBankSum;
  const bdExpectedReturn = bdInvestments.reduce(
    (s, i) => s + Math.round((i.currentValue * (i.annualRatePct || 0)) / 100),
    0,
  );
  const bdGrowthPct =
    bdInvTotal > 0 ? ((bdExpectedReturn / bdInvTotal) * 100).toFixed(1) : '0.0';

  const bdRecentTransactions = useMemo(() => {
    const items = [
      ...bdIncomes.map((i) => ({
        id: i.id,
        title: i.title,
        category: i.category,
        amount: i.amount,
        currency: 'BDT' as const,
        date: i.date,
        isPositive: true,
        sourceCol: 'incomes' as const,
      })),
      ...bdExpenses.map((e) => ({
        id: e.id,
        title: e.title,
        category: e.category,
        amount: e.amount,
        currency: 'BDT' as const,
        date: e.date,
        isPositive: false,
        sourceCol: 'expenses' as const,
      })),
    ];
    return items.sort((a, b) => String(b.date).localeCompare(String(a.date)));
  }, [bdIncomes, bdExpenses]);

  const bdMaturityEvents = useMemo(() => {
    return bdInvestments
      .filter((i) => Boolean(i.maturityDate))
      .sort((a, b) => String(a.maturityDate).localeCompare(String(b.maturityDate)));
  }, [bdInvestments]);

  // ===== Live France Financial Metrics (Strictly EUR €) =====
  const frIncomes = useMemo(() => incomes.filter((i) => i.region === 'FR'), [incomes]);
  const frExpenses = useMemo(() => expenses.filter((e) => e.region === 'FR'), [expenses]);
  const frInvestments = useMemo(() => investments.filter((i) => i.region === 'FR'), [investments]);
  const frBanks = useMemo(() => bankAccounts.filter((b) => b.region === 'FR'), [bankAccounts]);
  const frGoals = useMemo(() => goals.filter((g) => g.region === 'FR'), [goals]);
  const frLoans = useMemo(() => loans.filter((l) => l.region === 'FR'), [loans]);

  const frBankSum = frBanks.reduce((s, b) => s + b.balance, 0);
  const frDpsSavingsSum = frInvestments
    .filter(
      (i) =>
        i.type.toLowerCase().includes('dps') ||
        i.type.toLowerCase().includes('savings') ||
        i.type.toLowerCase().includes('livret'),
    )
    .reduce((s, i) => s + i.currentValue, 0);
  const frMutualSum = frInvestments
    .filter(
      (i) =>
        i.type.toLowerCase().includes('mutual') ||
        i.type.toLowerCase().includes('etf'),
    )
    .reduce((s, i) => s + i.currentValue, 0);
  const frSharesSum = frInvestments
    .filter((i) => i.type.toLowerCase().includes('share'))
    .reduce((s, i) => s + i.currentValue, 0);
  const frIncomeSum = frIncomes.reduce((s, i) => s + i.amount, 0);
  const frExpenseSum = frExpenses.reduce((s, e) => s + e.amount, 0);
  const frNetCashflow = frIncomeSum - frExpenseSum;
  const frInvTotal = frInvestments.reduce((s, i) => s + i.currentValue, 0);
  const frTotalPortfolio = frBankSum + frInvTotal > 0 ? frBankSum + frInvTotal : Math.max(0, frNetCashflow);
  const frSavingsPct =
    frIncomeSum > 0 ? (((frIncomeSum - frExpenseSum) / frIncomeSum) * 100).toFixed(1) : '0.0';

  const frRecentTransactions = useMemo(() => {
    const items = [
      ...frIncomes.map((i) => ({
        id: i.id,
        title: i.title,
        category: i.category,
        amount: i.amount,
        currency: 'EUR' as const,
        date: i.date,
        isPositive: true,
        sourceCol: 'incomes' as const,
      })),
      ...frExpenses.map((e) => ({
        id: e.id,
        title: e.title,
        category: e.category,
        amount: e.amount,
        currency: 'EUR' as const,
        date: e.date,
        isPositive: false,
        sourceCol: 'expenses' as const,
      })),
    ];
    return items.sort((a, b) => String(b.date).localeCompare(String(a.date)));
  }, [frIncomes, frExpenses]);

  const frUpcomingEvents = useMemo(() => {
    const pendingBills = frExpenses
      .filter(
        (e) =>
          e.paymentStatus === 'Impayé' ||
          e.paymentStatus === 'Partiel' ||
          e.recurring,
      )
      .map((e) => ({
        id: e.id,
        title: e.title,
        sub: `${e.paymentStatus || 'Recurring'} · ${e.date}`,
        amount: e.amount,
      }));
    const loanItems = frLoans.map((l) => ({
      id: l.id,
      title: l.title,
      sub: `EMI Day ${l.dueDay} · ${l.lender}`,
      amount: l.monthlyEmi,
    }));
    return [...pendingBills, ...loanItems];
  }, [frExpenses, frLoans]);

  const bdAlertCount = notesVault.filter((n) => n.region === 'BD' && !n.completed).length + bdMaturityEvents.length;
  const frAlertCount =
    notesVault.filter((n) => n.region === 'FR' && !n.completed).length +
    frExpenses.filter((e) => e.paymentStatus === 'Impayé' || e.paymentStatus === 'Partiel').length;

  // ===== Drag, Drop, Reorder, Swap Panel, Duplicate =====
  const handleDropOnCard = async (targetCardId: string, targetPanel: 'BD' | 'FR') => {
    if (!dragInfo || dragInfo.cardId === targetCardId) {
      setDragInfo(null);
      return;
    }
    const {cardId, fromPanel} = dragInfo;
    setDragInfo(null);

    const nextBd = [...bdOrder];
    const nextFr = [...frOrder];

    if (fromPanel === targetPanel) {
      const list = fromPanel === 'BD' ? nextBd : nextFr;
      const fromIdx = list.indexOf(cardId);
      const toIdx = list.indexOf(targetCardId);
      if (fromIdx === -1 || toIdx === -1) return;
      const [moved] = list.splice(fromIdx, 1);
      list.splice(toIdx, 0, moved);
      await updateSettings(
        fromPanel === 'BD'
          ? {bangladeshCardOrder: list}
          : {franceCardOrder: list},
        `Reordered ${fromPanel} cards`,
      );
    } else {
      const sourceList = fromPanel === 'BD' ? nextBd : nextFr;
      const targetList = targetPanel === 'BD' ? nextBd : nextFr;
      const fromIdx = sourceList.indexOf(cardId);
      if (fromIdx === -1) return;
      sourceList.splice(fromIdx, 1);
      const toIdx = targetList.indexOf(targetCardId);
      if (toIdx === -1) targetList.push(cardId);
      else targetList.splice(toIdx, 0, cardId);
      await updateSettings(
        {
          bangladeshCardOrder: nextBd,
          franceCardOrder: nextFr,
        },
        `Moved ${cardId} from ${fromPanel} to ${targetPanel}`,
      );
    }
  };

  const handleMoveDirection = async (
    cardId: string,
    panel: 'BD' | 'FR',
    dir: 'up' | 'down',
  ) => {
    const list = [...(panel === 'BD' ? bdOrder : frOrder)];
    const idx = list.indexOf(cardId);
    if (idx === -1) return;
    const swapIdx = dir === 'up' ? idx - 1 : idx + 1;
    if (swapIdx < 0 || swapIdx >= list.length) return;
    [list[idx], list[swapIdx]] = [list[swapIdx], list[idx]];
    await updateSettings(
      panel === 'BD' ? {bangladeshCardOrder: list} : {franceCardOrder: list},
      `Moved ${cardId} ${dir}`,
    );
  };

  const handleSwapPanel = async (cardId: string, currentPanel: 'BD' | 'FR') => {
    const nextBd = [...bdOrder];
    const nextFr = [...frOrder];
    if (currentPanel === 'BD') {
      const idx = nextBd.indexOf(cardId);
      if (idx !== -1) nextBd.splice(idx, 1);
      if (!nextFr.includes(cardId)) nextFr.push(cardId);
    } else {
      const idx = nextFr.indexOf(cardId);
      if (idx !== -1) nextFr.splice(idx, 1);
      if (!nextBd.includes(cardId)) nextBd.push(cardId);
    }
    await updateSettings(
      {bangladeshCardOrder: nextBd, franceCardOrder: nextFr},
      `Moved ${cardId} to ${currentPanel === 'BD' ? 'France' : 'Bangladesh'} panel`,
    );
  };

  const handleDuplicateCard = async (
    sourceId: string,
    defaultTitle: string,
    panel: 'BD' | 'FR',
  ) => {
    const newId = `custom_dup_${Date.now()}`;
    const customTitle = `${settings.cardCustomizations?.[sourceId]?.title || defaultTitle} (Copy)`;
    const widget: CustomWidgetDef = {
      id: newId,
      title: customTitle,
      region: panel === 'BD' ? 'bangladesh' : 'france',
      kind: 'kpi',
      metricFormula: sourceId,
      currency: panel === 'BD' ? 'BDT' : 'EUR',
      accent: panel === 'BD' ? '#10b981' : '#2563eb',
    };
    const nextCustom = [...customWidgets, widget];
    const nextBd = panel === 'BD' ? [...bdOrder, newId] : bdOrder;
    const nextFr = panel === 'FR' ? [...frOrder, newId] : frOrder;
    await updateSettings(
      {
        customWidgets: nextCustom,
        bangladeshCardOrder: nextBd,
        franceCardOrder: nextFr,
      },
      `Duplicated ${defaultTitle}`,
    );
  };

  const handleHideCard = async (cardId: string) => {
    const next = new Set(hiddenSet);
    next.add(cardId);
    await updateSettings(
      {hiddenDashboardCardIds: Array.from(next)},
      `Hid card ${cardId}`,
    );
  };

  const handleDeleteCard = async (cardId: string, isCustom: boolean) => {
    if (isCustom) {
      await updateSettings(
        {
          customWidgets: customWidgets.filter((w) => w.id !== cardId),
          bangladeshCardOrder: bdOrder.filter((id) => id !== cardId),
          franceCardOrder: frOrder.filter((id) => id !== cardId),
        },
        `Deleted custom card ${cardId}`,
      );
    } else {
      await handleHideCard(cardId);
    }
  };

  const handleCreateCustomSection = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCardTitle.trim()) return;
    const newId = `custom_${Date.now()}`;
    const widget: CustomWidgetDef = {
      id: newId,
      title: newCardTitle.trim(),
      region: newCardRegion,
      kind: newCardKind,
      metricFormula: newCardFormula,
      currency: newCardRegion === 'bangladesh' ? 'BDT' : 'EUR',
      accent: newCardRegion === 'bangladesh' ? '#10b981' : '#2563eb',
    };
    const nextCustom = [...customWidgets, widget];
    const nextBd = newCardRegion === 'bangladesh' ? [...bdOrder, newId] : bdOrder;
    const nextFr = newCardRegion === 'france' ? [...frOrder, newId] : frOrder;
    await updateSettings(
      {
        customWidgets: nextCustom,
        bangladeshCardOrder: nextBd,
        franceCardOrder: nextFr,
      },
      `Created section "${widget.title}"`,
    );
    setNewCardTitle('');
    setShowCreateCard(false);
  };

  // ===== Shared Column Definitions for Card -> Excel/Table Mode =====
  const bdInvColumns: ColumnDef[] = [
    {key: 'name', label: 'Investment', format: 'text'},
    {key: 'type', label: 'Type', format: 'text'},
    {key: 'institution', label: 'Institution', format: 'text'},
    {key: 'currentValue', label: 'Value (৳)', format: 'currency', defaultCurrency: 'BDT', align: 'right'},
    {key: 'annualRatePct', label: 'Rate %', format: 'percent', align: 'right'},
    {key: 'maturityDate', label: 'Maturity', format: 'date'},
  ];

  const frLedgerColumns: ColumnDef[] = [
    {key: 'title', label: 'Title', format: 'text'},
    {key: 'category', label: 'Category', format: 'text'},
    {key: 'amount', label: 'Amount (€)', format: 'currency', defaultCurrency: 'EUR', align: 'right'},
    {key: 'date', label: 'Date', format: 'date'},
  ];

  const bdLedgerColumns: ColumnDef[] = [
    {key: 'title', label: 'Description', format: 'text'},
    {key: 'category', label: 'Category', format: 'text'},
    {key: 'amount', label: 'Amount (৳)', format: 'currency', defaultCurrency: 'BDT', align: 'right'},
    {key: 'date', label: 'Date', format: 'date'},
  ];

  const goalColumns: ColumnDef[] = [
    {key: 'title', label: 'Goal', format: 'text'},
    {key: 'category', label: 'Category', format: 'text'},
    {key: 'currentAmount', label: 'Saved', format: 'currency', currencyKey: 'currency', align: 'right'},
    {key: 'targetAmount', label: 'Target', format: 'currency', currencyKey: 'currency', align: 'right'},
    {key: 'deadline', label: 'Deadline', format: 'date'},
  ];

  // ===== Render Any Card by ID Inside Any Panel =====
  const renderCardById = (
    cardId: string,
    panel: 'BD' | 'FR',
    idx: number,
    listLen: number,
  ) => {
    const custom: CardCustomSettings | undefined = settings.cardCustomizations?.[cardId];
    const excelCfg: CardExcelConfig | undefined = settings.cardConfigs?.[cardId];
    const customWidget = customWidgets.find((w) => w.id === cardId);
    const titleOverride = custom?.title;

    // Resolve underlying dataset so switching any card to Excel/Table works on real synced data
    let defaultTitle = 'Card';
    let dataProps: EditableCardDataProps<{id: string; [key: string]: unknown}> = {
      rows: bdInvestments,
      columns: bdInvColumns,
    };
    let onEditAction: (() => void) | undefined;
    let cardBody: React.ReactNode = null;

    if (cardId === 'bd_ref_balance') {
      defaultTitle = 'মোট সম্পদ (৳)';
      dataProps = {
        rows: bdInvestments,
        columns: bdInvColumns,
        onUpdateCell: async (id, key, val) => {
          await upsertRecord('investments', {[key]: val}, id);
        },
        onBulkDelete: async (ids) => {
          for (const id of ids) await deleteRecord('investments', id);
        },
        onAddNew: () => onOpenRecordModal('investments', 'BD'),
      };
      onEditAction = () => onOpenRecordModal('investments', 'BD');
      const bgStyle = custom?.color
        ? {background: `linear-gradient(135deg, ${custom.color}, #15803d)`}
        : undefined;
      cardBody = (
        <div
          style={bgStyle}
          className="relative overflow-hidden rounded-2xl bg-gradient-to-r from-emerald-600 via-emerald-500 to-green-500 px-4 py-4 text-white shadow-lg">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3.5">
              <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-white/15 backdrop-blur-xs shadow-inner">
                {custom?.iconKey ? (
                  <CardCustomIcon iconKey={custom.iconKey} className="h-8 w-8 text-white" />
                ) : (
                  <Wallet3D className="h-12 w-12" accent="#16a34a" />
                )}
              </div>
              <div>
                <div className="text-xs font-medium text-emerald-50/95">
                  {titleOverride || 'মোট সম্পদ (৳)'}
                </div>
                <div className="mt-0.5 font-display text-2xl sm:text-3xl font-extrabold tracking-tight tabular-nums">
                  {formatBdt(bdTotalWealth, privacy)}
                </div>
                <div className="mt-0.5 flex items-center gap-1 text-[11px] font-medium text-lime-200">
                  <span>▲ +{bdGrowthPct}% avg annual yield</span>
                  <span className="text-emerald-100/80">
                    ({bdInvestments.length} assets · {bdBanks.length} banks)
                  </span>
                </div>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setActiveSection('bangladesh')}
              className="inline-flex items-center gap-1.5 rounded-full bg-emerald-800/45 px-4 py-2 text-xs font-semibold text-white ring-1 ring-white/30 backdrop-blur-xs transition-all hover:bg-emerald-900/60">
              <span>বিস্তারিত দেখুন</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      );
    } else if (cardId === 'bd_ref_categories') {
      defaultTitle = 'Bangladesh Portfolio Breakdown';
      dataProps = {
        rows: bdInvestments,
        columns: bdInvColumns,
        onUpdateCell: async (id, key, val) => {
          await upsertRecord('investments', {[key]: val}, id);
        },
        onAddNew: () => onOpenRecordModal('investments', 'BD'),
      };
      onEditAction = () => onOpenRecordModal('investments', 'BD');
      const tiles = [
        {
          label: 'সঞ্চয়পত্র',
          value: formatBdt(bdSanchaypatraSum, privacy),
          icon: <Trophy3D className="h-10 w-10" />,
          bg: 'from-amber-100/95 via-yellow-50 to-amber-50 border-amber-200/80',
          txt: 'text-amber-950',
        },
        {
          label: 'DPS',
          value: formatBdt(bdDpsSum, privacy),
          icon: <Bank3D className="h-10 w-10" color="#7c3aed" />,
          bg: 'from-purple-100/95 via-violet-50 to-fuchsia-50 border-purple-200/80',
          txt: 'text-purple-950',
        },
        {
          label: 'বিনিয়োগ ফান্ড',
          value: formatBdt(bdFundSum, privacy),
          icon: <Chart3D className="h-10 w-10" />,
          bg: 'from-sky-100/95 via-blue-50 to-cyan-50 border-sky-200/80',
          txt: 'text-sky-950',
        },
        {
          label: 'এফডিআর',
          value: formatBdt(bdFdrSum + bdBankSum, privacy),
          icon: <Coins3D className="h-10 w-10" />,
          bg: 'from-yellow-100/95 via-amber-50 to-orange-50 border-amber-200/80',
          txt: 'text-amber-950',
        },
      ];
      cardBody = (
        <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
          {tiles.map((tile) => (
            <button
              key={tile.label}
              type="button"
              onClick={() => setActiveSection('bangladesh')}
              className={`flex flex-col items-center justify-center rounded-2xl border bg-gradient-to-b ${tile.bg} px-2.5 py-3 text-center shadow-sm transition-transform hover:-translate-y-0.5`}>
              {tile.icon}
              <span className={`mt-1 text-xs font-bold ${tile.txt}`}>{tile.label}</span>
              <span className="mt-0.5 font-mono text-xs font-extrabold text-slate-900 tabular-nums">
                {tile.value}
              </span>
            </button>
          ))}
        </div>
      );
    } else if (cardId === 'bd_ref_goal') {
      defaultTitle = 'আমার লক্ষ্য';
      const topGoal = bdGoals[0];
      const pct =
        topGoal && topGoal.targetAmount > 0
          ? Math.min(100, Math.round((topGoal.currentAmount / topGoal.targetAmount) * 100))
          : 0;
      dataProps = {
        rows: bdGoals,
        columns: goalColumns,
        onUpdateCell: async (id, key, val) => {
          await upsertRecord('goals', {[key]: val}, id);
        },
        onAddNew: () => onOpenRecordModal('goals', 'BD'),
      };
      onEditAction = () => onOpenRecordModal('goals', 'BD');
      cardBody = (
        <div className="flex h-full flex-col justify-between rounded-2xl border border-emerald-100 bg-white/95 p-3.5 shadow-sm backdrop-blur-md">
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0">
              <div className="flex items-center gap-1.5">
                <span className="flex h-6 w-6 items-center justify-center rounded-full bg-rose-100 text-rose-600">
                  <Target className="h-3.5 w-3.5" />
                </span>
                <h4 className="truncate font-display text-sm font-bold text-slate-900">
                  {titleOverride || 'আমার লক্ষ্য'}
                </h4>
              </div>
              <p className="mt-1.5 text-xs font-medium text-slate-600">
                {topGoal
                  ? `${topGoal.title} (${formatBdt(topGoal.targetAmount, privacy)})`
                  : 'লক্ষ্য যোগ করুন (Add BD Goal)'}
              </p>
            </div>
            <House3D className="h-14 w-16 shrink-0" />
          </div>
          <div className="mt-2.5 flex items-center gap-2.5">
            <div className="h-3.5 flex-1 overflow-hidden rounded-full bg-emerald-100 p-0.5">
              <div
                style={{
                  width: `${pct}%`,
                  backgroundColor: custom?.color || undefined,
                }}
                className="h-full rounded-full bg-gradient-to-r from-emerald-500 to-green-600 transition-all"
              />
            </div>
            <span className="font-mono text-sm font-extrabold text-slate-900 tabular-nums">
              {pct}%
            </span>
          </div>
        </div>
      );
    } else if (cardId === 'bd_ref_events') {
      defaultTitle = 'সর্বশেষ কার্যক্রম';
      dataProps = {
        rows: bdInvestments,
        columns: bdInvColumns,
        onAddNew: () => onOpenRecordModal('investments', 'BD'),
      };
      cardBody = (
        <div className="flex h-full flex-col justify-between rounded-2xl border border-emerald-100 bg-white/95 p-3.5 shadow-sm backdrop-blur-md">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-1.5">
              <span className="flex h-6 w-6 items-center justify-center rounded-full bg-emerald-100 text-emerald-700">
                <CalendarClock className="h-3.5 w-3.5" />
              </span>
              <h4 className="truncate font-display text-sm font-bold text-slate-900">
                {titleOverride || 'সর্বশেষ কার্যক্রম'}
              </h4>
            </div>
            <button
              type="button"
              onClick={() => setActiveSection('calendar')}
              className="text-[11px] font-semibold text-blue-600 hover:underline whitespace-nowrap">
              View All &gt;
            </button>
          </div>
          <div className="mt-2.5 space-y-2 text-xs">
            {bdMaturityEvents.length === 0 ? (
              <div className="rounded-xl bg-emerald-50/70 px-3 py-2 text-[11px] text-emerald-800">
                No maturity dates set yet. Add maturity dates on BD investments to track renewals.
              </div>
            ) : (
              bdMaturityEvents.slice(0, 3).map((m) => (
                <div key={m.id} className="flex items-center justify-between gap-2">
                  <div className="flex min-w-0 items-center gap-1.5">
                    <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-emerald-600" />
                    <span className="truncate font-medium text-slate-800">
                      {m.name} ({m.type})
                    </span>
                  </div>
                  <span className="shrink-0 font-mono text-[11px] font-semibold text-emerald-700">
                    {m.maturityDate}
                  </span>
                </div>
              ))
            )}
          </div>
        </div>
      );
    } else if (cardId === 'bd_ref_transactions') {
      defaultTitle = 'সাম্প্রতিক লেনদেন';
      dataProps = {
        rows: bdRecentTransactions,
        columns: bdLedgerColumns,
        onUpdateCell: async (id, key, val) => {
          const item = bdRecentTransactions.find((r) => r.id === id);
          if (!item) return;
          await upsertRecord(item.sourceCol, {[key]: val}, id);
        },
        onAddNew: () => onOpenRecordModal('incomes', 'BD'),
      };
      onEditAction = () => onOpenRecordModal('incomes', 'BD');
      cardBody = (
        <div className="flex h-full flex-col justify-between rounded-2xl border border-emerald-100 bg-white/95 p-3.5 shadow-sm backdrop-blur-md">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-1.5">
              <span className="flex h-6 w-6 items-center justify-center rounded-full bg-sky-100 text-sky-600">
                <TrendingUp className="h-3.5 w-3.5" />
              </span>
              <h4 className="truncate font-display text-sm font-bold text-slate-900">
                {titleOverride || 'সাম্প্রতিক লেনদেন'}
              </h4>
            </div>
            <button
              type="button"
              onClick={() => setActiveSection('excel')}
              className="text-[11px] font-semibold text-blue-600 hover:underline whitespace-nowrap">
              View All &gt;
            </button>
          </div>
          <div className="mt-2.5 space-y-2 text-xs">
            {bdRecentTransactions.length === 0 ? (
              <div className="rounded-xl bg-slate-50 px-3 py-2 text-[11px] text-slate-600">
                No BDT transactions yet. Tap টাকা যোগ or খরচ যোগ below.
              </div>
            ) : (
              bdRecentTransactions.slice(0, 3).map((tx) => (
                <div key={tx.id} className="flex items-center justify-between gap-2">
                  <div className="flex min-w-0 items-center gap-1.5">
                    <span
                      className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-[10px] font-bold text-white ${
                        tx.isPositive ? 'bg-emerald-500' : 'bg-rose-500'
                      }`}>
                      {tx.isPositive ? '+' : '-'}
                    </span>
                    <span className="truncate font-medium text-slate-800">{tx.title}</span>
                  </div>
                  <div className="flex shrink-0 items-center gap-2 font-mono text-[11px]">
                    <span
                      className={`font-bold tabular-nums ${
                        tx.isPositive ? 'text-emerald-600' : 'text-rose-600'
                      }`}>
                      {tx.isPositive ? '+' : '-'} {formatBdt(tx.amount, privacy)}
                    </span>
                    <span className="text-[10px] text-slate-400">{tx.date.slice(5)}</span>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      );
    } else if (cardId === 'bd_ref_tiger_ai') {
      defaultTitle = 'জাতীয় বিনিয়োগ AI';
      dataProps = {rows: bdInvestments, columns: bdInvColumns};
      onEditAction = onOpenAI;
      cardBody = (
        <div className="flex h-full items-center justify-between gap-2 rounded-2xl border border-amber-200/80 bg-gradient-to-br from-amber-50 via-white to-emerald-50 p-3 shadow-sm">
          <Tiger3D className="h-20 w-20 shrink-0 drop-shadow-sm" />
          <div className="flex min-w-0 flex-1 flex-col items-end text-right">
            <span className="rounded-xl bg-amber-100/90 px-2.5 py-1 text-[11px] font-bold text-amber-900">
              {titleOverride || 'জাতীয় বিনিয়োগ · উজ্জ্বল ভবিষ্যৎ'}
            </span>
            <p className="mt-1 text-[11px] text-slate-600">
              Sanchaypatra, DPS &amp; Tax AI
            </p>
            <button
              type="button"
              onClick={onOpenAI}
              className="mt-2 inline-flex items-center gap-1 rounded-full bg-gradient-to-r from-emerald-600 to-green-600 px-3.5 py-1.5 text-xs font-bold text-white shadow-sm hover:from-emerald-700 hover:to-green-700">
              <span>পরামর্শ নিন</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      );
    } else if (cardId === 'bd_ref_actions') {
      defaultTitle = 'Bangladesh Quick Actions';
      dataProps = {
        rows: bdRecentTransactions,
        columns: bdLedgerColumns,
        onAddNew: () => onOpenRecordModal('incomes', 'BD'),
      };
      cardBody = (
        <div className="space-y-2.5">
          <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
            <button
              type="button"
              onClick={() => onOpenRecordModal('incomes', 'BD')}
              className="flex flex-col items-center justify-center rounded-2xl border border-emerald-200 bg-gradient-to-b from-emerald-100/90 to-green-50 p-2.5 text-center shadow-xs transition-transform hover:-translate-y-0.5">
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-600 text-white shadow-xs">
                <Plus className="h-5 w-5" />
              </span>
              <span className="mt-1.5 text-xs font-bold text-emerald-950">টাকা যোগ</span>
              <span className="text-[10px] font-medium text-emerald-800">(Income)</span>
            </button>
            <button
              type="button"
              onClick={() => onOpenRecordModal('expenses', 'BD')}
              className="flex flex-col items-center justify-center rounded-2xl border border-rose-200 bg-gradient-to-b from-rose-100/90 to-pink-50 p-2.5 text-center shadow-xs transition-transform hover:-translate-y-0.5">
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-rose-500 text-white shadow-xs">
                <Minus className="h-5 w-5" />
              </span>
              <span className="mt-1.5 text-xs font-bold text-rose-950">খরচ যোগ</span>
              <span className="text-[10px] font-medium text-rose-800">(Expense)</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveSection('reports')}
              className="flex flex-col items-center justify-center rounded-2xl border border-sky-200 bg-gradient-to-b from-sky-100/90 to-blue-50 p-2.5 text-center shadow-xs transition-transform hover:-translate-y-0.5">
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-blue-600 text-white shadow-xs">
                <PieChart className="h-5 w-5" />
              </span>
              <span className="mt-1.5 text-xs font-bold text-sky-950">রিপোর্ট দেখুন</span>
              <span className="text-[10px] font-medium text-sky-800">(Reports)</span>
            </button>
            <button
              type="button"
              onClick={() =>
                exportRowsToXlsx(
                  `BD-Portfolio-${new Date().toISOString().slice(0, 10)}.xlsx`,
                  'BD Wealth',
                  bdInvestments,
                )
              }
              className="flex flex-col items-center justify-center rounded-2xl border border-violet-200 bg-gradient-to-b from-violet-100/90 to-purple-50 p-2.5 text-center shadow-xs transition-transform hover:-translate-y-0.5">
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-violet-600 text-white shadow-xs">
                <FileSpreadsheet className="h-5 w-5" />
              </span>
              <span className="mt-1.5 text-xs font-bold text-violet-950">Excel Export</span>
              <span className="text-[10px] font-medium text-violet-800">.XLSX Sheet</span>
            </button>
          </div>
          <button
            type="button"
            onClick={() => setActiveSection('bangladesh')}
            className="flex w-full items-center justify-between rounded-full border border-emerald-200 bg-white/95 px-4 py-2 text-xs font-bold text-emerald-900 shadow-xs hover:bg-emerald-50">
            <span className="flex items-center gap-2">
              <Leaf className="h-4 w-4 text-emerald-600" />
              <span>সঠিক পরিকল্পনায়, সহজে জীবনের পথে</span>
            </span>
            <ArrowRight className="h-4 w-4 text-emerald-700" />
          </button>
        </div>
      );
    } else if (cardId === 'fr_ref_balance') {
      defaultTitle = 'Total Portfolio';
      dataProps = {
        rows: frRecentTransactions,
        columns: frLedgerColumns,
        onUpdateCell: async (id, key, val) => {
          const item = frRecentTransactions.find((r) => r.id === id);
          if (!item) return;
          await upsertRecord(item.sourceCol, {[key]: val}, id);
        },
        onAddNew: () => onOpenRecordModal('incomes', 'FR'),
      };
      onEditAction = () => onOpenRecordModal('incomes', 'FR');
      const bgStyle = custom?.color
        ? {background: `linear-gradient(135deg, ${custom.color}, #1d4ed8)`}
        : undefined;
      cardBody = (
        <div
          style={bgStyle}
          className="relative overflow-hidden rounded-2xl bg-gradient-to-r from-blue-600 via-blue-500 to-sky-500 px-4 py-4 text-white shadow-lg">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3.5">
              <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-white/15 backdrop-blur-xs shadow-inner">
                {custom?.iconKey ? (
                  <CardCustomIcon iconKey={custom.iconKey} className="h-8 w-8 text-white" />
                ) : (
                  <Wallet3D className="h-12 w-12" accent="#2563eb" />
                )}
              </div>
              <div>
                <div className="text-xs font-medium text-blue-50/95">
                  {titleOverride || 'Total Portfolio'}
                </div>
                <div className="mt-0.5 font-display text-2xl sm:text-3xl font-extrabold tracking-tight tabular-nums">
                  {formatEur(frTotalPortfolio, privacy)}
                </div>
                <div className="mt-0.5 flex items-center gap-1 text-[11px] font-medium text-emerald-200">
                  <span>▲ {frSavingsPct}% net cashflow margin</span>
                  <span className="text-blue-100/80">
                    ({frBanks.length} banks · {frInvestments.length} assets)
                  </span>
                </div>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setActiveSection('france')}
              className="inline-flex items-center gap-1.5 rounded-full bg-blue-800/45 px-4 py-2 text-xs font-semibold text-white ring-1 ring-white/30 backdrop-blur-xs transition-all hover:bg-blue-900/60">
              <span>View Details</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      );
    } else if (cardId === 'fr_ref_categories') {
      defaultTitle = 'France Portfolio Breakdown';
      dataProps = {
        rows: frBanks,
        columns: [
          {key: 'bankName', label: 'Bank', format: 'text'},
          {key: 'accountName', label: 'Account', format: 'text'},
          {key: 'balance', label: 'Balance (€)', format: 'currency', defaultCurrency: 'EUR', align: 'right'},
        ],
        onAddNew: () => onOpenRecordModal('bank_accounts', 'FR'),
      };
      onEditAction = () => onOpenRecordModal('bank_accounts', 'FR');
      const tiles = [
        {
          label: 'Bank FR',
          value: formatEur(frBankSum, privacy),
          icon: <Bank3D className="h-10 w-10" color="#16a34a" />,
          bg: 'from-emerald-100/95 via-green-50 to-teal-50 border-emerald-200/80',
          txt: 'text-emerald-950',
        },
        {
          label: 'DPS',
          value: formatEur(frDpsSavingsSum, privacy),
          icon: <Piggy3D className="h-10 w-10" />,
          bg: 'from-purple-100/95 via-violet-50 to-fuchsia-50 border-purple-200/80',
          txt: 'text-purple-950',
        },
        {
          label: 'Mutual Fund',
          value: formatEur(frMutualSum, privacy),
          icon: <Chart3D className="h-10 w-10" />,
          bg: 'from-sky-100/95 via-blue-50 to-indigo-50 border-sky-200/80',
          txt: 'text-sky-950',
        },
        {
          label: 'Shares',
          value: formatEur(frSharesSum, privacy),
          icon: <Shares3D className="h-10 w-10" />,
          bg: 'from-orange-100/95 via-amber-50 to-yellow-50 border-orange-200/80',
          txt: 'text-orange-950',
        },
      ];
      cardBody = (
        <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
          {tiles.map((tile) => (
            <button
              key={tile.label}
              type="button"
              onClick={() => setActiveSection('france')}
              className={`flex flex-col items-center justify-center rounded-2xl border bg-gradient-to-b ${tile.bg} px-2.5 py-3 text-center shadow-sm transition-transform hover:-translate-y-0.5`}>
              {tile.icon}
              <span className={`mt-1 text-xs font-bold ${tile.txt}`}>{tile.label}</span>
              <span className="mt-0.5 font-mono text-xs font-extrabold text-slate-900 tabular-nums">
                {tile.value}
              </span>
            </button>
          ))}
        </div>
      );
    } else if (cardId === 'fr_ref_goal') {
      defaultTitle = 'My Goal Progress';
      const topFrGoal = frGoals[0];
      const pct =
        topFrGoal && topFrGoal.targetAmount > 0
          ? Math.min(100, Math.round((topFrGoal.currentAmount / topFrGoal.targetAmount) * 100))
          : 0;
      dataProps = {
        rows: frGoals,
        columns: goalColumns,
        onUpdateCell: async (id, key, val) => {
          await upsertRecord('goals', {[key]: val}, id);
        },
        onAddNew: () => onOpenRecordModal('goals', 'FR'),
      };
      onEditAction = () => onOpenRecordModal('goals', 'FR');
      cardBody = (
        <div className="flex h-full flex-col justify-between rounded-2xl border border-blue-100 bg-white/95 p-3.5 shadow-sm backdrop-blur-md">
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0">
              <div className="flex items-center gap-1.5">
                <span className="flex h-6 w-6 items-center justify-center rounded-full bg-rose-100 text-rose-600">
                  <Target className="h-3.5 w-3.5" />
                </span>
                <h4 className="truncate font-display text-sm font-bold text-slate-900">
                  {titleOverride || 'My Goal Progress'}
                </h4>
              </div>
              <div className="mt-1.5 text-xs font-bold text-slate-900">
                {topFrGoal ? topFrGoal.title : 'Set France Savings Goal'}
              </div>
              <div className="text-xs font-semibold text-blue-700 tabular-nums">
                {topFrGoal ? formatEur(topFrGoal.targetAmount, privacy) : '€0.00'}
              </div>
            </div>
            <Airplane3D className="h-14 w-20 shrink-0" />
          </div>
          <div className="mt-2.5 flex items-center gap-2.5">
            <div className="h-3.5 flex-1 overflow-hidden rounded-full bg-blue-100 p-0.5">
              <div
                style={{
                  width: `${pct}%`,
                  backgroundColor: custom?.color || undefined,
                }}
                className="h-full rounded-full bg-gradient-to-r from-blue-500 to-indigo-600 transition-all"
              />
            </div>
            <span className="font-mono text-sm font-extrabold text-slate-900 tabular-nums">
              {pct}%
            </span>
          </div>
        </div>
      );
    } else if (cardId === 'fr_ref_events') {
      defaultTitle = 'Upcoming Events';
      dataProps = {
        rows: frExpenses,
        columns: frLedgerColumns,
        onAddNew: () => onOpenRecordModal('expenses', 'FR'),
      };
      onEditAction = () => onOpenRecordModal('expenses', 'FR');
      cardBody = (
        <div className="flex h-full flex-col justify-between rounded-2xl border border-blue-100 bg-white/95 p-3.5 shadow-sm backdrop-blur-md">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-1.5">
              <span className="flex h-6 w-6 items-center justify-center rounded-full bg-rose-100 text-rose-600">
                <CalendarClock className="h-3.5 w-3.5" />
              </span>
              <h4 className="truncate font-display text-sm font-bold text-slate-900">
                {titleOverride || 'Upcoming Events'}
              </h4>
            </div>
            <button
              type="button"
              onClick={() => setActiveSection('calendar')}
              className="text-[11px] font-semibold text-blue-600 hover:underline whitespace-nowrap">
              View All &gt;
            </button>
          </div>
          <div className="mt-2.5 space-y-2 text-xs">
            {frUpcomingEvents.length === 0 ? (
              <div className="rounded-xl bg-blue-50/70 px-3 py-2 text-[11px] text-blue-900">
                No unpaid splits, recurring bills, or EMIs due in France.
              </div>
            ) : (
              frUpcomingEvents.slice(0, 3).map((ev) => (
                <div key={ev.id} className="flex items-center justify-between gap-2">
                  <div className="flex min-w-0 items-center gap-1.5">
                    <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-blue-600" />
                    <span className="truncate font-medium text-slate-800">{ev.title}</span>
                  </div>
                  <span className="shrink-0 font-mono text-[11px] text-slate-500">
                    {ev.sub}
                  </span>
                </div>
              ))
            )}
          </div>
        </div>
      );
    } else if (cardId === 'fr_ref_transactions') {
      defaultTitle = 'Recent Transactions';
      dataProps = {
        rows: frRecentTransactions,
        columns: frLedgerColumns,
        onUpdateCell: async (id, key, val) => {
          const item = frRecentTransactions.find((r) => r.id === id);
          if (!item) return;
          await upsertRecord(item.sourceCol, {[key]: val}, id);
        },
        onAddNew: () => onOpenRecordModal('expenses', 'FR'),
      };
      onEditAction = () => onOpenRecordModal('expenses', 'FR');
      cardBody = (
        <div className="flex h-full flex-col justify-between rounded-2xl border border-blue-100 bg-white/95 p-3.5 shadow-sm backdrop-blur-md">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-1.5">
              <span className="flex h-6 w-6 items-center justify-center rounded-full bg-blue-100 text-blue-600">
                <TrendingUp className="h-3.5 w-3.5" />
              </span>
              <h4 className="truncate font-display text-sm font-bold text-slate-900">
                {titleOverride || 'Recent Transactions'}
              </h4>
            </div>
            <button
              type="button"
              onClick={() => setActiveSection('excel')}
              className="text-[11px] font-semibold text-blue-600 hover:underline whitespace-nowrap">
              View All &gt;
            </button>
          </div>
          <div className="mt-2.5 space-y-2 text-xs">
            {frRecentTransactions.length === 0 ? (
              <div className="rounded-xl bg-slate-50 px-3 py-2 text-[11px] text-slate-600">
                No EUR transactions synced yet. Use Add Income or Add Expense below.
              </div>
            ) : (
              frRecentTransactions.slice(0, 3).map((tx) => (
                <div key={tx.id} className="flex items-center justify-between gap-2">
                  <div className="flex min-w-0 items-center gap-1.5">
                    <span
                      className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-[10px] font-bold text-white ${
                        tx.isPositive ? 'bg-emerald-500' : 'bg-rose-500'
                      }`}>
                      {tx.isPositive ? '+' : '-'}
                    </span>
                    <span className="truncate font-medium text-slate-800">{tx.title}</span>
                  </div>
                  <div className="flex shrink-0 items-center gap-2 font-mono text-[11px]">
                    <span
                      className={`font-bold tabular-nums ${
                        tx.isPositive ? 'text-emerald-600' : 'text-rose-600'
                      }`}>
                      {tx.isPositive ? '+' : '-'} {formatEur(tx.amount, privacy)}
                    </span>
                    <span className="text-[10px] text-slate-400">{tx.date.slice(5)}</span>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      );
    } else if (cardId === 'fr_ref_robot_ai') {
      defaultTitle = 'AI Assistant';
      dataProps = {rows: frRecentTransactions, columns: frLedgerColumns};
      onEditAction = onOpenAI;
      cardBody = (
        <div className="flex h-full items-center justify-between gap-2 rounded-2xl border border-blue-200/80 bg-gradient-to-br from-sky-50 via-white to-blue-50 p-3 shadow-sm">
          <Robot3D className="h-20 w-20 shrink-0 drop-shadow-sm" />
          <div className="flex min-w-0 flex-1 flex-col items-end text-right">
            <span className="rounded-xl bg-white px-2.5 py-1.5 text-[11px] font-semibold text-slate-800 shadow-xs ring-1 ring-slate-200/80">
              {titleOverride || 'What would you like to do?'}
            </span>
            <button
              type="button"
              onClick={onOpenAI}
              className="mt-2.5 inline-flex items-center gap-1 rounded-full bg-gradient-to-r from-blue-600 to-indigo-600 px-3.5 py-1.5 text-xs font-bold text-white shadow-sm hover:from-blue-700 hover:to-indigo-700">
              <span>Ask Me Anything</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      );
    } else if (cardId === 'fr_ref_actions') {
      defaultTitle = 'France Quick Actions';
      dataProps = {
        rows: frRecentTransactions,
        columns: frLedgerColumns,
        onAddNew: () => onOpenRecordModal('incomes', 'FR'),
      };
      cardBody = (
        <div className="space-y-2.5">
          <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
            <button
              type="button"
              onClick={() => onOpenRecordModal('incomes', 'FR')}
              className="flex flex-col items-center justify-center rounded-2xl border border-emerald-200 bg-gradient-to-b from-emerald-100/90 to-green-50 p-2.5 text-center shadow-xs transition-transform hover:-translate-y-0.5">
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-500 text-white shadow-xs">
                <Plus className="h-5 w-5" />
              </span>
              <span className="mt-1.5 text-xs font-bold text-emerald-950">Add Income</span>
            </button>
            <button
              type="button"
              onClick={() => onOpenRecordModal('expenses', 'FR')}
              className="flex flex-col items-center justify-center rounded-2xl border border-rose-200 bg-gradient-to-b from-rose-100/90 to-pink-50 p-2.5 text-center shadow-xs transition-transform hover:-translate-y-0.5">
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-rose-500 text-white shadow-xs">
                <Minus className="h-5 w-5" />
              </span>
              <span className="mt-1.5 text-xs font-bold text-rose-950">Add Expense</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveSection('reports')}
              className="flex flex-col items-center justify-center rounded-2xl border border-sky-200 bg-gradient-to-b from-sky-100/90 to-blue-50 p-2.5 text-center shadow-xs transition-transform hover:-translate-y-0.5">
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-blue-600 text-white shadow-xs">
                <PieChart className="h-5 w-5" />
              </span>
              <span className="mt-1.5 text-xs font-bold text-sky-950">Reports</span>
            </button>
            <button
              type="button"
              onClick={() =>
                exportRowsToXlsx(
                  `France-Ledger-${new Date().toISOString().slice(0, 10)}.xlsx`,
                  'France EUR',
                  frRecentTransactions,
                )
              }
              className="flex flex-col items-center justify-center rounded-2xl border border-teal-200 bg-gradient-to-b from-emerald-100/80 to-teal-50 p-2.5 text-center shadow-xs transition-transform hover:-translate-y-0.5">
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-700 text-white shadow-xs">
                <FileSpreadsheet className="h-5 w-5" />
              </span>
              <span className="mt-1.5 text-xs font-bold text-teal-950">Excel Export</span>
            </button>
          </div>
          <button
            type="button"
            onClick={() => setActiveSection('goals')}
            className="flex w-full items-center justify-between rounded-full border border-blue-200 bg-white/95 px-4 py-1.5 text-xs font-bold text-slate-900 shadow-xs hover:bg-blue-50">
            <span>Dream Big... Plan Smart... Grow Wealth</span>
            <div className="flex items-center gap-1.5">
              <Airplane3D className="h-7 w-11" />
              <ArrowRight className="h-4 w-4 text-blue-600" />
            </div>
          </button>
        </div>
      );
    } else if (customWidget) {
      defaultTitle = customWidget.title;
      const isBdt = customWidget.currency === 'BDT';
      dataProps = {
        rows: isBdt ? bdInvestments : frRecentTransactions,
        columns: isBdt ? bdInvColumns : frLedgerColumns,
        onImportRows: async (parsed) => {
          await bulkUpsertRecords(isBdt ? 'investments' : 'expenses', parsed);
        },
      };
      const valDisplay = isBdt
        ? formatBdt(bdTotalWealth, privacy)
        : formatEur(frNetCashflow, privacy);
      cardBody = (
        <div
          style={
            custom?.color
              ? {borderColor: custom.color, backgroundColor: `${custom.color}12`}
              : undefined
          }
          className="rounded-2xl border border-slate-200 bg-white/95 p-4 shadow-sm backdrop-blur-md">
          <div className="flex items-center justify-between text-xs text-slate-500">
            <span className="flex items-center gap-1.5 font-semibold">
              <CardCustomIcon iconKey={custom?.iconKey || 'sparkles'} className="h-4 w-4 text-blue-600" />
              <span>{customWidget.currency} Custom Card</span>
            </span>
            <span className="font-mono text-[10px] uppercase text-slate-400">
              {customWidget.kind}
            </span>
          </div>
          <h4 className="mt-1 font-display text-sm font-bold text-slate-900">
            {titleOverride || customWidget.title}
          </h4>
          <div className="mt-2 font-mono text-2xl font-extrabold text-slate-900 tabular-nums">
            {valDisplay}
          </div>
          <div className="mt-1 text-[11px] text-slate-500">
            Live Metric · {customWidget.metricFormula}
          </div>
        </div>
      );
    } else {
      return null;
    }

    const spanClass =
      custom?.size === 'wide' || (!custom?.size && FULL_WIDTH_CARD_IDS.has(cardId))
        ? 'col-span-1 md:col-span-2'
        : 'col-span-1';

    return (
      <div key={cardId} className={spanClass}>
        <EditableDashboardCard
          cardId={cardId}
          regionPanel={panel}
          defaultTitle={defaultTitle}
          customization={custom}
          excelConfig={excelCfg}
          privacyBlur={privacy}
          dataProps={dataProps}
          canMoveUp={idx > 0}
          canMoveDown={idx < listLen - 1}
          isCustomOrDuplicate={Boolean(customWidget)}
          onDragStartCard={(id, from) => setDragInfo({cardId: id, fromPanel: from})}
          onDropOnCard={handleDropOnCard}
          onMoveDirection={(id, dir) => handleMoveDirection(id, panel, dir)}
          onSwapPanel={(id) => handleSwapPanel(id, panel)}
          onUpdateCustomization={(patch) => updateCardCustomization(cardId, patch)}
          onUpdateExcelConfig={(patch) => updateCardConfig(cardId, patch)}
          onDuplicate={() => handleDuplicateCard(cardId, defaultTitle, panel)}
          onHide={() => handleHideCard(cardId)}
          onDelete={() => handleDeleteCard(cardId, Boolean(customWidget))}
          onRestoreDefault={async () => {
            await updateCardCustomization(cardId, null);
            await updateCardConfig(cardId, {viewMode: 'card'});
          }}
          onEditAction={onEditAction}>
          {cardBody}
        </EditableDashboardCard>
      </div>
    );
  };

  const visibleBdCards = bdOrder.filter((id) => !hiddenSet.has(id));
  const visibleFrCards = frOrder.filter((id) => !hiddenSet.has(id));

  const handleLanguageChange = (lang: AppLanguage) => {
    updateSettings({language: lang});
    setBdLangMenuOpen(false);
    setFrLangMenuOpen(false);
  };

  const avatarSrc = user?.photoURL || '/assets/couple-avatar.jpg';

  return (
    <div className="space-y-4">
      {/* Compact Workspace Customization & Layout Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-slate-200/80 bg-white/85 px-3.5 py-2.5 shadow-xs backdrop-blur-md dark:border-slate-800 dark:bg-slate-900/80">
        <div className="flex flex-wrap items-center gap-2">
          {/* View Mode Switch: Dual / Bangladesh / France */}
          <div className="flex items-center rounded-xl border border-slate-200 bg-slate-100/80 p-0.5 text-xs dark:border-slate-700 dark:bg-slate-800">
            <button
              type="button"
              onClick={() => updateSettings({dashboardViewMode: 'dual'})}
              className={`rounded-lg px-2.5 py-1 font-semibold transition-colors ${
                viewMode === 'dual'
                  ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-900 dark:text-white'
                  : 'text-slate-600 dark:text-slate-300'
              }`}>
              Dual View
            </button>
            <button
              type="button"
              onClick={() => updateSettings({dashboardViewMode: 'bangladesh'})}
              className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1 font-semibold transition-colors ${
                viewMode === 'bangladesh'
                  ? 'bg-emerald-600 text-white shadow-xs'
                  : 'text-slate-600 dark:text-slate-300'
              }`}>
              <FlagBD className="h-3 w-4" />
              <span>BD</span>
            </button>
            <button
              type="button"
              onClick={() => updateSettings({dashboardViewMode: 'france'})}
              className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1 font-semibold transition-colors ${
                viewMode === 'france'
                  ? 'bg-blue-600 text-white shadow-xs'
                  : 'text-slate-600 dark:text-slate-300'
              }`}>
              <FlagFR className="h-3 w-4" />
              <span>FR</span>
            </button>
          </div>

          {/* Saved Layout Presets */}
          <div className="flex items-center gap-1.5">
            <LayoutTemplate className="h-3.5 w-3.5 text-slate-400" />
            <select
              value={settings.activeLayoutId || 'default_reference'}
              onChange={(e) => loadNamedLayout(e.target.value)}
              aria-label="Dashboard layout preset"
              className="h-8 rounded-lg border border-slate-200 bg-white px-2 text-xs font-medium text-slate-700 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200">
              <option value="default_reference">Default Reference Layout</option>
              {(settings.savedLayouts ?? []).map((l) => (
                <option key={l.id} value={l.id}>
                  {l.name}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-1.5 text-xs">
          <button
            type="button"
            onClick={() => setShowCreateCard((v) => !v)}
            className="inline-flex h-8 items-center gap-1 rounded-lg border border-emerald-200 bg-emerald-50 px-2.5 font-semibold text-emerald-800 hover:bg-emerald-100 dark:border-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-200">
            <FolderKanban className="h-3.5 w-3.5" />
            <span>+ New Section</span>
          </button>

          <button
            type="button"
            onClick={() => setShowSaveLayout((v) => !v)}
            className="inline-flex h-8 items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200">
            <Save className="h-3.5 w-3.5" />
            <span>Save Layout</span>
          </button>

          {hiddenSet.size > 0 && (
            <button
              type="button"
              onClick={() => setShowHiddenDrawer((v) => !v)}
              className="inline-flex h-8 items-center gap-1 rounded-lg border border-amber-200 bg-amber-50 px-2.5 font-medium text-amber-800">
              <Eye className="h-3.5 w-3.5" />
              <span>Hidden ({hiddenSet.size})</span>
            </button>
          )}

          <button
            type="button"
            onClick={restoreDefaultLayout}
            className="inline-flex h-8 items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 font-medium text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300">
            <RotateCcw className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Restore Default</span>
          </button>
        </div>
      </div>

      {/* Save Layout Inline Form */}
      {showSaveLayout && (
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            if (!newLayoutName.trim()) return;
            await saveNamedLayout(newLayoutName);
            setNewLayoutName('');
            setShowSaveLayout(false);
          }}
          className="flex flex-wrap items-center gap-2 rounded-2xl border border-blue-200 bg-blue-50/80 px-4 py-2.5 text-xs dark:border-blue-800 dark:bg-blue-950/60">
          <span className="font-semibold text-blue-900 dark:text-blue-200">
            Save Current Arrangement to Cloud:
          </span>
          <input
            type="text"
            value={newLayoutName}
            onChange={(e) => setNewLayoutName(e.target.value)}
            placeholder="e.g., MacBook Dual Focus or Monthly Excel"
            className="h-8 flex-1 min-w-[180px] rounded-lg border border-blue-200 bg-white px-2.5 text-xs text-slate-900"
          />
          <button
            type="submit"
            className="h-8 rounded-lg bg-blue-600 px-3 font-semibold text-white hover:bg-blue-700">
            Save &amp; Sync
          </button>
        </form>
      )}

      {/* Create New Card / Section Form */}
      {showCreateCard && (
        <form
          onSubmit={handleCreateCustomSection}
          className="grid grid-cols-1 gap-2 rounded-2xl border border-emerald-200 bg-emerald-50/80 p-3.5 text-xs sm:grid-cols-5 dark:border-emerald-800 dark:bg-emerald-950/50">
          <input
            type="text"
            required
            value={newCardTitle}
            onChange={(e) => setNewCardTitle(e.target.value)}
            placeholder="New section/card title..."
            className="h-8 rounded-lg border border-emerald-200 bg-white px-2.5 sm:col-span-2 text-slate-900"
          />
          <select
            value={newCardRegion}
            onChange={(e) => setNewCardRegion(e.target.value as 'bangladesh' | 'france')}
            className="h-8 rounded-lg border border-emerald-200 bg-white px-2 text-slate-900">
            <option value="bangladesh">Bangladesh Panel (৳)</option>
            <option value="france">France Panel (€)</option>
          </select>
          <select
            value={newCardKind}
            onChange={(e) => setNewCardKind(e.target.value as 'kpi' | 'excel' | 'chart')}
            className="h-8 rounded-lg border border-emerald-200 bg-white px-2 text-slate-900">
            <option value="kpi">KPI Summary Card</option>
            <option value="excel">Excel Grid Card</option>
            <option value="chart">Metric Tracker</option>
          </select>
          <button
            type="submit"
            onClick={() => setNewCardFormula('LIVE_PORTFOLIO')}
            className="h-8 rounded-lg bg-emerald-600 px-3 font-semibold text-white hover:bg-emerald-700">
            Create Card
          </button>
        </form>
      )}

      {/* Hidden Cards Restoration Bar */}
      {showHiddenDrawer && hiddenSet.size > 0 && (
        <div className="flex flex-wrap items-center gap-2 rounded-2xl border border-amber-200 bg-amber-50/85 px-4 py-2.5 text-xs">
          <span className="font-semibold text-amber-900">Hidden Cards:</span>
          {Array.from(hiddenSet).map((id) => (
            <button
              key={id}
              type="button"
              onClick={() =>
                updateSettings({
                  hiddenDashboardCardIds: (settings.hiddenDashboardCardIds ?? []).filter(
                    (x) => x !== id,
                  ),
                })
              }
              className="inline-flex items-center gap-1 rounded-full bg-white px-2.5 py-1 font-medium text-amber-900 shadow-xs hover:bg-amber-100">
              <Sparkles className="h-3 w-3 text-emerald-600" />
              <span>Restore {id}</span>
            </button>
          ))}
        </div>
      )}

      {/* DUAL DASHBOARD SPLIT CONTAINER (Exact Reference Design) */}
      <div
        className={`grid gap-5 ${
          viewMode === 'dual' ? 'grid-cols-1 xl:grid-cols-2' : 'grid-cols-1'
        }`}>
        {/* ================= LEFT PANEL: BANGLADESH DASHBOARD (EMERALD GREEN) ================= */}
        {(viewMode === 'dual' || viewMode === 'bangladesh') && (
          <section
            onDragOver={(e) => e.preventDefault()}
            onDrop={(e) => {
              e.preventDefault();
              if (dragInfo && dragInfo.fromPanel === 'FR') {
                handleSwapPanel(dragInfo.cardId, 'FR');
                setDragInfo(null);
              }
            }}
            className="relative overflow-hidden rounded-[28px] border border-emerald-200/90 bg-gradient-to-b from-sky-100 via-emerald-50/90 to-emerald-200/80 shadow-xl">
            {/* Hero Illustration Header: Couple + Jatiya Smriti Soudho + BD Flag */}
            <div className="relative h-52 sm:h-60 w-full overflow-hidden">
              <img
                src="/assets/hero-bd.jpg"
                alt="Bangladesh Family Wealth"
                className="h-full w-full object-cover object-top"
              />
              <div className="pointer-events-none absolute inset-x-0 bottom-0 h-20 bg-gradient-to-t from-emerald-500/85 via-emerald-500/20 to-transparent" />

              {/* Top-Right Interactive Pill Bar */}
              <div className="absolute top-3 right-3 left-3 flex items-center justify-between">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-900/55 px-3 py-1 text-[11px] font-bold text-white backdrop-blur-md">
                  <FlagBD className="h-3 w-4" />
                  <span>বাংলাদেশ পোর্টফোলিও</span>
                </span>

                <div className="flex items-center gap-2">
                  {/* Country / Language Selector */}
                  <div className="relative">
                    <button
                      type="button"
                      onClick={() => setBdLangMenuOpen((v) => !v)}
                      className="inline-flex h-9 items-center gap-1.5 rounded-full bg-white/90 px-3 text-xs font-bold text-slate-900 shadow-md backdrop-blur-md hover:bg-white">
                      <FlagBD className="h-3.5 w-5" />
                      <span>বাংলাদেশ</span>
                      <ChevronDown className="h-3.5 w-3.5 text-slate-500" />
                    </button>
                    {bdLangMenuOpen && (
                      <div className="absolute right-0 top-10 z-30 w-40 rounded-xl border border-slate-200 bg-white p-1.5 text-xs shadow-xl">
                        <button
                          type="button"
                          onClick={() => handleLanguageChange('bn')}
                          className="flex w-full items-center gap-2 rounded-lg px-2.5 py-1.5 text-left font-medium hover:bg-emerald-50">
                          <FlagBD className="h-3 w-4" />
                          <span>বাংলা (BD)</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => handleLanguageChange('en')}
                          className="flex w-full items-center gap-2 rounded-lg px-2.5 py-1.5 text-left font-medium hover:bg-emerald-50">
                          <span>English</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            updateSettings({dashboardViewMode: 'bangladesh'});
                            setBdLangMenuOpen(false);
                          }}
                          className="flex w-full items-center gap-2 rounded-lg px-2.5 py-1.5 text-left font-semibold text-emerald-700 hover:bg-emerald-50">
                          <span>Focus BD Only</span>
                        </button>
                      </div>
                    )}
                  </div>

                  {/* Notification Bell */}
                  <button
                    type="button"
                    onClick={() => setActiveSection('notifications')}
                    aria-label="Bangladesh alerts"
                    className="relative flex h-9 w-9 items-center justify-center rounded-full bg-slate-900/65 text-white shadow-md backdrop-blur-md hover:bg-slate-900">
                    <Bell className="h-4 w-4" />
                    {bdAlertCount > 0 && (
                      <span className="absolute -top-1 -right-1 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-rose-500 px-1 text-[10px] font-bold text-white">
                        {bdAlertCount}
                      </span>
                    )}
                  </button>

                  {/* Profile Avatar */}
                  <button
                    type="button"
                    onClick={() => setActiveSection('settings')}
                    title={user?.email || 'Account Settings'}
                    className="h-9 w-9 overflow-hidden rounded-full border-2 border-white shadow-md">
                    <img
                      src={avatarSrc}
                      alt="Profile"
                      className="h-full w-full object-cover"
                    />
                  </button>
                </div>
              </div>
            </div>

            {/* Draggable Cards Stack */}
            <div className="-mt-7 relative z-10 grid grid-cols-1 gap-3 px-3.5 pb-4 md:grid-cols-2">
              {visibleBdCards.map((id, i) =>
                renderCardById(id, 'BD', i, visibleBdCards.length),
              )}
            </div>
          </section>
        )}

        {/* ================= RIGHT PANEL: FRANCE DASHBOARD (ROYAL BLUE) ================= */}
        {(viewMode === 'dual' || viewMode === 'france') && (
          <section
            onDragOver={(e) => e.preventDefault()}
            onDrop={(e) => {
              e.preventDefault();
              if (dragInfo && dragInfo.fromPanel === 'BD') {
                handleSwapPanel(dragInfo.cardId, 'BD');
                setDragInfo(null);
              }
            }}
            className="relative overflow-hidden rounded-[28px] border border-blue-200/90 bg-gradient-to-b from-sky-100 via-blue-50/90 to-blue-200/80 shadow-xl">
            {/* Hero Illustration Header: Couple + Eiffel Tower + Cherry Blossoms */}
            <div className="relative h-52 sm:h-60 w-full overflow-hidden">
              <img
                src="/assets/hero-fr.jpg"
                alt="France Family Portfolio"
                className="h-full w-full object-cover object-top"
              />
              <div className="pointer-events-none absolute inset-x-0 bottom-0 h-20 bg-gradient-to-t from-blue-600/85 via-blue-500/20 to-transparent" />

              {/* Top-Right Interactive Pill Bar */}
              <div className="absolute top-3 right-3 left-3 flex items-center justify-between">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-blue-900/55 px-3 py-1 text-[11px] font-bold text-white backdrop-blur-md">
                  <FlagFR className="h-3 w-4" />
                  <span>France Finance</span>
                </span>

                <div className="flex items-center gap-2">
                  {/* Language Selector */}
                  <div className="relative">
                    <button
                      type="button"
                      onClick={() => setFrLangMenuOpen((v) => !v)}
                      className="inline-flex h-9 items-center gap-1.5 rounded-full bg-white/90 px-3 text-xs font-bold text-slate-900 shadow-md backdrop-blur-md hover:bg-white">
                      <FlagFR className="h-3.5 w-5" />
                      <span>Français</span>
                      <ChevronDown className="h-3.5 w-3.5 text-slate-500" />
                    </button>
                    {frLangMenuOpen && (
                      <div className="absolute right-0 top-10 z-30 w-40 rounded-xl border border-slate-200 bg-white p-1.5 text-xs shadow-xl">
                        <button
                          type="button"
                          onClick={() => handleLanguageChange('fr')}
                          className="flex w-full items-center gap-2 rounded-lg px-2.5 py-1.5 text-left font-medium hover:bg-blue-50">
                          <FlagFR className="h-3 w-4" />
                          <span>Français (FR)</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => handleLanguageChange('en')}
                          className="flex w-full items-center gap-2 rounded-lg px-2.5 py-1.5 text-left font-medium hover:bg-blue-50">
                          <span>English</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            updateSettings({dashboardViewMode: 'france'});
                            setFrLangMenuOpen(false);
                          }}
                          className="flex w-full items-center gap-2 rounded-lg px-2.5 py-1.5 text-left font-semibold text-blue-700 hover:bg-blue-50">
                          <span>Focus FR Only</span>
                        </button>
                      </div>
                    )}
                  </div>

                  {/* Notification Bell */}
                  <button
                    type="button"
                    onClick={() => setActiveSection('notifications')}
                    aria-label="France alerts"
                    className="relative flex h-9 w-9 items-center justify-center rounded-full bg-slate-900/65 text-white shadow-md backdrop-blur-md hover:bg-slate-900">
                    <Bell className="h-4 w-4" />
                    {frAlertCount > 0 && (
                      <span className="absolute -top-1 -right-1 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-rose-500 px-1 text-[10px] font-bold text-white">
                        {frAlertCount}
                      </span>
                    )}
                  </button>

                  {/* Profile Avatar */}
                  <button
                    type="button"
                    onClick={() => setActiveSection('settings')}
                    title={user?.email || 'Account Settings'}
                    className="h-9 w-9 overflow-hidden rounded-full border-2 border-white shadow-md">
                    <img
                      src={avatarSrc}
                      alt="Profile"
                      className="h-full w-full object-cover"
                    />
                  </button>
                </div>
              </div>
            </div>

            {/* Draggable Cards Stack */}
            <div className="-mt-7 relative z-10 grid grid-cols-1 gap-3 px-3.5 pb-4 md:grid-cols-2">
              {visibleFrCards.map((id, i) =>
                renderCardById(id, 'FR', i, visibleFrCards.length),
              )}
            </div>
          </section>
        )}
      </div>
    </div>
  );
};
