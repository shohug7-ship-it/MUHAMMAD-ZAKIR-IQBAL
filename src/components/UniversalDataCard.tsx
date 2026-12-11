import React, {useMemo, useRef, useState} from 'react';
import {
  ArrowDown,
  ArrowUp,
  Check,
  Columns3,
  Copy,
  Download,
  FileSpreadsheet,
  GripVertical,
  LayoutGrid,
  List,
  Plus,
  Printer,
  Rows3,
  Search,
  Table2,
  Trash2,
  Upload,
} from 'lucide-react';
import {CardExcelConfig, CardViewMode, CustomColumnDef} from '../types/wallet';
import {exportRowsToCsv, exportRowsToXlsx, parseSpreadsheetFile} from '../utils/excelUtils';
import {formatBdt, formatEur, formatUsd} from '../utils/i18n';

export interface ColumnDef {
  key: string;
  label: string;
  format?: 'text' | 'currency' | 'date' | 'percent' | 'number';
  currencyKey?: string;
  defaultCurrency?: 'EUR' | 'BDT' | 'USD';
  editable?: boolean;
  align?: 'left' | 'right';
}

interface UniversalDataCardProps<T extends {id: string; [key: string]: unknown}> {
  cardId: string;
  title: string;
  subtitle?: string;
  accentRegion?: 'FR' | 'BD' | 'NEUTRAL';
  rows: T[];
  columns: ColumnDef[];
  config?: CardExcelConfig;
  privacyBlur?: boolean;
  onConfigChange?: (patch: Partial<CardExcelConfig>) => void;
  onUpdateCell?: (rowId: string, key: string, value: string | number) => Promise<void>;
  onBulkDelete?: (rowIds: string[]) => Promise<void>;
  onBulkUpdate?: (rowIds: string[], patch: Record<string, unknown>) => Promise<void>;
  onImportRows?: (parsedRows: Record<string, unknown>[]) => Promise<void>;
  onAddNew?: () => void;
  renderCardItem?: (row: T) => React.ReactNode;
  headerActions?: React.ReactNode;
}

const VIEW_MODES: {id: CardViewMode; label: string; icon: React.ReactNode}[] = [
  {id: 'card', label: 'Card', icon: <LayoutGrid className="h-3.5 w-3.5" />},
  {id: 'table', label: 'Table', icon: <Table2 className="h-3.5 w-3.5" />},
  {id: 'excel', label: 'Excel', icon: <FileSpreadsheet className="h-3.5 w-3.5" />},
  {id: 'compact', label: 'Compact', icon: <Rows3 className="h-3.5 w-3.5" />},
  {id: 'detailed', label: 'Detailed', icon: <List className="h-3.5 w-3.5" />},
];

export function UniversalDataCard<T extends {id: string; [key: string]: unknown}>({
  cardId,
  title,
  subtitle,
  accentRegion = 'NEUTRAL',
  rows,
  columns,
  config,
  privacyBlur = false,
  onConfigChange,
  onUpdateCell,
  onBulkDelete,
  onBulkUpdate,
  onImportRows,
  onAddNew,
  renderCardItem,
  headerActions,
}: UniversalDataCardProps<T>) {
  const viewMode: CardViewMode = config?.viewMode ?? 'card';
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [editingCell, setEditingCell] = useState<{rowId: string; key: string} | null>(null);
  const [editValue, setEditValue] = useState('');
  const [showColMenu, setShowColMenu] = useState(false);
  const [newColName, setNewColName] = useState('');
  const [newColFormat, setNewColFormat] = useState<CustomColumnDef['format']>('text');
  const [colWidths, setColWidths] = useState<Record<string, number>>({});
  const [dragColKey, setDragColKey] = useState<string | null>(null);
  const [statusNotice, setStatusNotice] = useState<string | null>(null);
  const [bulkCategory, setBulkCategory] = useState('');
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const allColumns = useMemo(() => {
    const customCols: ColumnDef[] = (config?.customColumns ?? []).map((c) => ({
      key: c.key,
      label: c.label,
      format: c.format,
      editable: true,
      align: c.format === 'currency' || c.format === 'number' || c.format === 'percent' ? 'right' : 'left',
    }));
    const merged = [...columns, ...customCols];
    const order = config?.columnOrder;
    if (order && order.length > 0) {
      merged.sort((a, b) => {
        const ia = order.indexOf(a.key);
        const ib = order.indexOf(b.key);
        if (ia === -1 && ib === -1) return 0;
        if (ia === -1) return 1;
        if (ib === -1) return -1;
        return ia - ib;
      });
    }
    return merged;
  }, [columns, config?.customColumns, config?.columnOrder]);

  const hiddenKeys = useMemo(
    () => new Set(config?.hiddenColumnKeys ?? []),
    [config?.hiddenColumnKeys],
  );

  const visibleColumns = useMemo(
    () => allColumns.filter((c) => !hiddenKeys.has(c.key)),
    [allColumns, hiddenKeys],
  );

  const filteredAndSortedRows = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    let list = rows;
    if (q) {
      list = rows.filter((row) =>
        allColumns.some((col) =>
          String(row[col.key] ?? '')
            .toLowerCase()
            .includes(q),
        ),
      );
    }
    if (config?.sortBy) {
      const sortKey = config.sortBy;
      const dir = config.sortDir === 'desc' ? -1 : 1;
      list = [...list].sort((a, b) => {
        const va = a[sortKey];
        const vb = b[sortKey];
        if (typeof va === 'number' && typeof vb === 'number') {
          return (va - vb) * dir;
        }
        return String(va ?? '').localeCompare(String(vb ?? '')) * dir;
      });
    }
    return list;
  }, [rows, searchQuery, allColumns, config?.sortBy, config?.sortDir]);

  const numericTotals = useMemo(() => {
    const totals: Record<string, {sum: number; avg: number; count: number}> = {};
    for (const col of visibleColumns) {
      if (col.format === 'currency' || col.format === 'number') {
        const nums = filteredAndSortedRows
          .map((r) => Number(r[col.key]))
          .filter((n) => Number.isFinite(n));
        const sum = nums.reduce((acc, n) => acc + n, 0);
        totals[col.key] = {
          sum,
          avg: nums.length > 0 ? sum / nums.length : 0,
          count: nums.length,
        };
      }
    }
    return totals;
  }, [visibleColumns, filteredAndSortedRows]);

  const formatCellDisplay = (row: T, col: ColumnDef) => {
    const val = row[col.key];
    if (val === undefined || val === null || val === '') return '—';
    if (col.format === 'currency') {
      const num = Number(val);
      const cur = (col.currencyKey ? String(row[col.currencyKey] ?? '') : '') || col.defaultCurrency || 'EUR';
      if (config?.currencyFormat === 'iso') {
        return privacyBlur ? `${cur} ••••` : `${num.toFixed(2)} ${cur}`;
      }
      if (cur === 'BDT') return formatBdt(num, privacyBlur);
      if (cur === 'USD') return formatUsd(num, privacyBlur);
      return formatEur(num, privacyBlur);
    }
    if (col.format === 'percent') {
      return `${Number(val).toFixed(2)}%`;
    }
    if (col.format === 'number') {
      return Number(val).toLocaleString();
    }
    if (col.format === 'date' && config?.dateFormat === 'DD/MM/YYYY') {
      const s = String(val);
      if (/^\d{4}-\d{2}-\d{2}/.test(s)) {
        return `${s.slice(8, 10)}/${s.slice(5, 7)}/${s.slice(0, 4)}`;
      }
    }
    return String(val);
  };

  const notify = (msg: string) => {
    setStatusNotice(msg);
    setTimeout(() => setStatusNotice(null), 2600);
  };

  const handleSortToggle = (key: string) => {
    if (!onConfigChange) return;
    if (config?.sortBy === key) {
      onConfigChange({sortDir: config.sortDir === 'asc' ? 'desc' : 'asc'});
    } else {
      onConfigChange({sortBy: key, sortDir: 'asc'});
    }
  };

  const startResize = (key: string, startX: number) => {
    const initial = colWidths[key] ?? 150;
    const onMove = (e: MouseEvent) => {
      const delta = e.clientX - startX;
      setColWidths((prev) => ({...prev, [key]: Math.max(90, Math.min(420, initial + delta))}));
    };
    const onUp = () => {
      window.removeEventListener('mousemove', onMove);
      window.removeEventListener('mouseup', onUp);
    };
    window.addEventListener('mousemove', onMove);
    window.addEventListener('mouseup', onUp);
  };

  const handleDropColumn = (targetKey: string) => {
    if (!dragColKey || dragColKey === targetKey || !onConfigChange) return;
    const keys = allColumns.map((c) => c.key);
    const fromIdx = keys.indexOf(dragColKey);
    const toIdx = keys.indexOf(targetKey);
    if (fromIdx === -1 || toIdx === -1) return;
    const next = [...keys];
    const [moved] = next.splice(fromIdx, 1);
    next.splice(toIdx, 0, moved);
    onConfigChange({columnOrder: next});
    setDragColKey(null);
  };

  const commitCellEdit = async () => {
    if (!editingCell || !onUpdateCell) {
      setEditingCell(null);
      return;
    }
    const col = allColumns.find((c) => c.key === editingCell.key);
    const isNum = col?.format === 'currency' || col?.format === 'number' || col?.format === 'percent';
    const nextVal = isNum ? Number(editValue) : editValue;
    if (isNum && !Number.isFinite(nextVal)) {
      setEditingCell(null);
      return;
    }
    await onUpdateCell(editingCell.rowId, editingCell.key, nextVal);
    setEditingCell(null);
    notify('Saved cell to Firestore');
  };

  const handleCopySelected = async () => {
    const targetRows =
      selectedIds.length > 0
        ? filteredAndSortedRows.filter((r) => selectedIds.includes(r.id))
        : filteredAndSortedRows;
    const header = visibleColumns.map((c) => c.label).join('\t');
    const body = targetRows
      .map((r) => visibleColumns.map((c) => String(r[c.key] ?? '')).join('\t'))
      .join('\n');
    await navigator.clipboard.writeText(`${header}\n${body}`);
    notify(`Copied ${targetRows.length} row(s) to clipboard`);
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !onImportRows) return;
    const parsed = await parseSpreadsheetFile(file);
    if (parsed.length > 0) {
      await onImportRows(parsed);
      notify(`Imported ${parsed.length} row(s) from ${file.name}`);
    }
    e.target.value = '';
  };

  const handleExportXlsx = () => {
    const exportData = filteredAndSortedRows.map((row) => {
      const obj: Record<string, unknown> = {};
      for (const col of visibleColumns) {
        obj[col.label] = row[col.key] ?? '';
      }
      return obj;
    });
    exportRowsToXlsx(`${cardId}-${new Date().toISOString().slice(0, 10)}.xlsx`, title, exportData);
    notify('Exported .XLSX');
  };

  const handleExportCsv = () => {
    const exportData = filteredAndSortedRows.map((row) => {
      const obj: Record<string, unknown> = {};
      for (const col of visibleColumns) {
        obj[col.label] = row[col.key] ?? '';
      }
      return obj;
    });
    exportRowsToCsv(`${cardId}-${new Date().toISOString().slice(0, 10)}.csv`, exportData);
    notify('Exported .CSV');
  };

  const regionTag =
    accentRegion === 'FR' ? 'France · EUR' : accentRegion === 'BD' ? 'Bangladesh · BDT' : null;

  return (
    <section className="rounded-2xl border border-slate-200/90 bg-white/85 p-5 shadow-xs backdrop-blur-md transition-colors dark:border-slate-800 dark:bg-slate-900/80">
      {/* Header Row */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200/70 pb-4 dark:border-slate-800">
        <div className="min-w-0">
          <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
            {regionTag && (
              <>
                <span className="font-medium">{regionTag}</span>
                <span aria-hidden="true">·</span>
              </>
            )}
            <span className="tabular-nums">{filteredAndSortedRows.length} items</span>
          </div>
          <h3 className="mt-0.5 truncate font-display text-lg font-semibold text-slate-900 dark:text-slate-100">
            {title}
          </h3>
          {subtitle && (
            <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">{subtitle}</p>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* 5-Mode View Switcher */}
          <div className="flex items-center gap-0.5 rounded-lg border border-slate-200 bg-slate-100/80 p-0.5 dark:border-slate-700 dark:bg-slate-800/80">
            {VIEW_MODES.map((m) => {
              const active = viewMode === m.id;
              return (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => onConfigChange?.({viewMode: m.id})}
                  className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                    active
                      ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-900 dark:text-slate-100'
                      : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200'
                  }`}>
                  {m.icon}
                  <span className="hidden sm:inline">{m.label}</span>
                </button>
              );
            })}
          </div>

          <button
            type="button"
            onClick={handleExportXlsx}
            className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-xs font-medium text-emerald-800 transition-colors hover:bg-emerald-100 dark:border-emerald-800/60 dark:bg-emerald-950/60 dark:text-emerald-300 whitespace-nowrap shrink-0">
            <Download className="h-3.5 w-3.5" />
            <span>Export .XLSX</span>
          </button>

          {headerActions}

          {onAddNew && (
            <button
              type="button"
              onClick={onAddNew}
              className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-3 py-1.5 text-xs font-medium text-white transition-colors hover:bg-blue-700 whitespace-nowrap shrink-0">
              <Plus className="h-3.5 w-3.5" />
              <span>Add</span>
            </button>
          )}
        </div>
      </div>

      {/* Spreadsheet Toolbar (active in Table / Excel / Detailed modes or when searching) */}
      {(viewMode === 'excel' || viewMode === 'table' || viewMode === 'detailed') && (
        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200/80 bg-slate-50/70 px-3 py-2 dark:border-slate-800 dark:bg-slate-950/50">
          <div className="flex flex-wrap items-center gap-2">
            <div className="relative">
              <Search className="pointer-events-none absolute top-1/2 left-2.5 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Filter rows..."
                className="h-8 w-44 rounded-lg border border-slate-200 bg-white pr-2.5 pl-8 text-xs text-slate-800 focus:border-blue-500 focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
              />
            </div>

            <div className="relative">
              <button
                type="button"
                onClick={() => setShowColMenu((v) => !v)}
                className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 whitespace-nowrap shrink-0">
                <Columns3 className="h-3.5 w-3.5" />
                <span>Columns</span>
              </button>

              {showColMenu && (
                <div className="absolute left-0 top-10 z-30 w-64 rounded-xl border border-slate-200 bg-white p-3 shadow-lg dark:border-slate-700 dark:bg-slate-900">
                  <div className="text-xs font-semibold text-slate-700 dark:text-slate-200">
                    Visible Columns
                  </div>
                  <div className="mt-2 max-h-44 space-y-1.5 overflow-y-auto">
                    {allColumns.map((col) => {
                      const isHidden = hiddenKeys.has(col.key);
                      return (
                        <label
                          key={col.key}
                          className="flex cursor-pointer items-center justify-between text-xs text-slate-700 dark:text-slate-300">
                          <span>{col.label}</span>
                          <input
                            type="checkbox"
                            checked={!isHidden}
                            onChange={() => {
                              const next = new Set(hiddenKeys);
                              if (isHidden) next.delete(col.key);
                              else next.add(col.key);
                              onConfigChange?.({hiddenColumnKeys: Array.from(next)});
                            }}
                          />
                        </label>
                      );
                    })}
                  </div>
                  <div className="mt-3 border-t border-slate-200 pt-2.5 dark:border-slate-800">
                    <div className="text-xs font-medium text-slate-600 dark:text-slate-400">
                      Add Custom Column
                    </div>
                    <div className="mt-1.5 flex gap-1.5">
                      <input
                        type="text"
                        value={newColName}
                        onChange={(e) => setNewColName(e.target.value)}
                        placeholder="Column name"
                        className="w-full rounded-md border border-slate-200 px-2 py-1 text-xs dark:border-slate-700 dark:bg-slate-800"
                      />
                      <select
                        value={newColFormat}
                        onChange={(e) =>
                          setNewColFormat(e.target.value as CustomColumnDef['format'])
                        }
                        className="rounded-md border border-slate-200 px-1.5 py-1 text-xs dark:border-slate-700 dark:bg-slate-800">
                        <option value="text">Text</option>
                        <option value="number">Num</option>
                        <option value="currency">Curr</option>
                        <option value="date">Date</option>
                      </select>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        if (!newColName.trim()) return;
                        const key = newColName
                          .trim()
                          .toLowerCase()
                          .replace(/[^a-z0-9]+/g, '_');
                        const nextCustom: CustomColumnDef[] = [
                          ...(config?.customColumns ?? []),
                          {key, label: newColName.trim(), format: newColFormat},
                        ];
                        onConfigChange?.({customColumns: nextCustom});
                        setNewColName('');
                        notify('Custom column added');
                      }}
                      className="mt-2 w-full rounded-md bg-slate-900 py-1 text-xs font-medium text-white dark:bg-slate-100 dark:text-slate-900">
                      Add Column
                    </button>
                  </div>
                </div>
              )}
            </div>

            {viewMode === 'excel' && (
              <>
                <select
                  value={config?.currencyFormat ?? 'symbol'}
                  onChange={(e) =>
                    onConfigChange?.({currencyFormat: e.target.value as 'symbol' | 'iso'})
                  }
                  aria-label="Currency format"
                  className="h-8 rounded-lg border border-slate-200 bg-white px-2 text-xs text-slate-700 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200">
                  <option value="symbol">€ / ৳ Symbol</option>
                  <option value="iso">EUR / BDT Code</option>
                </select>
                <select
                  value={config?.dateFormat ?? 'YYYY-MM-DD'}
                  onChange={(e) =>
                    onConfigChange?.({
                      dateFormat: e.target.value as 'YYYY-MM-DD' | 'DD/MM/YYYY',
                    })
                  }
                  aria-label="Date format"
                  className="h-8 rounded-lg border border-slate-200 bg-white px-2 text-xs text-slate-700 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200">
                  <option value="YYYY-MM-DD">YYYY-MM-DD</option>
                  <option value="DD/MM/YYYY">DD/MM/YYYY</option>
                </select>
              </>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            {onImportRows && (
              <>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".xlsx,.xls,.csv"
                  onChange={handleFileUpload}
                  className="hidden"
                />
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="inline-flex h-8 items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 whitespace-nowrap shrink-0">
                  <Upload className="h-3.5 w-3.5" />
                  <span>Import</span>
                </button>
              </>
            )}
            <button
              type="button"
              onClick={handleExportCsv}
              className="inline-flex h-8 items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 whitespace-nowrap shrink-0">
              <span>.CSV</span>
            </button>
            <button
              type="button"
              onClick={handleCopySelected}
              className="inline-flex h-8 items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 whitespace-nowrap shrink-0">
              <Copy className="h-3.5 w-3.5" />
              <span>Copy</span>
            </button>
            <button
              type="button"
              onClick={() => window.print()}
              aria-label="Print sheet"
              className="inline-flex h-8 items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 whitespace-nowrap shrink-0">
              <Printer className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      )}

      {/* Bulk Selection Bar */}
      {selectedIds.length > 0 && (
        <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 rounded-lg border border-blue-200 bg-blue-50 px-3 py-2 text-xs dark:border-blue-800 dark:bg-blue-950/60">
          <span className="font-medium text-blue-900 dark:text-blue-200 tabular-nums">
            {selectedIds.length} row(s) selected
          </span>
          <div className="flex flex-wrap items-center gap-2">
            {onBulkUpdate && (
              <div className="flex items-center gap-1">
                <input
                  type="text"
                  value={bulkCategory}
                  onChange={(e) => setBulkCategory(e.target.value)}
                  placeholder="Set category..."
                  className="h-7 w-32 rounded border border-blue-200 bg-white px-2 text-xs dark:border-blue-700 dark:bg-slate-900"
                />
                <button
                  type="button"
                  onClick={async () => {
                    if (!bulkCategory.trim()) return;
                    await onBulkUpdate(selectedIds, {category: bulkCategory.trim()});
                    setBulkCategory('');
                    setSelectedIds([]);
                    notify('Bulk updated category');
                  }}
                  className="h-7 rounded bg-blue-600 px-2.5 font-medium text-white hover:bg-blue-700">
                  Apply
                </button>
              </div>
            )}
            {onBulkDelete && (
              <button
                type="button"
                onClick={async () => {
                  await onBulkDelete(selectedIds);
                  setSelectedIds([]);
                  notify('Deleted selected rows');
                }}
                className="inline-flex h-7 items-center gap-1 rounded bg-rose-600 px-2.5 font-medium text-white hover:bg-rose-700">
                <Trash2 className="h-3 w-3" />
                <span>Delete</span>
              </button>
            )}
          </div>
        </div>
      )}

      {statusNotice && (
        <div className="mt-2 flex items-center gap-1.5 text-xs font-medium text-emerald-700 dark:text-emerald-400">
          <Check className="h-3.5 w-3.5" />
          <span>{statusNotice}</span>
        </div>
      )}

      {/* Empty State */}
      {filteredAndSortedRows.length === 0 ? (
        <div className="mt-4 rounded-xl border border-dashed border-slate-200 py-10 text-center dark:border-slate-800">
          <p className="text-sm font-medium text-slate-700 dark:text-slate-300">
            No records in {title}
          </p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            Add an entry or import an .xlsx / .csv sheet to sync with your Android APK.
          </p>
          <div className="mt-4 flex items-center justify-center gap-2">
            {onAddNew && (
              <button
                type="button"
                onClick={onAddNew}
                className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-3.5 py-2 text-xs font-medium text-white hover:bg-slate-800 dark:bg-slate-100 dark:text-slate-900">
                <Plus className="h-3.5 w-3.5" />
                <span>Add First Entry</span>
              </button>
            )}
          </div>
        </div>
      ) : viewMode === 'card' ? (
        <div className="mt-4 grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-3">
          {filteredAndSortedRows.slice(0, 18).map((row) =>
            renderCardItem ? (
              <React.Fragment key={row.id}>{renderCardItem(row)}</React.Fragment>
            ) : (
              <div
                key={row.id}
                className="rounded-xl border border-slate-200/80 bg-slate-50/60 p-3.5 dark:border-slate-800 dark:bg-slate-950/40">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="truncate text-sm font-semibold text-slate-900 dark:text-slate-100">
                      {String(row[visibleColumns[0]?.key] ?? row.id)}
                    </div>
                    <div className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                      {visibleColumns
                        .slice(1, 3)
                        .map((c) => formatCellDisplay(row, c))
                        .join(' · ')}
                    </div>
                  </div>
                  {visibleColumns.find((c) => c.format === 'currency') && (
                    <div className="font-mono text-sm font-semibold text-slate-900 tabular-nums dark:text-slate-100">
                      {formatCellDisplay(
                        row,
                        visibleColumns.find((c) => c.format === 'currency')!,
                      )}
                    </div>
                  )}
                </div>
              </div>
            ),
          )}
        </div>
      ) : viewMode === 'compact' ? (
        <div className="mt-3 divide-y divide-slate-100 dark:divide-slate-800">
          {filteredAndSortedRows.map((row) => {
            const currCol = visibleColumns.find((c) => c.format === 'currency');
            return (
              <div
                key={row.id}
                className="flex items-center justify-between gap-4 py-2 text-xs hover:bg-slate-50/70 dark:hover:bg-slate-800/40">
                <div className="flex min-w-0 items-center gap-3">
                  <span className="truncate font-medium text-slate-800 dark:text-slate-200">
                    {String(row[visibleColumns[0]?.key] ?? '')}
                  </span>
                  <span className="text-slate-400">
                    {visibleColumns[1] ? formatCellDisplay(row, visibleColumns[1]) : ''}
                  </span>
                </div>
                {currCol && (
                  <span className="font-mono font-semibold text-slate-900 tabular-nums dark:text-slate-100">
                    {formatCellDisplay(row, currCol)}
                  </span>
                )}
              </div>
            );
          })}
        </div>
      ) : (
        /* Table, Excel, & Detailed Grid View */
        <div className="mt-3 overflow-x-auto rounded-xl border border-slate-200 dark:border-slate-800">
          <div className="max-h-[440px] overflow-y-auto">
            <table className="w-full border-collapse text-left text-xs">
              <thead className="sticky top-0 z-10 bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                <tr>
                  {viewMode === 'excel' && (
                    <th className="w-9 border-b border-r border-slate-200 px-2.5 py-2 text-center dark:border-slate-700">
                      <input
                        type="checkbox"
                        aria-label="Select all rows"
                        checked={
                          selectedIds.length > 0 &&
                          selectedIds.length === filteredAndSortedRows.length
                        }
                        onChange={(e) =>
                          setSelectedIds(
                            e.target.checked ? filteredAndSortedRows.map((r) => r.id) : [],
                          )
                        }
                      />
                    </th>
                  )}
                  {viewMode === 'excel' && (
                    <th className="w-10 border-b border-r border-slate-200 px-2 py-2 text-center font-mono text-[11px] text-slate-400 dark:border-slate-700">
                      #
                    </th>
                  )}
                  {visibleColumns.map((col) => {
                    const width = colWidths[col.key];
                    const isSorted = config?.sortBy === col.key;
                    return (
                      <th
                        key={col.key}
                        draggable={viewMode === 'excel'}
                        onDragStart={() => setDragColKey(col.key)}
                        onDragOver={(e) => e.preventDefault()}
                        onDrop={() => handleDropColumn(col.key)}
                        style={width ? {width: `${width}px`, minWidth: `${width}px`} : undefined}
                        className={`relative select-none border-b border-r border-slate-200 px-3 py-2 font-semibold dark:border-slate-700 ${
                          col.align === 'right' ? 'text-right' : 'text-left'
                        }`}>
                        <div className="flex items-center justify-between gap-1.5">
                          <button
                            type="button"
                            onClick={() => handleSortToggle(col.key)}
                            className="inline-flex items-center gap-1 truncate hover:text-slate-900 dark:hover:text-white">
                            {viewMode === 'excel' && (
                              <GripVertical className="h-3 w-3 shrink-0 text-slate-400" />
                            )}
                            <span className="truncate">{col.label}</span>
                            {isSorted &&
                              (config?.sortDir === 'desc' ? (
                                <ArrowDown className="h-3 w-3 shrink-0 text-blue-600" />
                              ) : (
                                <ArrowUp className="h-3 w-3 shrink-0 text-blue-600" />
                              ))}
                          </button>
                        </div>
                        {viewMode === 'excel' && (
                          <div
                            onMouseDown={(e) => startResize(col.key, e.clientX)}
                            className="absolute top-0 right-0 h-full w-1.5 cursor-col-resize hover:bg-blue-500/40"
                          />
                        )}
                      </th>
                    );
                  })}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200/80 bg-white dark:divide-slate-800 dark:bg-slate-900">
                {filteredAndSortedRows.map((row, idx) => {
                  const highlightThreshold = config?.highlightThreshold;
                  const primaryNumCol = visibleColumns.find((c) => c.format === 'currency');
                  const isHighlighted =
                    highlightThreshold !== undefined &&
                    primaryNumCol &&
                    Number(row[primaryNumCol.key] ?? 0) >= highlightThreshold;

                  return (
                    <tr
                      key={row.id}
                      className={`transition-colors hover:bg-blue-50/40 dark:hover:bg-slate-800/60 ${
                        isHighlighted ? 'bg-amber-50/70 dark:bg-amber-950/30' : ''
                      }`}>
                      {viewMode === 'excel' && (
                        <td className="border-r border-slate-200 px-2.5 py-2 text-center dark:border-slate-800">
                          <input
                            type="checkbox"
                            checked={selectedIds.includes(row.id)}
                            onChange={(e) =>
                              setSelectedIds((prev) =>
                                e.target.checked
                                  ? [...prev, row.id]
                                  : prev.filter((id) => id !== row.id),
                              )
                            }
                          />
                        </td>
                      )}
                      {viewMode === 'excel' && (
                        <td className="border-r border-slate-200 bg-slate-50/80 px-2 py-2 text-center font-mono text-[11px] text-slate-400 tabular-nums dark:border-slate-800 dark:bg-slate-950/60">
                          {idx + 1}
                        </td>
                      )}
                      {visibleColumns.map((col) => {
                        const isEditing =
                          editingCell?.rowId === row.id && editingCell?.key === col.key;
                        return (
                          <td
                            key={col.key}
                            onClick={() => {
                              if (viewMode === 'excel' && col.editable !== false && onUpdateCell) {
                                setEditingCell({rowId: row.id, key: col.key});
                                setEditValue(String(row[col.key] ?? ''));
                              }
                            }}
                            className={`border-r border-slate-100 px-3 py-2 dark:border-slate-800/80 ${
                              col.align === 'right'
                                ? 'text-right font-mono tabular-nums'
                                : 'text-left'
                            } ${
                              viewMode === 'excel' && col.editable !== false && onUpdateCell
                                ? 'cursor-cell hover:bg-blue-50/60 dark:hover:bg-blue-950/30'
                                : ''
                            }`}>
                            {isEditing ? (
                              <input
                                autoFocus
                                type={
                                  col.format === 'currency' ||
                                  col.format === 'number' ||
                                  col.format === 'percent'
                                    ? 'number'
                                    : 'text'
                                }
                                value={editValue}
                                onChange={(e) => setEditValue(e.target.value)}
                                onBlur={commitCellEdit}
                                onKeyDown={(e) => {
                                  if (e.key === 'Enter') commitCellEdit();
                                  if (e.key === 'Escape') setEditingCell(null);
                                }}
                                className="w-full rounded border border-blue-500 bg-white px-1.5 py-0.5 text-xs text-slate-900 focus:outline-none dark:bg-slate-950 dark:text-slate-100"
                              />
                            ) : (
                              <span className="text-slate-800 dark:text-slate-200">
                                {formatCellDisplay(row, col)}
                              </span>
                            )}
                          </td>
                        );
                      })}
                    </tr>
                  );
                })}
              </tbody>
              {viewMode === 'excel' && Object.keys(numericTotals).length > 0 && (
                <tfoot className="sticky bottom-0 bg-slate-100 font-mono text-xs font-semibold text-slate-800 dark:bg-slate-800 dark:text-slate-100">
                  <tr>
                    <td className="border-t border-r border-slate-200 px-2 py-2 dark:border-slate-700" />
                    <td className="border-t border-r border-slate-200 px-2 py-2 text-center text-[10px] text-slate-500 dark:border-slate-700">
                      SUM
                    </td>
                    {visibleColumns.map((col, idx) => {
                      const stat = numericTotals[col.key];
                      if (!stat) {
                        return (
                          <td
                            key={col.key}
                            className="border-t border-r border-slate-200 px-3 py-2 text-xs text-slate-500 dark:border-slate-700">
                            {idx === 0 ? `Σ (${filteredAndSortedRows.length} rows)` : ''}
                          </td>
                        );
                      }
                      const cur = col.defaultCurrency || 'EUR';
                      const formattedSum =
                        col.format === 'currency'
                          ? cur === 'BDT'
                            ? formatBdt(stat.sum, privacyBlur)
                            : formatEur(stat.sum, privacyBlur)
                          : stat.sum.toLocaleString();
                      const formattedAvg =
                        col.format === 'currency'
                          ? cur === 'BDT'
                            ? formatBdt(stat.avg, privacyBlur)
                            : formatEur(stat.avg, privacyBlur)
                          : stat.avg.toFixed(1);
                      return (
                        <td
                          key={col.key}
                          className="border-t border-r border-slate-200 px-3 py-2 text-right tabular-nums dark:border-slate-700">
                          <div>{formattedSum}</div>
                          <div className="text-[10px] font-normal text-slate-500 dark:text-slate-400">
                            AVG {formattedAvg}
                          </div>
                        </td>
                      );
                    })}
                  </tr>
                </tfoot>
              )}
            </table>
          </div>
        </div>
      )}
    </section>
  );
}
