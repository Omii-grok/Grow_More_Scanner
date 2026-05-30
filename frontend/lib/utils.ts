import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

// ─── Tailwind class merger ────────────────────────────────────────────────────
export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

// ─── Number Formatting ────────────────────────────────────────────────────────
export function formatNumber(n: number, decimals = 2): string {
  if (isNaN(n) || n === null || n === undefined) return '—';
  return n.toLocaleString('en-IN', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  });
}

// ─── Currency Formatting (₹ with K/L/Cr suffix) ───────────────────────────────
export function formatCurrency(n: number): string {
  if (isNaN(n) || n === null || n === undefined) return '—';
  const abs = Math.abs(n);
  const sign = n < 0 ? '-' : '';
  if (abs >= 1e7) return `${sign}₹${(abs / 1e7).toFixed(2)}Cr`;
  if (abs >= 1e5) return `${sign}₹${(abs / 1e5).toFixed(2)}L`;
  if (abs >= 1e3) return `${sign}₹${(abs / 1e3).toFixed(2)}K`;
  return `${sign}₹${abs.toFixed(2)}`;
}

// ─── Percent Formatting ───────────────────────────────────────────────────────
export function formatPercent(n: number): string {
  if (isNaN(n) || n === null || n === undefined) return '—';
  const sign = n >= 0 ? '+' : '';
  return `${sign}${n.toFixed(2)}%`;
}

// ─── Change Color ─────────────────────────────────────────────────────────────
export function getChangeColor(n: number): string {
  if (n > 0) return 'text-bull';
  if (n < 0) return 'text-bear';
  return 'text-muted-foreground';
}

// ─── Signal Color (text) ──────────────────────────────────────────────────────
export function getSignalColor(signal: string): string {
  switch (signal?.toUpperCase()) {
    case 'STRONG BUY':
      return 'text-emerald-400';
    case 'BUY':
      return 'text-green-400';
    case 'WATCHLIST':
      return 'text-yellow-400';
    case 'AVOID':
    case 'SELL':
      return 'text-red-400';
    default:
      return 'text-muted-foreground';
  }
}

// ─── Signal Badge (background) ────────────────────────────────────────────────
export function getSignalBadge(signal: string): string {
  switch (signal?.toUpperCase()) {
    case 'STRONG BUY':
      return 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30';
    case 'BUY':
      return 'bg-green-500/20 text-green-400 border border-green-500/30';
    case 'WATCHLIST':
      return 'bg-yellow-500/20 text-yellow-400 border border-yellow-500/30';
    case 'AVOID':
    case 'SELL':
      return 'bg-red-500/20 text-red-400 border border-red-500/30';
    default:
      return 'bg-zinc-700/50 text-zinc-400 border border-zinc-600/30';
  }
}

// ─── Volume Formatting ────────────────────────────────────────────────────────
export function formatVolume(n: number): string {
  if (isNaN(n) || n === null || n === undefined) return '—';
  if (n >= 1e9) return `${(n / 1e9).toFixed(2)}B`;
  if (n >= 1e6) return `${(n / 1e6).toFixed(2)}M`;
  if (n >= 1e3) return `${(n / 1e3).toFixed(1)}K`;
  return n.toString();
}

// ─── Relative Time ────────────────────────────────────────────────────────────
export function getRelativeTime(date: string): string {
  const now = new Date();
  const then = new Date(date);
  const diffMs = now.getTime() - then.getTime();
  const diffSecs = Math.floor(diffMs / 1000);
  const diffMins = Math.floor(diffSecs / 60);
  const diffHours = Math.floor(diffMins / 60);
  const diffDays = Math.floor(diffHours / 24);

  if (diffSecs < 10) return 'just now';
  if (diffSecs < 60) return `${diffSecs}s ago`;
  if (diffMins < 60) return `${diffMins} min ago`;
  if (diffHours < 24) return `${diffHours} hour${diffHours > 1 ? 's' : ''} ago`;
  if (diffDays < 7) return `${diffDays} day${diffDays > 1 ? 's' : ''} ago`;
  return then.toLocaleDateString('en-IN', { day: '2-digit', month: 'short' });
}

// ─── Market Status (IST: 9:15 AM – 3:30 PM weekdays) ─────────────────────────
export function getMarketStatus(): { status: 'open' | 'closed' | 'pre-open'; label: string } {
  const now = new Date(
    new Date().toLocaleString('en-US', { timeZone: 'Asia/Kolkata' })
  );
  const day = now.getDay(); // 0=Sun, 6=Sat
  const hours = now.getHours();
  const minutes = now.getMinutes();
  const totalMinutes = hours * 60 + minutes;

  if (day === 0 || day === 6) {
    return { status: 'closed', label: 'Market Closed' };
  }
  if (totalMinutes >= 555 && totalMinutes < 570) {
    return { status: 'pre-open', label: 'Pre-Open' };
  }
  if (totalMinutes >= 570 && totalMinutes < 930) {
    return { status: 'open', label: 'Market Open' };
  }
  return { status: 'closed', label: 'Market Closed' };
}

// ─── IST Clock ────────────────────────────────────────────────────────────────
export function getISTTime(): string {
  return new Date().toLocaleTimeString('en-IN', {
    timeZone: 'Asia/Kolkata',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: true,
  });
}

// ─── EMA Status color ─────────────────────────────────────────────────────────
export function getEMAStatusColor(status: 'ABOVE' | 'BELOW'): string {
  return status === 'ABOVE'
    ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30'
    : 'bg-red-500/20 text-red-400 border border-red-500/30';
}

// ─── RSI Zone ─────────────────────────────────────────────────────────────────
export function getRSIZone(rsi: number): { label: string; color: string } {
  if (rsi >= 70) return { label: 'Overbought', color: 'text-red-400' };
  if (rsi <= 30) return { label: 'Oversold', color: 'text-emerald-400' };
  return { label: 'Neutral', color: 'text-yellow-400' };
}
