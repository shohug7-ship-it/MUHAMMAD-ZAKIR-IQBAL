import React, {useState} from 'react';
import {
  AlertTriangle,
  Check,
  Mic,
  MicOff,
  Redo2,
  Send,
  Sparkles,
  Undo2,
  X,
} from 'lucide-react';
import {
  DEFAULT_BD_REF_ORDER,
  DEFAULT_FR_REF_ORDER,
  DEFAULT_STUDIO_THEME,
  useWallet,
} from '../context/WalletContext';
import {
  AIActionItem,
  AICommandHistoryEntry,
  AppSettingsRecord,
  CardCustomSettings,
  CardDesignStyle,
  CardSizeOption,
  CardViewMode,
  CustomWidgetDef,
  NavSection,
} from '../types/wallet';

interface AIStudioCopilotProps {
  embedded?: boolean;
  open?: boolean;
  onClose?: () => void;
}

const EXAMPLE_PROMPTS = [
  'Change my dashboard to MacBook dark glass with 3 columns',
  'Make the investment section look like Excel',
  'Move monthly income above expenses on France dashboard',
  'Add a new savings goal card widget in EUR',
  'আমার গত ৬ মাসের খরচ বিশ্লেষণ করো',
  'Passe les dépenses France en vue Excel avec tri par montant',
];

export const AIStudioCopilot: React.FC<AIStudioCopilotProps> = ({
  embedded = false,
  open = true,
  onClose,
}) => {
  const {
    incomes,
    expenses,
    investments,
    goals,
    bankAccounts,
    settings,
    activeSection,
    setActiveSection,
    updateSettings,
    updateCardConfig,
    updateCardCustomization,
    restoreDefaultLayout,
    upsertRecord,
    deleteRecord,
  } = useWallet();

  const [prompt, setPrompt] = useState('');
  const [loading, setLoading] = useState(false);
  const [listening, setListening] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pendingPlan, setPendingPlan] = useState<{
    prompt: string;
    reply: string;
    actions: AIActionItem[];
  } | null>(null);
  const [history, setHistory] = useState<AICommandHistoryEntry[]>([]);
  const [redoStack, setRedoStack] = useState<AICommandHistoryEntry[]>([]);

  if (!embedded && !open) return null;

  const executeActions = async (actions: AIActionItem[], skipMutations = false) => {
    for (const act of actions) {
      let payload: Record<string, unknown> = {};
      try {
        payload = JSON.parse(act.payloadJson || '{}');
      } catch {
        payload = {};
      }

      if (act.type === 'SET_THEME') {
        await updateSettings(
          {
            studioTheme: {
              ...(settings.studioTheme ?? DEFAULT_STUDIO_THEME),
              ...(payload as Partial<AppSettingsRecord['studioTheme']>),
            },
          },
          `AI Theme: ${act.description}`,
        );
      } else if (act.type === 'SET_CARD_VIEW') {
        const cardId = String(payload.cardId || '');
        const viewMode = String(payload.viewMode || 'excel') as CardViewMode;
        if (cardId) {
          await updateCardConfig(cardId, {viewMode});
        }
      } else if (act.type === 'UPDATE_EXCEL_COLUMNS') {
        const cardId = String(payload.cardId || 'excel_master');
        const existing = settings.cardConfigs?.[cardId] ?? {viewMode: 'excel'};
        const nextCols = [...(existing.customColumns ?? [])];
        if (payload.addColumn && typeof payload.addColumn === 'object') {
          const addCol = payload.addColumn as {
            key: string;
            label: string;
            format: 'text' | 'currency' | 'date' | 'percent' | 'number';
          };
          if (addCol.key && !nextCols.some((c) => c.key === addCol.key)) {
            nextCols.push(addCol);
          }
        }
        await updateCardConfig(cardId, {
          viewMode: 'excel',
          customColumns: nextCols,
          hiddenColumnKeys: Array.isArray(payload.hideColumnKeys)
            ? (payload.hideColumnKeys as string[])
            : existing.hiddenColumnKeys,
          sortBy: typeof payload.sortBy === 'string' ? payload.sortBy : existing.sortBy,
          sortDir: payload.sortDir === 'desc' ? 'desc' : existing.sortDir ?? 'asc',
          currencyFormat:
            payload.currencyFormat === 'iso' ? 'iso' : existing.currencyFormat,
          dateFormat:
            payload.dateFormat === 'DD/MM/YYYY' ? 'DD/MM/YYYY' : existing.dateFormat,
          highlightThreshold:
            typeof payload.highlightThreshold === 'number'
              ? payload.highlightThreshold
              : existing.highlightThreshold,
        });
      } else if (act.type === 'TOGGLE_CARD_VISIBILITY') {
        const cardId = String(payload.cardId || '');
        const visible = payload.visible !== false;
        const curr = new Set(settings.hiddenDashboardCardIds ?? []);
        if (visible) curr.delete(cardId);
        else if (cardId) curr.add(cardId);
        await updateSettings(
          {hiddenDashboardCardIds: Array.from(curr)},
          `AI Visibility: ${cardId}`,
        );
      } else if (act.type === 'REORDER_CARDS') {
        const region = String(payload.region || 'home');
        const cardIds = Array.isArray(payload.cardIds) ? (payload.cardIds as string[]) : [];
        if (cardIds.length > 0) {
          if (region === 'france') {
            await updateSettings({franceCardOrder: cardIds}, 'AI Reordered France cards');
          } else if (region === 'bangladesh') {
            await updateSettings({bangladeshCardOrder: cardIds}, 'AI Reordered BD cards');
          } else {
            await updateSettings({homeCardOrder: cardIds}, 'AI Reordered Home cards');
          }
        }
      } else if (act.type === 'CREATE_CUSTOM_WIDGET') {
        const widget: CustomWidgetDef = {
          id: String(payload.id || `widget_${Date.now()}`),
          title: String(payload.title || 'Custom Metric'),
          region:
            payload.region === 'france' || payload.region === 'bangladesh'
              ? payload.region
              : 'home',
          kind:
            payload.kind === 'chart' ||
            payload.kind === 'excel' ||
            payload.kind === 'calculator'
              ? payload.kind
              : 'kpi',
          metricFormula: String(payload.metricFormula || 'NET_SAVINGS'),
          currency: payload.currency === 'BDT' ? 'BDT' : 'EUR',
          accent: typeof payload.accent === 'string' ? payload.accent : '#2563eb',
        };
        await updateSettings(
          {customWidgets: [...(settings.customWidgets ?? []), widget]},
          `AI Added widget: ${widget.title}`,
        );
      } else if (act.type === 'CUSTOMIZE_CARD') {
        const cardId = String(payload.cardId || '');
        if (cardId) {
          const patch: Partial<CardCustomSettings> = {};
          if (typeof payload.title === 'string') patch.title = payload.title;
          if (typeof payload.color === 'string') patch.color = payload.color;
          if (typeof payload.iconKey === 'string') patch.iconKey = payload.iconKey;
          if (
            payload.design === 'reference' ||
            payload.design === 'glass' ||
            payload.design === 'gradient' ||
            payload.design === 'flat'
          ) {
            patch.design = payload.design as CardDesignStyle;
          }
          if (payload.size === 'sm' || payload.size === 'md' || payload.size === 'wide') {
            patch.size = payload.size as CardSizeOption;
          }
          await updateCardCustomization(cardId, patch);
        }
      } else if (act.type === 'MAKE_ALL_CARDS_EXCEL') {
        const targetMode = (
          payload.viewMode === 'card' || payload.viewMode === 'table'
            ? payload.viewMode
            : 'excel'
        ) as CardViewMode;
        const nextConfigs = {...(settings.cardConfigs ?? {})};
        for (const id of [...DEFAULT_BD_REF_ORDER, ...DEFAULT_FR_REF_ORDER]) {
          nextConfigs[id] = {...(nextConfigs[id] ?? {viewMode: targetMode}), viewMode: targetMode};
        }
        await updateSettings(
          {cardConfigs: nextConfigs},
          `AI switched all cards to ${targetMode}`,
        );
      } else if (act.type === 'SET_DASHBOARD_MODE') {
        const mode =
          payload.mode === 'bangladesh' || payload.mode === 'france'
            ? payload.mode
            : 'dual';
        await updateSettings({dashboardViewMode: mode}, `AI dashboard mode: ${mode}`);
        setActiveSection('dashboard');
      } else if (act.type === 'RESTORE_REFERENCE_DESIGN') {
        await restoreDefaultLayout();
        setActiveSection('dashboard');
      } else if (act.type === 'NAVIGATE_SECTION') {
        if (typeof payload.section === 'string') {
          setActiveSection(payload.section as NavSection);
        }
      } else if (!skipMutations && act.type === 'ADD_RECORD') {
        const col = String(payload.collection || 'expenses') as
          | 'incomes'
          | 'expenses'
          | 'investments'
          | 'goals'
          | 'bank_accounts';
        const rec = (payload.record as Record<string, unknown>) || {};
        await upsertRecord(col, rec, undefined, `AI Added ${col}`);
      } else if (!skipMutations && act.type === 'UPDATE_RECORD') {
        const col = String(payload.collection || 'expenses') as
          | 'incomes'
          | 'expenses'
          | 'investments'
          | 'goals'
          | 'bank_accounts';
        const docId = String(payload.docId || '');
        const patch = (payload.patch as Record<string, unknown>) || {};
        if (docId) {
          await upsertRecord(col, patch, docId, `AI Updated ${col}`);
        }
      } else if (!skipMutations && act.type === 'DELETE_RECORD') {
        const col = String(payload.collection || 'expenses') as
          | 'incomes'
          | 'expenses'
          | 'investments'
          | 'goals'
          | 'bank_accounts';
        const docId = String(payload.docId || '');
        if (docId) {
          await deleteRecord(col, docId, String(payload.label || docId));
        }
      } else if (act.type === 'CREATE_CUSTOM_REPORT') {
        setActiveSection('reports');
      }
    }
  };

  const handleRunPrompt = async (customText?: string) => {
    const queryText = (customText ?? prompt).trim();
    if (!queryText) return;
    setError(null);
    setLoading(true);
    try {
      const frIncomeTotal = incomes
        .filter((i) => i.region === 'FR')
        .reduce((s, i) => s + i.amount, 0);
      const frExpenseTotal = expenses
        .filter((e) => e.region === 'FR')
        .reduce((s, e) => s + e.amount, 0);
      const bdInvTotal = investments
        .filter((inv) => inv.region === 'BD')
        .reduce((s, inv) => s + inv.currentValue, 0);

      const res = await fetch('/api/ai/copilot', {
        method: 'POST',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({
          prompt: queryText,
          language: settings.language ?? 'en',
          contextSummary: {
            franceIncomeEur: frIncomeTotal,
            franceExpenseEur: frExpenseTotal,
            bangladeshInvestmentsBdt: bdInvTotal,
            counts: {
              incomes: incomes.length,
              expenses: expenses.length,
              investments: investments.length,
              goals: goals.length,
              bankAccounts: bankAccounts.length,
            },
          },
          currentStudioState: {
            activeSection,
            studioTheme: settings.studioTheme,
            hiddenDashboardCardIds: settings.hiddenDashboardCardIds,
            franceCardOrder: settings.franceCardOrder,
            bangladeshCardOrder: settings.bangladeshCardOrder,
          },
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'AI Studio Copilot failed');
      }

      const actions: AIActionItem[] = Array.isArray(data.actions) ? data.actions : [];
      const hasMutation =
        data.requiresConfirmation ||
        actions.some((a) =>
          ['ADD_RECORD', 'UPDATE_RECORD', 'DELETE_RECORD'].includes(a.type),
        );

      if (hasMutation && actions.length > 0) {
        setPendingPlan({
          prompt: queryText,
          reply: data.reply || 'Review proposed database changes before applying.',
          actions,
        });
      } else {
        const snapshot = {
          settings: JSON.parse(JSON.stringify(settings)) as AppSettingsRecord,
          activeSection,
        };
        await executeActions(actions, false);
        setHistory((prev) => [
          {
            id: `ai_${Date.now()}`,
            timestamp: new Date().toLocaleTimeString(),
            prompt: queryText,
            reply: data.reply || 'Applied studio updates.',
            actions,
            applied: true,
            previousSnapshot: snapshot,
          },
          ...prev,
        ]);
        setRedoStack([]);
        setPrompt('');
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to reach AI Copilot');
    } finally {
      setLoading(false);
    }
  };

  const handleConfirmPending = async () => {
    if (!pendingPlan) return;
    setLoading(true);
    try {
      const snapshot = {
        settings: JSON.parse(JSON.stringify(settings)) as AppSettingsRecord,
        activeSection,
      };
      await executeActions(pendingPlan.actions, false);
      setHistory((prev) => [
        {
          id: `ai_${Date.now()}`,
          timestamp: new Date().toLocaleTimeString(),
          prompt: pendingPlan.prompt,
          reply: pendingPlan.reply,
          actions: pendingPlan.actions,
          applied: true,
          previousSnapshot: snapshot,
        },
        ...prev,
      ]);
      setPendingPlan(null);
      setPrompt('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Execution failed');
    } finally {
      setLoading(false);
    }
  };

  const handleUndo = async () => {
    const latest = history[0];
    if (!latest?.previousSnapshot) return;
    const currentSnapshot = {
      settings: JSON.parse(JSON.stringify(settings)) as AppSettingsRecord,
      activeSection,
    };
    await updateSettings(latest.previousSnapshot.settings, 'Undo AI Studio change');
    setActiveSection(latest.previousSnapshot.activeSection);
    setHistory((prev) => prev.slice(1));
    setRedoStack((prev) => [{...latest, previousSnapshot: currentSnapshot}, ...prev]);
  };

  const handleRedo = async () => {
    const item = redoStack[0];
    if (!item) return;
    const snapshot = {
      settings: JSON.parse(JSON.stringify(settings)) as AppSettingsRecord,
      activeSection,
    };
    await executeActions(item.actions, true);
    setRedoStack((prev) => prev.slice(1));
    setHistory((prev) => [{...item, previousSnapshot: snapshot}, ...prev]);
  };

  const startVoice = () => {
    const SpeechRec =
      (window as unknown as {SpeechRecognition?: new () => unknown}).SpeechRecognition ||
      (window as unknown as {webkitSpeechRecognition?: new () => unknown}).webkitSpeechRecognition;
    if (!SpeechRec) {
      setError('Voice recognition is not supported in this browser.');
      return;
    }
    const rec = new SpeechRec() as {
      lang: string;
      interimResults: boolean;
      onresult: (e: {results: ArrayLike<ArrayLike<{transcript: string}>>}) => void;
      onerror: () => void;
      onend: () => void;
      start: () => void;
    };
    const langMap = {en: 'en-US', bn: 'bn-BD', fr: 'fr-FR'};
    rec.lang = langMap[settings.language ?? 'en'] || 'en-US';
    rec.interimResults = false;
    rec.onresult = (event) => {
      const transcript = event.results[0]?.[0]?.transcript || '';
      if (transcript) {
        setPrompt(transcript);
      }
    };
    rec.onerror = () => setListening(false);
    rec.onend = () => setListening(false);
    setListening(true);
    rec.start();
  };

  const innerContent = (
    <div className="flex h-full flex-col">
      <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4 dark:border-slate-800">
        <div className="flex items-center gap-2.5">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-blue-600 text-white">
            <Sparkles className="h-4 w-4" />
          </div>
          <div>
            <h2 className="font-display text-base font-semibold text-slate-900 dark:text-slate-100">
              AI Live Studio Copilot
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              EN / বাংলা / FR · Executes live UI, Excel &amp; financial changes
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            disabled={history.length === 0}
            onClick={handleUndo}
            title="Undo last AI modification"
            className="inline-flex h-8 items-center gap-1 rounded-lg border border-slate-200 px-2.5 text-xs font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-40 dark:border-slate-700 dark:text-slate-200">
            <Undo2 className="h-3.5 w-3.5" />
            <span>Undo</span>
          </button>
          <button
            type="button"
            disabled={redoStack.length === 0}
            onClick={handleRedo}
            title="Redo AI modification"
            className="inline-flex h-8 items-center gap-1 rounded-lg border border-slate-200 px-2.5 text-xs font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-40 dark:border-slate-700 dark:text-slate-200">
            <Redo2 className="h-3.5 w-3.5" />
          </button>
          {!embedded && onClose && (
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800">
              <X className="h-4 w-4" />
            </button>
          )}
        </div>
      </div>

      <div className="flex-1 space-y-4 overflow-y-auto p-5">
        {/* Quick Prompt Suggestions */}
        <div>
          <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
            Try live commands
          </div>
          <div className="mt-2 flex flex-wrap gap-1.5">
            {EXAMPLE_PROMPTS.map((ex) => (
              <button
                key={ex}
                type="button"
                onClick={() => handleRunPrompt(ex)}
                className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-left text-xs text-slate-700 transition-colors hover:border-blue-300 hover:bg-blue-50/50 dark:border-slate-800 dark:bg-slate-800/70 dark:text-slate-200">
                {ex}
              </button>
            ))}
          </div>
        </div>

        {/* Pending Confirmation Card */}
        {pendingPlan && (
          <div className="rounded-xl border border-amber-300 bg-amber-50/90 p-4 dark:border-amber-700 dark:bg-amber-950/60">
            <div className="flex items-center gap-2 text-xs font-semibold text-amber-900 dark:text-amber-200">
              <AlertTriangle className="h-4 w-4 text-amber-600" />
              <span>Preview &amp; Confirm Financial Changes</span>
            </div>
            <p className="mt-1.5 text-xs text-amber-900/90 dark:text-amber-100">
              {pendingPlan.reply}
            </p>
            <ul className="mt-2.5 space-y-1 text-xs text-amber-900 dark:text-amber-200">
              {pendingPlan.actions.map((a, idx) => (
                <li key={idx} className="rounded-md bg-white/70 px-2.5 py-1.5 dark:bg-slate-900/60">
                  <span className="font-mono text-[11px] font-semibold">{a.type}</span> ·{' '}
                  {a.description}
                </li>
              ))}
            </ul>
            <div className="mt-3 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setPendingPlan(null)}
                className="rounded-lg border border-amber-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 dark:border-amber-800 dark:bg-slate-900 dark:text-slate-200">
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmPending}
                disabled={loading}
                className="inline-flex items-center gap-1 rounded-lg bg-amber-700 px-3 py-1.5 text-xs font-medium text-white hover:bg-amber-800">
                <Check className="h-3.5 w-3.5" />
                <span>Confirm &amp; Sync</span>
              </button>
            </div>
          </div>
        )}

        {error && (
          <div className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs text-rose-800 dark:border-rose-900 dark:bg-rose-950/60 dark:text-rose-200">
            {error}
          </div>
        )}

        {/* History Log */}
        <div className="space-y-3">
          {history.length === 0 ? (
            <div className="rounded-xl border border-dashed border-slate-200 py-8 text-center text-xs text-slate-500 dark:border-slate-800 dark:text-slate-400">
              No AI commands executed in this session yet. Type or speak a command below.
            </div>
          ) : (
            history.map((entry) => (
              <div
                key={entry.id}
                className="rounded-xl border border-slate-200 bg-slate-50/80 p-3.5 dark:border-slate-800 dark:bg-slate-950/50">
                <div className="flex items-center justify-between text-[11px] text-slate-400">
                  <span>Prompt</span>
                  <span className="font-mono tabular-nums">{entry.timestamp}</span>
                </div>
                <div className="mt-1 text-xs font-semibold text-slate-900 dark:text-slate-100">
                  {entry.prompt}
                </div>
                <div className="mt-2 text-xs text-slate-600 dark:text-slate-300">
                  {entry.reply}
                </div>
                {entry.actions.length > 0 && (
                  <div className="mt-2 space-y-1 border-t border-slate-200/80 pt-2 dark:border-slate-800">
                    {entry.actions.map((a, idx) => (
                      <div
                        key={idx}
                        className="flex items-center gap-2 text-[11px] text-emerald-700 dark:text-emerald-400">
                        <Check className="h-3 w-3 shrink-0" />
                        <span>{a.description}</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            ))
          )}
        </div>
      </div>

      {/* Input Bar */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          handleRunPrompt();
        }}
        className="border-t border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={startVoice}
            aria-label="Voice command"
            className={`inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border transition-colors ${
              listening
                ? 'border-rose-500 bg-rose-50 text-rose-600 dark:bg-rose-950'
                : 'border-slate-200 text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300'
            }`}>
            {listening ? <MicOff className="h-4 w-4" /> : <Mic className="h-4 w-4" />}
          </button>
          <input
            type="text"
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
            placeholder="Type a command in EN, বাংলা, or FR..."
            className="h-10 w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 text-sm text-slate-900 focus:border-blue-500 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
          />
          <button
            type="submit"
            disabled={loading || !prompt.trim()}
            className="inline-flex h-10 shrink-0 items-center gap-1.5 rounded-xl bg-blue-600 px-4 text-xs font-medium text-white hover:bg-blue-700 disabled:opacity-50">
            <Send className="h-3.5 w-3.5" />
            <span>{loading ? 'Running...' : 'Execute'}</span>
          </button>
        </div>
      </form>
    </div>
  );

  if (embedded) {
    return (
      <div className="h-[calc(100vh-140px)] overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs dark:border-slate-800 dark:bg-slate-900">
        {innerContent}
      </div>
    );
  }

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-slate-950/40 backdrop-blur-xs" onClick={onClose}>
      <div
        className="h-full w-full max-w-xl border-l border-slate-200 bg-white shadow-2xl dark:border-slate-800 dark:bg-slate-900"
        onClick={(e) => e.stopPropagation()}>
        {innerContent}
      </div>
    </div>
  );
};
