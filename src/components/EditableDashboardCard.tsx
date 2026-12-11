import React, {useEffect, useRef, useState} from 'react';
import {
  ArrowDown,
  ArrowLeftRight,
  ArrowUp,
  Check,
  Copy,
  Download,
  Edit3,
  EyeOff,
  FileSpreadsheet,
  GripVertical,
  LayoutGrid,
  List,
  Maximize2,
  MoreVertical,
  Palette,
  RotateCcw,
  Rows3,
  Sliders,
  Sparkles,
  Table2,
  Trash2,
  Type,
  X,
} from 'lucide-react';
import {
  CardCustomSettings,
  CardDesignStyle,
  CardExcelConfig,
  CardSizeOption,
  CardViewMode,
} from '../types/wallet';
import {exportRowsToXlsx} from '../utils/excelUtils';
import {CardCustomIcon, CUSTOM_ICON_OPTIONS} from './Illustrations3D';
import {ColumnDef, UniversalDataCard} from './UniversalDataCard';

export interface EditableCardDataProps<T extends {id: string; [key: string]: unknown}> {
  rows: T[];
  columns: ColumnDef[];
  onUpdateCell?: (rowId: string, key: string, value: string | number) => Promise<void>;
  onBulkDelete?: (rowIds: string[]) => Promise<void>;
  onImportRows?: (parsedRows: Record<string, unknown>[]) => Promise<void>;
  onAddNew?: () => void;
}

interface EditableDashboardCardProps<T extends {id: string; [key: string]: unknown}> {
  cardId: string;
  regionPanel: 'BD' | 'FR';
  defaultTitle: string;
  defaultIcon?: React.ReactNode;
  customization?: CardCustomSettings;
  excelConfig?: CardExcelConfig;
  privacyBlur?: boolean;
  dataProps: EditableCardDataProps<T>;
  canMoveUp?: boolean;
  canMoveDown?: boolean;
  isCustomOrDuplicate?: boolean;
  onDragStartCard: (cardId: string, fromPanel: 'BD' | 'FR') => void;
  onDropOnCard: (targetCardId: string, targetPanel: 'BD' | 'FR') => void;
  onMoveDirection: (cardId: string, dir: 'up' | 'down') => void;
  onSwapPanel: (cardId: string) => void;
  onUpdateCustomization: (patch: Partial<CardCustomSettings> | null) => void;
  onUpdateExcelConfig: (patch: Partial<CardExcelConfig>) => void;
  onDuplicate: () => void;
  onHide: () => void;
  onDelete: () => void;
  onRestoreDefault: () => void;
  onEditAction?: () => void;
  children: React.ReactNode;
}

const COLOR_SWATCHES = [
  '#10b981', // Emerald
  '#16a34a', // Green
  '#0d9488', // Teal
  '#2563eb', // Royal Blue
  '#0284c7', // Sky
  '#6366f1', // Indigo
  '#9333ea', // Purple
  '#db2777', // Pink
  '#e11d48', // Rose
  '#f59e0b', // Amber
  '#ea580c', // Orange
  '#334155', // Slate
];

const VIEW_MODES: {id: CardViewMode; label: string; icon: React.ReactNode}[] = [
  {id: 'card', label: 'Modern Card View', icon: <LayoutGrid className="h-3.5 w-3.5" />},
  {id: 'excel', label: 'Excel Spreadsheet View', icon: <FileSpreadsheet className="h-3.5 w-3.5" />},
  {id: 'table', label: 'Table View', icon: <Table2 className="h-3.5 w-3.5" />},
  {id: 'compact', label: 'Compact View', icon: <Rows3 className="h-3.5 w-3.5" />},
  {id: 'detailed', label: 'Detailed View', icon: <List className="h-3.5 w-3.5" />},
];

export function EditableDashboardCard<T extends {id: string; [key: string]: unknown}>({
  cardId,
  regionPanel,
  defaultTitle,
  defaultIcon,
  customization,
  excelConfig,
  privacyBlur = false,
  dataProps,
  canMoveUp = true,
  canMoveDown = true,
  isCustomOrDuplicate = false,
  onDragStartCard,
  onDropOnCard,
  onMoveDirection,
  onSwapPanel,
  onUpdateCustomization,
  onUpdateExcelConfig,
  onDuplicate,
  onHide,
  onDelete,
  onRestoreDefault,
  onEditAction,
  children,
}: EditableDashboardCardProps<T>) {
  const [menuOpen, setMenuOpen] = useState(false);
  const [customizeModalOpen, setCustomizeModalOpen] = useState(false);
  const [confirmDeleteOpen, setConfirmDeleteOpen] = useState(false);
  const [renaming, setRenaming] = useState(false);
  const [titleDraft, setTitleDraft] = useState(customization?.title ?? defaultTitle);
  const [dragOver, setDragOver] = useState(false);
  const [liveHeight, setLiveHeight] = useState<number | undefined>(customization?.minHeightPx);
  const menuRef = useRef<HTMLDivElement | null>(null);
  const cardRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    setTitleDraft(customization?.title ?? defaultTitle);
  }, [customization?.title, defaultTitle]);

  useEffect(() => {
    setLiveHeight(customization?.minHeightPx);
  }, [customization?.minHeightPx]);

  useEffect(() => {
    if (!menuOpen) return;
    const onDocClick = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', onDocClick);
    return () => document.removeEventListener('mousedown', onDocClick);
  }, [menuOpen]);

  const effectiveTitle = customization?.title || defaultTitle;
  const design: CardDesignStyle = customization?.design || 'reference';
  const size: CardSizeOption = customization?.size || 'md';
  const customColor = customization?.color;
  const viewMode: CardViewMode = excelConfig?.viewMode ?? 'card';

  const handleExportExcel = () => {
    const exportRows = dataProps.rows.map((r) => {
      const obj: Record<string, unknown> = {};
      for (const col of dataProps.columns) {
        obj[col.label] = r[col.key] ?? '';
      }
      return obj;
    });
    exportRowsToXlsx(
      `${cardId}-${new Date().toISOString().slice(0, 10)}.xlsx`,
      effectiveTitle,
      exportRows,
    );
    setMenuOpen(false);
  };

  // Mouse + Touch Edge/Corner Resize Handle
  const startResize = (clientX: number, clientY: number) => {
    const rect = cardRef.current?.getBoundingClientRect();
    const initialH = liveHeight ?? (rect ? Math.round(rect.height) : 140);
    const initialW = rect ? rect.width : 360;

    const handleMove = (cx: number, cy: number) => {
      const nextH = Math.max(88, Math.min(720, Math.round(initialH + (cy - clientY))));
      setLiveHeight(nextH);
      const deltaW = cx - clientX;
      if (deltaW > 90 && size !== 'wide') {
        onUpdateCustomization({size: 'wide'});
      } else if (deltaW < -90 && size === 'wide') {
        onUpdateCustomization({size: 'md'});
      }
      void initialW;
    };

    const onMouseMove = (ev: MouseEvent) => handleMove(ev.clientX, ev.clientY);
    const onTouchMove = (ev: TouchEvent) => {
      if (ev.touches[0]) handleMove(ev.touches[0].clientX, ev.touches[0].clientY);
    };

    const onEnd = (finalY: number) => {
      const finalH = Math.max(88, Math.min(720, Math.round(initialH + (finalY - clientY))));
      setLiveHeight(finalH);
      onUpdateCustomization({minHeightPx: finalH});
      window.removeEventListener('mousemove', onMouseMove);
      window.removeEventListener('mouseup', onMouseUp);
      window.removeEventListener('touchmove', onTouchMove);
      window.removeEventListener('touchend', onTouchEnd);
    };

    const onMouseUp = (ev: MouseEvent) => onEnd(ev.clientY);
    const onTouchEnd = (ev: TouchEvent) =>
      onEnd(ev.changedTouches[0]?.clientY ?? clientY);

    window.addEventListener('mousemove', onMouseMove);
    window.addEventListener('mouseup', onMouseUp);
    window.addEventListener('touchmove', onTouchMove, {passive: true});
    window.addEventListener('touchend', onTouchEnd);
  };

  // Touch drag fallback for mobile/tablet reordering
  const handleTouchDragEnd = (e: React.TouchEvent) => {
    const touch = e.changedTouches[0];
    if (!touch) return;
    const el = document.elementFromPoint(touch.clientX, touch.clientY);
    const targetCard = el?.closest('[data-card-id]') as HTMLElement | null;
    const targetId = targetCard?.dataset.cardId;
    const targetPanel = targetCard?.dataset.regionPanel as 'BD' | 'FR' | undefined;
    if (targetId && targetPanel && targetId !== cardId) {
      onDropOnCard(targetId, targetPanel);
    }
  };

  const sizeClass =
    size === 'sm'
      ? 'max-w-[92%] mx-auto'
      : size === 'wide'
        ? 'col-span-full w-full'
        : 'w-full';

  const designWrapperClass =
    design === 'glass'
      ? 'rounded-2xl border border-white/60 bg-white/65 p-1 shadow-md backdrop-blur-xl dark:border-slate-700/70 dark:bg-slate-900/65'
      : design === 'gradient'
        ? regionPanel === 'BD'
          ? 'rounded-2xl bg-gradient-to-br from-emerald-500/15 via-teal-500/10 to-lime-500/15 p-1 border border-emerald-200/80 shadow-md dark:border-emerald-800/60'
          : 'rounded-2xl bg-gradient-to-br from-blue-500/15 via-sky-500/10 to-indigo-500/15 p-1 border border-blue-200/80 shadow-md dark:border-blue-800/60'
        : design === 'flat'
          ? 'rounded-2xl border border-slate-200 bg-white p-1 dark:border-slate-800 dark:bg-slate-900'
          : 'rounded-2xl';

  const hasCustomOverride = Boolean(
    customization?.title ||
      customization?.color ||
      customization?.iconKey ||
      customization?.design ||
      customization?.size ||
      customization?.minHeightPx ||
      viewMode !== 'card',
  );

  return (
    <div
      ref={cardRef}
      data-card-id={cardId}
      data-region-panel={regionPanel}
      draggable={!renaming && !customizeModalOpen}
      onDragStart={(e) => {
        e.dataTransfer.effectAllowed = 'move';
        e.dataTransfer.setData('text/plain', cardId);
        onDragStartCard(cardId, regionPanel);
      }}
      onDragOver={(e) => {
        e.preventDefault();
        if (!dragOver) setDragOver(true);
      }}
      onDragLeave={() => setDragOver(false)}
      onDrop={(e) => {
        e.preventDefault();
        setDragOver(false);
        onDropOnCard(cardId, regionPanel);
      }}
      style={{
        minHeight: liveHeight ? `${liveHeight}px` : undefined,
        borderColor: customColor && design !== 'reference' ? customColor : undefined,
      }}
      className={`group relative transition-all ${sizeClass} ${designWrapperClass} ${
        dragOver ? 'ring-2 ring-amber-400 ring-offset-2' : ''
      }`}>
      {/* Subtle Top Drag & 3-Dot Controls Overlay (Always accessible on hover/focus/touch) */}
      <div className="pointer-events-none absolute top-2 right-2 left-2 z-20 flex items-center justify-between gap-2">
        <div className="pointer-events-auto flex items-center gap-1 opacity-85 transition-opacity sm:opacity-0 sm:group-hover:opacity-100 sm:group-focus-within:opacity-100">
          <button
            type="button"
            title="Drag to reorder"
            onTouchStart={() => onDragStartCard(cardId, regionPanel)}
            onTouchEnd={handleTouchDragEnd}
            className="inline-flex h-6 cursor-grab items-center gap-0.5 rounded-full bg-white/90 px-1.5 text-[10px] font-medium text-slate-600 shadow-xs backdrop-blur-xs hover:bg-white active:cursor-grabbing dark:bg-slate-800/90 dark:text-slate-300">
            <GripVertical className="h-3 w-3" />
          </button>
          {(customization?.title || customization?.iconKey || customColor) && (
            <span
              style={customColor ? {backgroundColor: customColor} : undefined}
              className="inline-flex h-6 items-center gap-1 rounded-full bg-slate-900/80 px-2 text-[10px] font-semibold text-white shadow-xs">
              {customization?.iconKey ? (
                <CardCustomIcon iconKey={customization.iconKey} className="h-3 w-3" />
              ) : (
                defaultIcon
              )}
              {customization?.title && (
                <span className="max-w-[120px] truncate">{customization.title}</span>
              )}
            </span>
          )}
        </div>

        {/* 3-Dot Menu Button */}
        <div ref={menuRef} className="pointer-events-auto relative">
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              setMenuOpen((v) => !v);
            }}
            aria-label={`Customize ${effectiveTitle}`}
            className={`inline-flex h-7 w-7 items-center justify-center rounded-full border shadow-xs backdrop-blur-md transition-all ${
              menuOpen || hasCustomOverride
                ? 'border-slate-300 bg-white text-slate-800 opacity-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100'
                : 'border-white/70 bg-white/85 text-slate-600 opacity-90 sm:opacity-0 sm:group-hover:opacity-100 hover:bg-white dark:border-slate-700 dark:bg-slate-900/85 dark:text-slate-200'
            }`}>
            <MoreVertical className="h-3.5 w-3.5" />
          </button>

          {menuOpen && (
            <div
              onClick={(e) => e.stopPropagation()}
              className="absolute right-0 top-8 z-50 w-64 rounded-2xl border border-slate-200 bg-white p-2 text-xs shadow-2xl dark:border-slate-700 dark:bg-slate-900">
              <div className="border-b border-slate-100 px-2.5 py-1.5 dark:border-slate-800">
                <div className="truncate font-semibold text-slate-900 dark:text-slate-100">
                  {effectiveTitle}
                </div>
                <div className="text-[10px] text-slate-400">
                  Card Controls · Synced to APK &amp; PWA
                </div>
              </div>

              {/* View Mode Quick Switcher */}
              <div className="border-b border-slate-100 py-1.5 dark:border-slate-800">
                <div className="px-2.5 pb-1 text-[10px] font-semibold uppercase tracking-wide text-slate-400">
                  Switch View
                </div>
                {VIEW_MODES.map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => {
                      onUpdateExcelConfig({viewMode: m.id});
                      setMenuOpen(false);
                    }}
                    className={`flex w-full items-center justify-between rounded-lg px-2.5 py-1.5 text-left transition-colors ${
                      viewMode === m.id
                        ? 'bg-blue-50 font-semibold text-blue-700 dark:bg-blue-950/60 dark:text-blue-300'
                        : 'text-slate-700 hover:bg-slate-50 dark:text-slate-200 dark:hover:bg-slate-800'
                    }`}>
                    <span className="flex items-center gap-2">
                      {m.icon}
                      <span>{m.label}</span>
                    </span>
                    {viewMode === m.id && <Check className="h-3 w-3" />}
                  </button>
                ))}
              </div>

              {/* Core Edit & Customization Options */}
              <div className="space-y-0.5 py-1.5">
                <button
                  type="button"
                  onClick={() => {
                    setMenuOpen(false);
                    if (onEditAction) onEditAction();
                    else if (dataProps.onAddNew) dataProps.onAddNew();
                    else setCustomizeModalOpen(true);
                  }}
                  className="flex w-full items-center gap-2 rounded-lg px-2.5 py-1.5 text-slate-700 hover:bg-slate-50 dark:text-slate-200 dark:hover:bg-slate-800">
                  <Edit3 className="h-3.5 w-3.5 text-blue-600" />
                  <span>Edit Data / Add Entry</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setMenuOpen(false);
                    setCustomizeModalOpen(true);
                  }}
                  className="flex w-full items-center gap-2 rounded-lg px-2.5 py-1.5 text-slate-700 hover:bg-slate-50 dark:text-slate-200 dark:hover:bg-slate-800">
                  <Sliders className="h-3.5 w-3.5 text-emerald-600" />
                  <span>Customize (Design, Color, Icon, Size)</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setMenuOpen(false);
                    setRenaming(true);
                  }}
                  className="flex w-full items-center gap-2 rounded-lg px-2.5 py-1.5 text-slate-700 hover:bg-slate-50 dark:text-slate-200 dark:hover:bg-slate-800">
                  <Type className="h-3.5 w-3.5 text-indigo-600" />
                  <span>Change Title</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const nextOrder: CardDesignStyle[] = ['reference', 'glass', 'gradient', 'flat'];
                    const next =
                      nextOrder[(nextOrder.indexOf(design) + 1) % nextOrder.length];
                    onUpdateCustomization({design: next});
                  }}
                  className="flex w-full items-center justify-between rounded-lg px-2.5 py-1.5 text-slate-700 hover:bg-slate-50 dark:text-slate-200 dark:hover:bg-slate-800">
                  <span className="flex items-center gap-2">
                    <Sparkles className="h-3.5 w-3.5 text-purple-600" />
                    <span>Change Design</span>
                  </span>
                  <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[10px] capitalize text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                    {design}
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const nextSize: CardSizeOption =
                      size === 'md' ? 'wide' : size === 'wide' ? 'sm' : 'md';
                    onUpdateCustomization({size: nextSize});
                  }}
                  className="flex w-full items-center justify-between rounded-lg px-2.5 py-1.5 text-slate-700 hover:bg-slate-50 dark:text-slate-200 dark:hover:bg-slate-800">
                  <span className="flex items-center gap-2">
                    <Maximize2 className="h-3.5 w-3.5 text-sky-600" />
                    <span>Change Size</span>
                  </span>
                  <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[10px] uppercase text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                    {size}
                  </span>
                </button>
              </div>

              {/* Move & Duplicate */}
              <div className="border-t border-slate-100 py-1.5 dark:border-slate-800">
                <div className="flex items-center gap-1 px-1">
                  <button
                    type="button"
                    disabled={!canMoveUp}
                    onClick={() => {
                      onMoveDirection(cardId, 'up');
                      setMenuOpen(false);
                    }}
                    className="flex flex-1 items-center justify-center gap-1 rounded-lg py-1.5 text-slate-700 hover:bg-slate-50 disabled:opacity-40 dark:text-slate-200 dark:hover:bg-slate-800">
                    <ArrowUp className="h-3.5 w-3.5" />
                    <span>Move Up</span>
                  </button>
                  <button
                    type="button"
                    disabled={!canMoveDown}
                    onClick={() => {
                      onMoveDirection(cardId, 'down');
                      setMenuOpen(false);
                    }}
                    className="flex flex-1 items-center justify-center gap-1 rounded-lg py-1.5 text-slate-700 hover:bg-slate-50 disabled:opacity-40 dark:text-slate-200 dark:hover:bg-slate-800">
                    <ArrowDown className="h-3.5 w-3.5" />
                    <span>Move Down</span>
                  </button>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    onSwapPanel(cardId);
                    setMenuOpen(false);
                  }}
                  className="flex w-full items-center gap-2 rounded-lg px-2.5 py-1.5 text-slate-700 hover:bg-slate-50 dark:text-slate-200 dark:hover:bg-slate-800">
                  <ArrowLeftRight className="h-3.5 w-3.5 text-teal-600" />
                  <span>
                    Move to {regionPanel === 'BD' ? 'France Panel' : 'Bangladesh Panel'}
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onDuplicate();
                    setMenuOpen(false);
                  }}
                  className="flex w-full items-center gap-2 rounded-lg px-2.5 py-1.5 text-slate-700 hover:bg-slate-50 dark:text-slate-200 dark:hover:bg-slate-800">
                  <Copy className="h-3.5 w-3.5 text-amber-600" />
                  <span>Duplicate Card</span>
                </button>
                <button
                  type="button"
                  onClick={handleExportExcel}
                  className="flex w-full items-center gap-2 rounded-lg px-2.5 py-1.5 text-emerald-700 hover:bg-emerald-50 dark:text-emerald-300 dark:hover:bg-emerald-950/40">
                  <Download className="h-3.5 w-3.5" />
                  <span>Export to Excel (.XLSX)</span>
                </button>
              </div>

              {/* Hide / Restore / Delete */}
              <div className="border-t border-slate-100 pt-1.5 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => {
                    onRestoreDefault();
                    setMenuOpen(false);
                  }}
                  className="flex w-full items-center gap-2 rounded-lg px-2.5 py-1.5 text-slate-700 hover:bg-slate-50 dark:text-slate-200 dark:hover:bg-slate-800">
                  <RotateCcw className="h-3.5 w-3.5" />
                  <span>Restore Default</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onHide();
                    setMenuOpen(false);
                  }}
                  className="flex w-full items-center gap-2 rounded-lg px-2.5 py-1.5 text-slate-600 hover:bg-slate-50 dark:text-slate-300 dark:hover:bg-slate-800">
                  <EyeOff className="h-3.5 w-3.5" />
                  <span>Hide Card</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setMenuOpen(false);
                    setConfirmDeleteOpen(true);
                  }}
                  className="flex w-full items-center gap-2 rounded-lg px-2.5 py-1.5 text-rose-600 hover:bg-rose-50 dark:text-rose-400 dark:hover:bg-rose-950/40">
                  <Trash2 className="h-3.5 w-3.5" />
                  <span>{isCustomOrDuplicate ? 'Delete Card' : 'Delete / Remove'}</span>
                </button>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Inline Quick Title Editor Bar */}
      {renaming && (
        <div className="mb-2 flex items-center gap-2 rounded-xl border border-blue-300 bg-white px-3 py-2 shadow-sm dark:border-blue-800 dark:bg-slate-900">
          <input
            autoFocus
            type="text"
            value={titleDraft}
            onChange={(e) => setTitleDraft(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                onUpdateCustomization({title: titleDraft.trim() || defaultTitle});
                setRenaming(false);
              } else if (e.key === 'Escape') {
                setRenaming(false);
              }
            }}
            className="w-full text-xs font-semibold text-slate-900 focus:outline-none dark:text-slate-100 dark:bg-transparent"
          />
          <button
            type="button"
            onClick={() => {
              onUpdateCustomization({title: titleDraft.trim() || defaultTitle});
              setRenaming(false);
            }}
            className="rounded-md bg-blue-600 px-2.5 py-1 text-[11px] font-semibold text-white">
            Save
          </button>
          <button
            type="button"
            onClick={() => setRenaming(false)}
            className="rounded-md px-2 py-1 text-[11px] text-slate-500 hover:bg-slate-100">
            Cancel
          </button>
        </div>
      )}

      {/* Render either Reference Card UI or Universal Excel/Table/Compact/Detailed View */}
      {viewMode === 'card' ? (
        <div
          style={
            customColor && design === 'flat'
              ? {borderLeftWidth: '4px', borderLeftColor: customColor}
              : undefined
          }>
          {children}
        </div>
      ) : (
        <div className="pt-1">
          <UniversalDataCard
            cardId={cardId}
            title={effectiveTitle}
            accentRegion={regionPanel}
            rows={dataProps.rows}
            columns={dataProps.columns}
            config={excelConfig}
            privacyBlur={privacyBlur}
            onConfigChange={onUpdateExcelConfig}
            onUpdateCell={dataProps.onUpdateCell}
            onBulkDelete={dataProps.onBulkDelete}
            onImportRows={dataProps.onImportRows}
            onAddNew={dataProps.onAddNew}
          />
        </div>
      )}

      {/* Corner Edge Resize Handle (Mouse + Touch) */}
      <div
        title="Drag edge to resize card"
        onMouseDown={(e) => {
          e.preventDefault();
          e.stopPropagation();
          startResize(e.clientX, e.clientY);
        }}
        onTouchStart={(e) => {
          e.stopPropagation();
          if (e.touches[0]) {
            startResize(e.touches[0].clientX, e.touches[0].clientY);
          }
        }}
        className="absolute right-1.5 bottom-1.5 z-10 flex h-4 w-4 cursor-nwse-resize items-end justify-end opacity-0 transition-opacity group-hover:opacity-100">
        <svg viewBox="0 0 12 12" className="h-3 w-3 text-slate-400">
          <path d="M10 2 L2 10 M10 6 L6 10" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
        </svg>
      </div>

      {/* Full Customize Modal */}
      {customizeModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4 backdrop-blur-xs"
          onClick={() => setCustomizeModalOpen(false)}>
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-5 shadow-2xl dark:border-slate-700 dark:bg-slate-900">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3 dark:border-slate-800">
              <div className="flex items-center gap-2">
                <Palette className="h-4 w-4 text-emerald-600" />
                <h4 className="font-display text-base font-bold text-slate-900 dark:text-slate-100">
                  Customize Card
                </h4>
              </div>
              <button
                type="button"
                onClick={() => setCustomizeModalOpen(false)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800">
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="mt-4 space-y-4 text-xs">
              <div>
                <label className="font-semibold text-slate-700 dark:text-slate-300">
                  Card Title
                </label>
                <input
                  type="text"
                  value={titleDraft}
                  onChange={(e) => setTitleDraft(e.target.value)}
                  className="mt-1 h-9 w-full rounded-lg border border-slate-200 px-3 text-xs dark:border-slate-700 dark:bg-slate-800"
                />
              </div>

              <div>
                <label className="font-semibold text-slate-700 dark:text-slate-300">
                  Design Style
                </label>
                <div className="mt-1.5 grid grid-cols-4 gap-1.5">
                  {(['reference', 'glass', 'gradient', 'flat'] as const).map((d) => (
                    <button
                      key={d}
                      type="button"
                      onClick={() => onUpdateCustomization({design: d})}
                      className={`rounded-lg border py-1.5 capitalize font-medium ${
                        design === d
                          ? 'border-blue-600 bg-blue-50 text-blue-700 dark:bg-blue-950 dark:text-blue-200'
                          : 'border-slate-200 text-slate-600 dark:border-slate-700 dark:text-slate-300'
                      }`}>
                      {d}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="font-semibold text-slate-700 dark:text-slate-300">
                  Card Size
                </label>
                <div className="mt-1.5 grid grid-cols-3 gap-1.5">
                  {(
                    [
                      ['sm', 'Compact (Sm)'],
                      ['md', 'Standard (Md)'],
                      ['wide', 'Wide Span'],
                    ] as const
                  ).map(([sVal, sLbl]) => (
                    <button
                      key={sVal}
                      type="button"
                      onClick={() => onUpdateCustomization({size: sVal})}
                      className={`rounded-lg border py-1.5 font-medium ${
                        size === sVal
                          ? 'border-emerald-600 bg-emerald-50 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-200'
                          : 'border-slate-200 text-slate-600 dark:border-slate-700 dark:text-slate-300'
                      }`}>
                      {sLbl}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="font-semibold text-slate-700 dark:text-slate-300">
                  Accent Color
                </label>
                <div className="mt-1.5 flex flex-wrap items-center gap-2">
                  {COLOR_SWATCHES.map((hex) => (
                    <button
                      key={hex}
                      type="button"
                      onClick={() => onUpdateCustomization({color: hex})}
                      style={{backgroundColor: hex}}
                      className={`h-6 w-6 rounded-full border-2 transition-transform hover:scale-110 ${
                        customColor === hex ? 'border-slate-900 dark:border-white scale-110' : 'border-white'
                      }`}
                    />
                  ))}
                  <input
                    type="color"
                    value={customColor || '#10b981'}
                    onChange={(e) => onUpdateCustomization({color: e.target.value})}
                    className="h-7 w-9 cursor-pointer rounded border border-slate-200 bg-transparent"
                  />
                </div>
              </div>

              <div>
                <label className="font-semibold text-slate-700 dark:text-slate-300">
                  Custom Icon
                </label>
                <div className="mt-1.5 grid grid-cols-6 gap-1.5">
                  {CUSTOM_ICON_OPTIONS.map((opt) => (
                    <button
                      key={opt.key}
                      type="button"
                      title={opt.label}
                      onClick={() => onUpdateCustomization({iconKey: opt.key})}
                      className={`flex h-9 items-center justify-center rounded-lg border ${
                        customization?.iconKey === opt.key
                          ? 'border-blue-600 bg-blue-50 text-blue-600 dark:bg-blue-950'
                          : 'border-slate-200 text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300'
                      }`}>
                      <CardCustomIcon iconKey={opt.key} className="h-4 w-4" />
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div className="mt-5 flex items-center justify-between border-t border-slate-100 pt-3 dark:border-slate-800">
              <button
                type="button"
                onClick={() => {
                  onRestoreDefault();
                  setCustomizeModalOpen(false);
                }}
                className="text-xs font-medium text-slate-500 hover:text-slate-800">
                Reset Card
              </button>
              <button
                type="button"
                onClick={() => {
                  onUpdateCustomization({
                    title: titleDraft.trim() !== defaultTitle ? titleDraft.trim() : undefined,
                  });
                  setCustomizeModalOpen(false);
                }}
                className="rounded-lg bg-blue-600 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-700">
                Save &amp; Sync
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {confirmDeleteOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4 backdrop-blur-xs"
          onClick={() => setConfirmDeleteOpen(false)}>
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-sm rounded-2xl border border-slate-200 bg-white p-5 shadow-2xl dark:border-slate-700 dark:bg-slate-900">
            <h4 className="font-display text-base font-bold text-slate-900 dark:text-slate-100">
              Confirm Remove Card
            </h4>
            <p className="mt-1.5 text-xs text-slate-600 dark:text-slate-300">
              {isCustomOrDuplicate
                ? `Remove "${effectiveTitle}" from your dashboard? Your underlying synced records stay intact.`
                : `Hide "${effectiveTitle}" from this dashboard? You can restore it anytime from "Show Hidden Cards" or "Restore Default Layout".`}
            </p>
            <div className="mt-4 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setConfirmDeleteOpen(false)}
                className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-700 dark:border-slate-700 dark:text-slate-200">
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  onDelete();
                  setConfirmDeleteOpen(false);
                }}
                className="rounded-lg bg-rose-600 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-rose-700">
                Confirm
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
