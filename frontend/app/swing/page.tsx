'use client';
import { useEffect, useState } from 'react';
import { Zap, TrendingUp, TrendingDown, Search, Filter } from 'lucide-react';

const API = 'http://localhost:8000';

const SIGNAL_STYLE: Record<string, string> = {
  'STRONG BUY': 'bg-emerald-500/20 text-emerald-400 border-emerald-500/30',
  'BUY': 'bg-cyan-500/20 text-cyan-400 border-cyan-500/30',
  'WATCHLIST': 'bg-amber-500/20 text-amber-400 border-amber-500/30',
  'AVOID': 'bg-rose-500/20 text-rose-400 border-rose-500/30',
};

export default function SwingPage() {
  const [stocks, setStocks] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('ALL');

  useEffect(() => {
    fetch(`${API}/api/swing/today`)
      .then(r => r.json())
      .then(d => { setStocks(Array.isArray(d) ? d : []); setLoading(false); })
      .catch(() => setLoading(false));
  }, []);

  const signals = ['ALL', 'STRONG BUY', 'BUY', 'WATCHLIST'];
  const filtered = filter === 'ALL' ? stocks : stocks.filter(s => s.signal === filter);

  return (
    <div className="p-6 space-y-5 min-h-full">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold gradient-text flex items-center gap-2">
            <Zap size={24} className="text-amber-400" /> Swing Trading Watchlist
          </h1>
          <p className="text-sm text-[rgb(var(--muted-foreground))] mt-0.5">
            AI-scored stocks — 5-factor model: Trend + Volume + Delivery + Momentum + RS
          </p>
        </div>
        <div className="num text-lg font-bold text-violet-400">{filtered.length} stocks</div>
      </div>

      {/* Filter Pills */}
      <div className="flex gap-2 flex-wrap">
        {signals.map(s => (
          <button key={s} onClick={() => setFilter(s)}
            className={`px-3 py-1.5 rounded-full text-xs font-semibold border transition-all ${
              filter === s ? 'bg-violet-600 border-violet-500 text-white' : 'border-[rgb(var(--border))] text-[rgb(var(--muted-foreground))] hover:border-violet-500/50'
            }`}>{s}</button>
        ))}
      </div>

      {/* Table */}
      <div className="glass-card rounded-xl overflow-hidden">
        <table className="w-full text-xs">
          <thead>
            <tr className="border-b border-[rgb(var(--border))] bg-[rgba(255,255,255,0.02)]">
              <th className="text-left px-4 py-3 text-[rgb(var(--muted-foreground))] font-medium">Stock</th>
              <th className="text-right px-4 py-3 text-[rgb(var(--muted-foreground))] font-medium">Score</th>
              <th className="text-right px-3 py-3 text-[rgb(var(--muted-foreground))] font-medium">Entry</th>
              <th className="text-right px-3 py-3 text-[rgb(var(--muted-foreground))] font-medium">Stop</th>
              <th className="text-right px-3 py-3 text-[rgb(var(--muted-foreground))] font-medium">T1</th>
              <th className="text-right px-3 py-3 text-[rgb(var(--muted-foreground))] font-medium">T2</th>
              <th className="text-right px-3 py-3 text-[rgb(var(--muted-foreground))] font-medium">R:R</th>
              <th className="text-right px-3 py-3 text-[rgb(var(--muted-foreground))] font-medium">RSI</th>
              <th className="text-right px-3 py-3 text-[rgb(var(--muted-foreground))] font-medium">Del%</th>
              <th className="text-center px-4 py-3 text-[rgb(var(--muted-foreground))] font-medium">Signal</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              Array(8).fill(0).map((_, i) => (
                <tr key={i} className="border-b border-[rgb(var(--border))]">
                  {Array(10).fill(0).map((_, j) => (
                    <td key={j} className="px-4 py-3"><div className="h-3 bg-[rgb(var(--border))] rounded animate-pulse" /></td>
                  ))}
                </tr>
              ))
            ) : filtered.length === 0 ? (
              <tr><td colSpan={10} className="text-center py-16 text-[rgb(var(--muted-foreground))]">
                No stocks found. Run ETL at <a href="http://localhost:8000/api/admin/run-etl" className="text-violet-400 hover:underline">localhost:8000/api/admin/run-etl</a>
              </td></tr>
            ) : (
              filtered.map((s, i) => (
                <tr key={s.symbol} className="border-b border-[rgb(var(--border))]/50 hover:bg-[rgba(255,255,255,0.02)] transition-colors group">
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-3">
                      <div className="w-6 h-6 rounded bg-violet-500/20 flex items-center justify-center text-[9px] font-bold text-violet-400">{i + 1}</div>
                      <div>
                        <div className="font-bold text-[rgb(var(--foreground))] group-hover:text-violet-400 transition-colors">{s.symbol}</div>
                        <div className="text-[10px] text-[rgb(var(--muted-foreground))]">{s.sector || s.name || '—'}</div>
                      </div>
                    </div>
                  </td>
                  <td className="px-4 py-3 text-right">
                    <div className="num font-bold text-violet-400 text-sm">{Number(s.total_score || 0).toFixed(0)}</div>
                    <div className="h-1 bg-[rgb(var(--border))] rounded-full mt-1 w-16 ml-auto overflow-hidden">
                      <div className="h-full bg-violet-500 rounded-full" style={{ width: `${Math.min(100, s.total_score || 0)}%` }} />
                    </div>
                  </td>
                  <td className="px-3 py-3 text-right num font-medium">₹{Number(s.entry_price || s.close || 0).toFixed(2)}</td>
                  <td className="px-3 py-3 text-right num text-rose-400">₹{Number(s.stop_loss || 0).toFixed(2)}</td>
                  <td className="px-3 py-3 text-right num text-emerald-400">₹{Number(s.target_1 || 0).toFixed(2)}</td>
                  <td className="px-3 py-3 text-right num text-cyan-400">₹{Number(s.target_2 || 0).toFixed(2)}</td>
                  <td className="px-3 py-3 text-right num font-medium">{Number(s.risk_reward || 0).toFixed(2)}</td>
                  <td className="px-3 py-3 text-right num">{s.rsi_14 ? Number(s.rsi_14).toFixed(1) : '—'}</td>
                  <td className="px-3 py-3 text-right num">{s.delivery_pct ? `${Number(s.delivery_pct).toFixed(1)}%` : '—'}</td>
                  <td className="px-4 py-3 text-center">
                    <span className={`px-2 py-0.5 rounded-full text-[9px] font-bold border ${SIGNAL_STYLE[s.signal] || SIGNAL_STYLE['WATCHLIST']}`}>
                      {s.signal}
                    </span>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
