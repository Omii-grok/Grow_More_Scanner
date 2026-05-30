'use client';

import { useState, useMemo } from 'react';
import { useRouter } from 'next/navigation';
import { ArrowUpDown, ArrowUp, ArrowDown, Download, ChevronLeft, ChevronRight } from 'lucide-react';
import { ScanResult } from '@/lib/api';
import { cn, formatPercent, getSignalBadge } from '@/lib/utils';

interface ScannerResultsProps {
  results: ScanResult[];
  loading: boolean;
  scanTime?: number;
}

const PAGE_SIZE = 20;

function SkeletonRow() {
  return (
    <tr>
      {Array.from({ length: 9 }).map((_, i) => (
        <td key={i} className="px-4 py-3">
          <div className="h-4 rounded bg-zinc-800 animate-pulse" />
        </td>
      ))}
    </tr>
  );
}

export function ScannerResults({ results, loading, scanTime }: ScannerResultsProps) {
  const router = useRouter();
  const [sortKey, setSortKey] = useState<keyof ScanResult>('total_score');
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('desc');
  const [page, setPage] = useState(1);

  const sorted = useMemo(() => {
    return [...results].sort((a, b) => {
      const aVal = a[sortKey] as any;
      const bVal = b[sortKey] as any;
      if (typeof aVal === 'number' && typeof bVal === 'number') {
        return sortDir === 'asc' ? aVal - bVal : bVal - aVal;
      }
      return sortDir === 'asc'
        ? String(aVal ?? '').localeCompare(String(bVal ?? ''))
        : String(bVal ?? '').localeCompare(String(aVal ?? ''));
    });
  }, [results, sortKey, sortDir]);

  const totalPages = Math.max(1, Math.ceil(sorted.length / PAGE_SIZE));
  const paginated = sorted.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  const handleSort = (key: keyof ScanResult) => {
    if (sortKey === key) setSortDir(d => d === 'asc' ? 'desc' : 'asc');
    else { setSortKey(key); setSortDir('desc'); }
    setPage(1);
  };

  const exportCSV = () => {
    const headers = ['Symbol', 'Sector', 'Price', 'Change%', 'Volume', 'RSI', 'Delivery%', 'Score', 'Signal'];
    const rows = results.map(r =>
      [r.symbol, r.sector, r.close, r.change_pct, r.volume, r.rsi_14, r.delivery_pct, r.total_score, r.signal].join(',')
    );
    const csv = [headers.join(','), ...rows].join('\n');
    const blob = new Blob([csv], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `scan_${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const SortIcon = ({ col }: { col: keyof ScanResult }) => {
    if (sortKey !== col) return <ArrowUpDown className="w-3 h-3 opacity-30" />;
    return sortDir === 'asc' ? <ArrowUp className="w-3 h-3 text-violet-400" /> : <ArrowDown className="w-3 h-3 text-violet-400" />;
  };

  const Th = ({ col, label }: { col: keyof ScanResult; label: string }) => (
    <th className="px-4 py-3 text-left text-xs font-semibold text-zinc-500 uppercase tracking-wider cursor-pointer hover:text-zinc-300 transition-colors"
      onClick={() => handleSort(col)}>
      <div className="flex items-center gap-1">{label}<SortIcon col={col} /></div>
    </th>
  );

  return (
    <div className="glass-card border border-white/5 overflow-hidden flex flex-col h-full">
      <div className="flex items-center justify-between px-5 py-4 border-b border-white/5">
        <div>
          <h2 className="text-sm font-semibold text-white">Results</h2>
          {scanTime !== undefined && results.length > 0 && (
            <p className="text-xs text-zinc-500 mt-0.5">{results.length} stocks found in {scanTime}ms</p>
          )}
          {results.length === 0 && !loading && (
            <p className="text-xs text-zinc-600 mt-0.5">Run scanner to see results</p>
          )}
        </div>
        {results.length > 0 && (
          <button onClick={exportCSV}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/5 hover:bg-white/10 border border-white/10 text-zinc-400 hover:text-white text-xs font-medium transition-all">
            <Download className="w-3.5 h-3.5" /> Export CSV
          </button>
        )}
      </div>

      <div className="flex-1 overflow-auto">
        <table className="w-full min-w-[800px]">
          <thead className="sticky top-0 bg-zinc-900/90 backdrop-blur z-10">
            <tr>
              <Th col="symbol" label="Symbol" />
              <Th col="sector" label="Sector" />
              <Th col="close" label="Price" />
              <Th col="change_pct" label="Chg%" />
              <Th col="volume" label="Volume" />
              <Th col="rsi_14" label="RSI" />
              <Th col="delivery_pct" label="Del%" />
              <Th col="total_score" label="Score" />
              <Th col="signal" label="Signal" />
            </tr>
          </thead>
          <tbody className="divide-y divide-white/5">
            {loading
              ? Array.from({ length: 10 }).map((_, i) => <SkeletonRow key={i} />)
              : paginated.length === 0
              ? (
                <tr>
                  <td colSpan={9} className="px-4 py-16 text-center text-zinc-600 text-sm">
                    No results. Select a preset or build conditions and run the scanner.
                  </td>
                </tr>
              )
              : paginated.map(stock => (
                <tr key={stock.symbol}
                  className="hover:bg-white/5 cursor-pointer transition-colors group"
                  onClick={() => router.push(`/stocks/${stock.symbol}`)}>
                  <td className="px-4 py-3">
                    <span className="font-semibold text-white text-sm group-hover:text-violet-400 transition-colors">{stock.symbol}</span>
                    <p className="text-[11px] text-zinc-500">{stock.name}</p>
                  </td>
                  <td className="px-4 py-3"><span className="text-xs text-zinc-400">{stock.sector ?? '—'}</span></td>
                  <td className="px-4 py-3"><span className="num text-sm font-semibold text-white">₹{Number(stock.close ?? 0).toFixed(2)}</span></td>
                  <td className="px-4 py-3">
                    <span className={cn('num text-sm font-semibold', Number(stock.change_pct ?? 0) >= 0 ? 'text-emerald-400' : 'text-rose-400')}>
                      {formatPercent(Number(stock.change_pct ?? 0))}
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    <span className="num text-sm text-zinc-300">
                      {stock.volume ? (Number(stock.volume) / 1e5).toFixed(1) + 'L' : '—'}
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    <span className={cn('num text-sm font-semibold',
                      Number(stock.rsi_14) >= 70 ? 'text-red-400' : Number(stock.rsi_14) <= 30 ? 'text-emerald-400' : 'text-zinc-300')}>
                      {stock.rsi_14 ? Number(stock.rsi_14).toFixed(1) : '—'}
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    <span className="num text-sm text-zinc-300">
                      {stock.delivery_pct ? `${Number(stock.delivery_pct).toFixed(1)}%` : '—'}
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-2">
                      <div className="w-14 h-1.5 bg-zinc-800 rounded-full overflow-hidden">
                        <div className="h-full bg-violet-500 rounded-full" style={{ width: `${Math.min(100, Number(stock.total_score ?? 0))}%` }} />
                      </div>
                      <span className="num text-xs font-bold text-zinc-300">{stock.total_score ? Number(stock.total_score).toFixed(0) : '—'}</span>
                    </div>
                  </td>
                  <td className="px-4 py-3">
                    {stock.signal
                      ? <span className={cn('text-[10px] font-semibold px-2 py-0.5 rounded border', getSignalBadge(stock.signal ?? ''))}>{stock.signal}</span>
                      : <span className="text-zinc-600">—</span>}
                  </td>
                </tr>
              ))}
          </tbody>
        </table>
      </div>

      {results.length > PAGE_SIZE && (
        <div className="flex items-center justify-between px-5 py-3 border-t border-white/5">
          <span className="text-xs text-zinc-500">Page {page} of {totalPages} ({results.length} total)</span>
          <div className="flex gap-1">
            <button onClick={() => setPage(p => Math.max(1, p - 1))} disabled={page === 1}
              className="p-1.5 rounded-lg bg-white/5 hover:bg-white/10 disabled:opacity-30 transition-all">
              <ChevronLeft className="w-4 h-4 text-zinc-400" />
            </button>
            <button onClick={() => setPage(p => Math.min(totalPages, p + 1))} disabled={page === totalPages}
              className="p-1.5 rounded-lg bg-white/5 hover:bg-white/10 disabled:opacity-30 transition-all">
              <ChevronRight className="w-4 h-4 text-zinc-400" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
