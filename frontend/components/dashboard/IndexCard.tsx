'use client';

import { TrendingUp, TrendingDown } from 'lucide-react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  Tooltip,
} from 'recharts';
import { cn, formatPercent, getChangeColor } from '@/lib/utils';

interface IndexCardProps {
  name: string;
  value: number;
  change: number;
  changePercent: number;
  high: number;
  low: number;
  sparkline?: number[];
}

const DEFAULT_SPARKLINE = [
  24100, 24180, 24050, 24220, 24300, 24150, 24280, 24350,
];

export function IndexCard({
  name,
  value,
  change,
  changePercent,
  high,
  low,
  sparkline,
}: IndexCardProps) {
  const isPositive = changePercent >= 0;
  const chartData = (sparkline || DEFAULT_SPARKLINE).map((v, i) => ({
    i,
    v,
  }));
  const chartColor = isPositive ? '#10b981' : '#ef4444';

  return (
    <div
      className={cn(
        'glass-card p-4 relative overflow-hidden group hover:-translate-y-0.5 transition-all duration-200 cursor-default',
        'border',
        isPositive ? 'border-emerald-500/20' : 'border-red-500/20'
      )}
    >
      {/* Gradient glow */}
      <div
        className={cn(
          'absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity duration-300 pointer-events-none',
          isPositive
            ? 'bg-gradient-to-br from-emerald-500/5 to-transparent'
            : 'bg-gradient-to-br from-red-500/5 to-transparent'
        )}
      />

      {/* Header */}
      <div className="flex items-center justify-between mb-3">
        <span className="text-xs font-semibold text-zinc-400 uppercase tracking-wider">
          {name}
        </span>
        <span
          className={cn(
            'flex items-center gap-1 text-xs font-semibold px-2 py-0.5 rounded-full',
            isPositive
              ? 'bg-emerald-500/15 text-emerald-400'
              : 'bg-red-500/15 text-red-400'
          )}
        >
          {isPositive ? (
            <TrendingUp className="w-3 h-3" />
          ) : (
            <TrendingDown className="w-3 h-3" />
          )}
          {formatPercent(changePercent)}
        </span>
      </div>

      {/* Value */}
      <div className="mb-1">
        <span className="num text-2xl font-bold text-white">
          {value.toLocaleString('en-IN', {
            minimumFractionDigits: 2,
            maximumFractionDigits: 2,
          })}
        </span>
      </div>

      {/* Change */}
      <div className={cn('num text-sm font-medium mb-3', getChangeColor(change))}>
        {change >= 0 ? '+' : ''}
        {change.toLocaleString('en-IN', {
          minimumFractionDigits: 2,
          maximumFractionDigits: 2,
        })}
      </div>

      {/* Sparkline */}
      <div className="h-12 -mx-1 mb-3">
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={chartData} margin={{ top: 0, right: 0, bottom: 0, left: 0 }}>
            <defs>
              <linearGradient id={`grad-${name}`} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor={chartColor} stopOpacity={0.3} />
                <stop offset="100%" stopColor={chartColor} stopOpacity={0} />
              </linearGradient>
            </defs>
            <Area
              type="monotone"
              dataKey="v"
              stroke={chartColor}
              strokeWidth={1.5}
              fill={`url(#grad-${name})`}
              dot={false}
              activeDot={false}
            />
            <Tooltip content={() => null} />
          </AreaChart>
        </ResponsiveContainer>
      </div>

      {/* High / Low */}
      <div className="flex justify-between text-xs">
        <div>
          <span className="text-zinc-500">H </span>
          <span className="num text-zinc-300 font-medium">
            {high.toLocaleString('en-IN', { maximumFractionDigits: 2 })}
          </span>
        </div>
        <div>
          <span className="text-zinc-500">L </span>
          <span className="num text-zinc-300 font-medium">
            {low.toLocaleString('en-IN', { maximumFractionDigits: 2 })}
          </span>
        </div>
      </div>
    </div>
  );
}
