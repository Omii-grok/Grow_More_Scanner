'use client';
import { useEffect, useState } from 'react';
import { Search, ArrowUpDown, Filter } from 'lucide-react';

const API = 'http://localhost:8000';

export default function StocksPage() {
  const [stocks, setStocks] = useState<any[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [q, setQ] = useState('');
  const [sector, setSector] = useState('');
  const [sortBy, setSortBy] = useState('volume');
  const [loading, setLoading] = useState(true);

  const load = async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({
        page: String(page), page_size: '50',
        sort_by: sortBy, sort_dir: 'desc',
        ...(q && { q }), ...(sector && { sector }),
      });
      const res = await fetch(`${API}/api/stocks?${params}`);
      const data = await res.json();
      setStocks(data.items || []);
      setTotal(data.total || 0);
    } catch {}
    setLoading(false);
  };

  useEffect(() => { load(); }, [page, sortBy, sector]);
  useEffect(() => {
    const t = setTimeout(() => { setPage(1); load(); }, 400);
    return () => clearTimeout(t);
  }, [q]);

  const SECTORS = ['Financials', 'Technology', 'Consumer Goods', 'Energy', 'Pharma', 'Auto', 'Metals', 'Real Estate'];

  return (
    <div className="p-6 space-y-4 min-h-full">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold gradient-text">Stock Universe</h1>
          <p className="text-sm text-[rgb(var(--muted-foreground))] mt-0.5">{total} NSE stocks tracked</p>
        </div>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap gap-3">
        <div className="relative">
          <Search size={13} className="absolute left-3 top-1/2 -translate-y-1/2 text-[rgb(var(--muted-foreground))]" />
          <input value={q} onChange={e => setQ(e.target.value)} placeholder="Search symbol or name..."
            className="bg-[rgb(var(--card))] border border-[rgb(var(--border))] rounded-lg pl-8 pr-4 py-2 text-xs w-52 focus:outline-none focus:border-violet-500 transition-colors" />
        </div>
        <select value={sector} onChange={e => { setSector(e.target.value); setPage(1); }}
          className="bg-[rgb(var(--card))] border border-[rgb(var(--border))] rounded-lg px-3 py-2 text-xs focus:outline-none focus:border-violet-500 text-[rgb(var(--foreground))]">
          <option value="">All Sectors</option>
          {SECTORS.map(s => <option key={s} value={s}>{s}</option>)}
        </select>
        <select value={sortBy} onChange={e => setSortBy(e.target.value)}
          className="bg-[rgb(var(--card))] border border-[rgb(var(--border))] rounded-lg px-3 py-2 text-xs focus:outline-none focus:border-violet-500 text-[rgb(var(--foreground))]">
          <option value="volume">Sort: Volume</option>
          <option value="change_pct">Sort: Change%</option>
          <option value="close">Sort: Price</option>
          <option value="rsi_14">Sort: RSI</option>
          <option value="total_score">Sort: Swing Score</option>
          <option value="delivery_pct">Sort: Delivery%</option>
        </select>
      </div>

      {/* Table */}
      <div className="glass-card rounded-xl overflow-hidden">
        <table className="w-full text-xs">
          <thead>
            <tr className="border-b border-[rgb(var(--border))] bg-[rgba(255,255,255,0.02)]">
              <th className="text-left px-4 py-3 text-[rgb(var(--muted-foreground))] font-medium">Stock</th>
              <th className="text-right px-3 py-3 text-[rgb(var(--muted-foreground))] font-medium">Price</th>
              <th className="text-right px-3 py-3 text-[rgb(var(--muted-foreground))] font-medium">Chg%</th>
              <th className="text-right px-3 py-3 text-[rgb(var(--muted-foreground))] font-medium">Volume</th>
              <th className="text-right px-3 py-3 text-[rgb(var(--muted-foreground))] font-medium">RSI</th>
              <th className="text-right px-3 py-3 text-[rgb(var(--muted-foreground))] font-medium">EMA 20</th>
              <th className="text-right px-3 py-3 text-[rgb(var(--muted-foreground))] font-medium">Del%</th>
              <th className="text-right px-3 py-3 text-[rgb(var(--muted-foreground))] font-medium">Score</th>
              <th className="text-center px-3 py-3 text-[rgb(var(--muted-foreground))] font-medium">Signal</th>
            </tr>
          </thead>
          <tbody>
            {loading ? Array(10).fill(0).map((_, i) => (
              <tr key={i} className="border-b border-[rgb(var(--border))]">
                {Array(9).fill(0).map((_, j) => (
                  <td key={j} className="px-4 py-3"><div className="h-3 bg-[rgb(var(--border))] rounded animate-pulse" /></td>
                ))}
              </tr>
            )) : stocks.length === 0 ? (
              <tr><td colSpan={9} className="text-center py-16 text-[rgb(var(--muted-foreground))]">
                No stocks found. Run ETL pipeline to load market data.
              </td></tr>
            ) : stocks.map(s => (
              <tr key={s.symbol} className="border-b border-[rgb(var(--border))]/40 hover:bg-[rgba(255,255,255,0.02)] transition-colors cursor-pointer">
                <td className="px-4 py-3">
                  <div className="font-bold text-[rgb(var(--foreground))] hover:text-violet-400">{s.symbol}</div>
                  <div className="text-[10px] text-[rgb(var(--muted-foreground))] truncate max-w-[120px]">{s.name || s.sector}</div>
                </td>
                <td className="px-3 py-3 text-right num font-medium">₹{Number(s.close || 0).toFixed(2)}</td>
                <td className={`px-3 py-3 text-right num font-semibold ${Number(s.change_pct) >= 0 ? 'text-bull' : 'text-bear'}`}>
                  {Number(s.change_pct || 0) >= 0 ? '+' : ''}{Number(s.change_pct || 0).toFixed(2)}%
                </td>
                <td className="px-3 py-3 text-right num text-[rgb(var(--muted-foreground))]">
                  {s.volume ? (Number(s.volume) / 1e5).toFixed(1) + 'L' : '—'}
                </td>
                <td className={`px-3 py-3 text-right num font-medium ${Number(s.rsi_14) > 70 ? 'text-rose-400' : Number(s.rsi_14) < 30 ? 'text-emerald-400' : ''}`}>
                  {s.rsi_14 ? Number(s.rsi_14).toFixed(1) : '—'}
                </td>
                <td className="px-3 py-3 text-right num text-[rgb(var(--muted-foreground))]">
                  {s.ema_20 ? `₹${Number(s.ema_20).toFixed(2)}` : '—'}
                </td>
                <td className={`px-3 py-3 text-right num ${Number(s.delivery_pct) > 60 ? 'text-emerald-400 font-semibold' : ''}`}>
                  {s.delivery_pct ? `${Number(s.delivery_pct).toFixed(1)}%` : '—'}
                </td>
                <td className="px-3 py-3 text-right num font-bold text-violet-400">
                  {s.total_score ? Number(s.total_score).toFixed(0) : '—'}
                </td>
                <td className="px-3 py-3 text-center">
                  {s.signal ? (
                    <span className={`px-2 py-0.5 rounded-full text-[9px] font-bold ${
                      s.signal === 'STRONG BUY' ? 'bg-emerald-500/20 text-emerald-400' :
                      s.signal === 'BUY' ? 'bg-cyan-500/20 text-cyan-400' :
                      s.signal === 'WATCHLIST' ? 'bg-amber-500/20 text-amber-400' :
                      'bg-rose-500/20 text-rose-400'
                    }`}>{s.signal}</span>
                  ) : '—'}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Pagination */}
      {total > 50 && (
        <div className="flex items-center justify-between text-xs text-[rgb(var(--muted-foreground))]">
          <span>Showing {((page - 1) * 50) + 1}–{Math.min(page * 50, total)} of {total}</span>
          <div className="flex gap-2">
            <button onClick={() => setPage(p => Math.max(1, p - 1))} disabled={page === 1}
              className="px-3 py-1.5 border border-[rgb(var(--border))] rounded-lg hover:border-violet-500/50 disabled:opacity-30 transition-colors">
              Previous
            </button>
            <button onClick={() => setPage(p => p + 1)} disabled={page * 50 >= total}
              className="px-3 py-1.5 border border-[rgb(var(--border))] rounded-lg hover:border-violet-500/50 disabled:opacity-30 transition-colors">
              Next
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
