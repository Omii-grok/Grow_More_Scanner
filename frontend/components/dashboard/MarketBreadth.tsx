'use client';

import { TrendingUp, TrendingDown, Minus } from 'lucide-react';

interface MarketBreadthProps {
  advances: number;
  declines: number;
  unchanged: number;
}

export function MarketBreadth({ advances, declines, unchanged }: MarketBreadthProps) {
  const total = advances + declines + unchanged || 1;
  const advPct = (advances / total) * 100;
  const decPct = (declines / total) * 100;
  const unchPct = (unchanged / total) * 100;

  const sentiment =
    advPct > 55
      ? { label: 'Bullish', color: 'text-emerald-400' }
      : decPct > 55
      ? { label: 'Bearish', color: 'text-red-400' }
      : { label: 'Neutral', color: 'text-yellow-400' };

  return (
    <div className="glass-card p-5 border border-white/5">
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-sm font-semibold text-white">Market Breadth</h3>
        <span className={`text-xs font-bold uppercase tracking-wide ${sentiment.color}`}>
          {sentiment.label}
        </span>
      </div>

      {/* Combined progress bar */}
      <div className="flex h-2.5 rounded-full overflow-hidden mb-4 gap-0.5">
        <div
          className="bg-emerald-500 rounded-l-full transition-all duration-700"
          style={{ width: `${advPct}%` }}
        />
        <div
          className="bg-yellow-500 transition-all duration-700"
          style={{ width: `${unchPct}%` }}
        />
        <div
          className="bg-red-500 rounded-r-full transition-all duration-700"
          style={{ width: `${decPct}%` }}
        />
      </div>

      {/* Stats row */}
      <div className="grid grid-cols-3 gap-4">
        <div className="flex flex-col items-center gap-1">
          <div className="flex items-center gap-1">
            <TrendingUp className="w-3.5 h-3.5 text-emerald-400" />
            <span className="num text-lg font-bold text-emerald-400">
              {advances.toLocaleString('en-IN')}
            </span>
          </div>
          <span className="text-[11px] text-zinc-500">Advances</span>
          <span className="num text-xs text-zinc-400">{advPct.toFixed(1)}%</span>
        </div>

        <div className="flex flex-col items-center gap-1">
          <div className="flex items-center gap-1">
            <Minus className="w-3.5 h-3.5 text-yellow-400" />
            <span className="num text-lg font-bold text-yellow-400">
              {unchanged.toLocaleString('en-IN')}
            </span>
          </div>
          <span className="text-[11px] text-zinc-500">Unchanged</span>
          <span className="num text-xs text-zinc-400">{unchPct.toFixed(1)}%</span>
        </div>

        <div className="flex flex-col items-center gap-1">
          <div className="flex items-center gap-1">
            <TrendingDown className="w-3.5 h-3.5 text-red-400" />
            <span className="num text-lg font-bold text-red-400">
              {declines.toLocaleString('en-IN')}
            </span>
          </div>
          <span className="text-[11px] text-zinc-500">Declines</span>
          <span className="num text-xs text-zinc-400">{decPct.toFixed(1)}%</span>
        </div>
      </div>

      {/* A/D Ratio */}
      <div className="mt-4 pt-4 border-t border-white/5 flex justify-between items-center">
        <span className="text-xs text-zinc-500">A/D Ratio</span>
        <span className={`num text-sm font-bold ${sentiment.color}`}>
          {declines > 0 ? (advances / declines).toFixed(2) : '∞'}
        </span>
      </div>
    </div>
  );
}
