'use client';

import { useState, useCallback } from 'react';
import { Plus, X, Play, ChevronDown, Loader2 } from 'lucide-react';
import { cn } from '@/lib/utils';
import { scannerAPI, ScanCondition, ScanResult } from '@/lib/api';

const INDICATORS = [
  'Close', 'Open', 'High', 'Low',
  'EMA20', 'EMA50', 'EMA200',
  'RSI', 'MACD', 'Volume',
  'Delivery%', 'ATR', 'OBV',
  'BB_Upper', 'BB_Lower',
];

const OPERATORS = [
  'Above', 'Below',
  'Crosses Above', 'Crosses Below',
  'Greater Than', 'Less Than',
  'Equals',
];

const PRESETS = [
  { name: 'ema_breakout', label: 'EMA Breakout', color: 'bg-violet-500/20 text-violet-400 border-violet-500/30' },
  { name: 'rsi_oversold', label: 'RSI Oversold', color: 'bg-emerald-500/20 text-emerald-400 border-emerald-500/30' },
  { name: 'volume_surge', label: 'Volume Surge', color: 'bg-cyan-500/20 text-cyan-400 border-cyan-500/30' },
  { name: 'delivery_spike', label: 'Delivery Spike', color: 'bg-amber-500/20 text-amber-400 border-amber-500/30' },
  { name: '52w_high', label: '52W High', color: 'bg-blue-500/20 text-blue-400 border-blue-500/30' },
  { name: 'golden_cross', label: 'Golden Cross', color: 'bg-yellow-500/20 text-yellow-400 border-yellow-500/30' },
  { name: 'macd_bullish', label: 'MACD Bullish', color: 'bg-green-500/20 text-green-400 border-green-500/30' },
  { name: 'swing_buy', label: 'Swing Buy', color: 'bg-pink-500/20 text-pink-400 border-pink-500/30' },
  { name: 'large_cap', label: 'Large Cap', color: 'bg-indigo-500/20 text-indigo-400 border-indigo-500/30' },
  { name: 'momentum', label: 'Momentum', color: 'bg-orange-500/20 text-orange-400 border-orange-500/30' },
];

interface ScannerBuilderProps {
  onResults: (results: ScanResult[], ms: number) => void;
  onLoading: (loading: boolean) => void;
}

export function ScannerBuilder({ onResults, onLoading }: ScannerBuilderProps) {
  const [conditions, setConditions] = useState<ScanCondition[]>([]);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState<{ indicator: string; operator: string; value: string }>({
    indicator: 'RSI',
    operator: 'Below',
    value: '30',
  });
  const [isRunning, setIsRunning] = useState(false);
  const [presetsOpen, setPresetsOpen] = useState(false);

  const addCondition = () => {
    if (!form.value) return;
    const newCondition: ScanCondition = {
      indicator: form.indicator,
      operator: form.operator,
      value: parseFloat(form.value) || form.value,
    };
    setConditions((prev) => [...prev, newCondition]);
    setShowForm(false);
  };

  const removeCondition = (index: number) => {
    setConditions((prev) => prev.filter((_, i) => i !== index));
  };

  const runScan = useCallback(async () => {
    if (conditions.length === 0) return;
    setIsRunning(true);
    onLoading(true);
    const t0 = Date.now();
    try {
      const results = await scannerAPI.runScan({ conditions });
      onResults(results, Date.now() - t0);
    } catch {
      onResults([], Date.now() - t0);
    } finally {
      setIsRunning(false);
      onLoading(false);
    }
  }, [conditions, onResults, onLoading]);

  const loadPreset = async (name: string) => {
    setPresetsOpen(false);
    setIsRunning(true);
    onLoading(true);
    const t0 = Date.now();
    try {
      const results = await scannerAPI.runPreset(name);
      onResults(results, Date.now() - t0);
    } catch {
      onResults([], Date.now() - t0);
    } finally {
      setIsRunning(false);
      onLoading(false);
    }
  };

  return (
    <div className="glass-card border border-white/5 p-5 space-y-5 h-full">
      <div className="flex items-center justify-between">
        <h2 className="text-sm font-semibold text-white">Scanner Builder</h2>
        <span className="text-xs text-zinc-500">{conditions.length} condition{conditions.length !== 1 ? 's' : ''}</span>
      </div>

      {/* Presets dropdown */}
      <div className="relative">
        <button
          onClick={() => setPresetsOpen(!presetsOpen)}
          className="w-full flex items-center justify-between px-3 py-2 rounded-lg bg-white/5 hover:bg-white/10 border border-white/10 text-sm text-zinc-300 transition-all"
        >
          <span>Load Preset</span>
          <ChevronDown className={cn('w-4 h-4 transition-transform', presetsOpen && 'rotate-180')} />
        </button>
        {presetsOpen && (
          <div className="absolute top-full left-0 right-0 mt-1 glass-card border border-white/10 z-20 overflow-hidden shadow-2xl shadow-black/50">
            {PRESETS.map((p) => (
              <button
                key={p.name}
                onClick={() => loadPreset(p.name)}
                className="w-full flex items-center gap-3 px-4 py-2.5 hover:bg-white/5 text-left text-sm text-zinc-300 transition-colors"
              >
                <span className={cn('w-2 h-2 rounded-full border', p.color.split(' ')[0], p.color.split(' ')[2])} />
                {p.label}
              </button>
            ))}
          </div>
        )}
        {presetsOpen && (
          <div className="fixed inset-0 z-10" onClick={() => setPresetsOpen(false)} />
        )}
      </div>

      {/* Conditions list */}
      <div className="space-y-2 min-h-[80px]">
        {conditions.length === 0 && !showForm && (
          <div className="flex flex-col items-center justify-center py-8 text-zinc-600 text-sm gap-2">
            <span>No conditions added</span>
            <span className="text-xs">Add conditions to build your screen</span>
          </div>
        )}
        {conditions.map((cond, i) => (
          <div
            key={i}
            className="flex items-center gap-2 px-3 py-2 rounded-lg bg-violet-500/10 border border-violet-500/20 animate-fade-in"
          >
            <span className="text-xs font-semibold text-violet-400">{cond.indicator}</span>
            <span className="text-xs text-zinc-400">{cond.operator}</span>
            <span className="num text-xs font-bold text-white">{cond.value}</span>
            <button
              onClick={() => removeCondition(i)}
              className="ml-auto text-zinc-600 hover:text-red-400 transition-colors"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        ))}
      </div>

      {/* Add condition form */}
      {showForm && (
        <div className="rounded-xl bg-white/5 border border-white/10 p-4 space-y-3 animate-slide-up">
          <p className="text-xs font-semibold text-zinc-400 uppercase tracking-wide">Add Condition</p>
          <div className="space-y-2">
            <select
              value={form.indicator}
              onChange={(e) => setForm((f) => ({ ...f, indicator: e.target.value }))}
              className="w-full bg-zinc-900 border border-white/10 rounded-lg px-3 py-2 text-sm text-white outline-none focus:border-violet-500/50"
            >
              {INDICATORS.map((ind) => (
                <option key={ind} value={ind}>{ind}</option>
              ))}
            </select>
            <select
              value={form.operator}
              onChange={(e) => setForm((f) => ({ ...f, operator: e.target.value }))}
              className="w-full bg-zinc-900 border border-white/10 rounded-lg px-3 py-2 text-sm text-white outline-none focus:border-violet-500/50"
            >
              {OPERATORS.map((op) => (
                <option key={op} value={op}>{op}</option>
              ))}
            </select>
            <input
              type="number"
              value={form.value}
              onChange={(e) => setForm((f) => ({ ...f, value: e.target.value }))}
              placeholder="Value"
              className="w-full bg-zinc-900 border border-white/10 rounded-lg px-3 py-2 text-sm text-white placeholder-zinc-500 outline-none focus:border-violet-500/50"
            />
          </div>
          <div className="flex gap-2">
            <button
              onClick={addCondition}
              className="flex-1 py-2 rounded-lg bg-violet-600 hover:bg-violet-500 text-white text-sm font-semibold transition-colors"
            >
              Add
            </button>
            <button
              onClick={() => setShowForm(false)}
              className="px-3 py-2 rounded-lg bg-white/5 hover:bg-white/10 text-zinc-400 text-sm transition-colors"
            >
              Cancel
            </button>
          </div>
        </div>
      )}

      {!showForm && (
        <button
          onClick={() => setShowForm(true)}
          className="w-full flex items-center justify-center gap-2 py-2 rounded-lg border border-dashed border-white/15 text-zinc-500 hover:text-zinc-300 hover:border-violet-500/30 text-sm transition-all"
        >
          <Plus className="w-4 h-4" />
          Add Condition
        </button>
      )}

      {/* Divider */}
      <div className="border-t border-white/5" />

      {/* Run button */}
      <button
        onClick={runScan}
        disabled={conditions.length === 0 || isRunning}
        className={cn(
          'w-full flex items-center justify-center gap-2 py-3 rounded-xl font-semibold text-sm transition-all',
          conditions.length > 0 && !isRunning
            ? 'bg-gradient-to-r from-violet-600 to-violet-500 hover:from-violet-500 hover:to-violet-400 text-white shadow-lg shadow-violet-500/20'
            : 'bg-zinc-800 text-zinc-600 cursor-not-allowed'
        )}
      >
        {isRunning ? (
          <Loader2 className="w-4 h-4 animate-spin" />
        ) : (
          <Play className="w-4 h-4" />
        )}
        {isRunning ? 'Scanning...' : 'Run Scanner'}
      </button>
    </div>
  );
}
