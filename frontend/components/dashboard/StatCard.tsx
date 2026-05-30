'use client';

import { useEffect, useState } from 'react';
import { TrendingUp, TrendingDown, Minus } from 'lucide-react';
import { cn } from '@/lib/utils';

interface StatCardProps {
  title: string;
  value: number | string;
  subtitle?: string;
  icon: React.ElementType;
  color?: 'violet' | 'emerald' | 'cyan' | 'amber' | 'red' | 'blue';
  trend?: 'up' | 'down' | 'neutral';
  suffix?: string;
  prefix?: string;
}

const colorMap = {
  violet: {
    icon: 'bg-violet-500/15 text-violet-400',
    glow: 'group-hover:shadow-violet-500/10',
    border: 'hover:border-violet-500/20',
  },
  emerald: {
    icon: 'bg-emerald-500/15 text-emerald-400',
    glow: 'group-hover:shadow-emerald-500/10',
    border: 'hover:border-emerald-500/20',
  },
  cyan: {
    icon: 'bg-cyan-500/15 text-cyan-400',
    glow: 'group-hover:shadow-cyan-500/10',
    border: 'hover:border-cyan-500/20',
  },
  amber: {
    icon: 'bg-amber-500/15 text-amber-400',
    glow: 'group-hover:shadow-amber-500/10',
    border: 'hover:border-amber-500/20',
  },
  red: {
    icon: 'bg-red-500/15 text-red-400',
    glow: 'group-hover:shadow-red-500/10',
    border: 'hover:border-red-500/20',
  },
  blue: {
    icon: 'bg-blue-500/15 text-blue-400',
    glow: 'group-hover:shadow-blue-500/10',
    border: 'hover:border-blue-500/20',
  },
};

function AnimatedCounter({ target }: { target: number }) {
  const [display, setDisplay] = useState(0);

  useEffect(() => {
    let start = 0;
    const duration = 800;
    const step = target / (duration / 16);
    const timer = setInterval(() => {
      start += step;
      if (start >= target) {
        setDisplay(target);
        clearInterval(timer);
      } else {
        setDisplay(Math.floor(start));
      }
    }, 16);
    return () => clearInterval(timer);
  }, [target]);

  return <>{display.toLocaleString('en-IN')}</>;
}

export function StatCard({
  title,
  value,
  subtitle,
  icon: Icon,
  color = 'violet',
  trend = 'neutral',
  suffix,
  prefix,
}: StatCardProps) {
  const colors = colorMap[color];

  const TrendIcon =
    trend === 'up'
      ? TrendingUp
      : trend === 'down'
      ? TrendingDown
      : Minus;

  const trendColor =
    trend === 'up'
      ? 'text-emerald-400'
      : trend === 'down'
      ? 'text-red-400'
      : 'text-zinc-500';

  return (
    <div
      className={cn(
        'glass-card p-4 group cursor-default transition-all duration-200 hover:-translate-y-0.5 hover:shadow-lg border border-white/5',
        colors.border,
        colors.glow
      )}
    >
      <div className="flex items-start justify-between mb-3">
        <div className={cn('w-9 h-9 rounded-lg flex items-center justify-center', colors.icon)}>
          <Icon className="w-4 h-4" />
        </div>
        <TrendIcon className={cn('w-4 h-4 mt-0.5', trendColor)} />
      </div>

      <div className="mb-0.5">
        <span className="num text-2xl font-bold text-white">
          {prefix}
          {typeof value === 'number' ? (
            <AnimatedCounter target={value} />
          ) : (
            value
          )}
          {suffix}
        </span>
      </div>

      <p className="text-xs font-medium text-zinc-400 mb-0.5">{title}</p>
      {subtitle && <p className="text-[11px] text-zinc-600">{subtitle}</p>}
    </div>
  );
}
