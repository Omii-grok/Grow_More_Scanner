'use client';
import { useEffect, useState } from 'react';
import { TrendingUp, TrendingDown, BarChart2, Activity, Zap, Building2, ArrowUpRight } from 'lucide-react';

const API = 'http://localhost:8000';

function StatCard({ label, value, sub, color = 'violet' }: { label: string; value: string | number; sub?: string; color?: string }) {
  const colors: Record<string, string> = {
    violet: 'bg-violet-500/10 border-violet-500/20 text-violet-400',
    emerald: 'bg-emerald-500/10 border-emerald-500/20 text-emerald-400',
    cyan: 'bg-cyan-500/10 border-cyan-500/20 text-cyan-400',
    amber: 'bg-amber-500/10 border-amber-500/20 text-amber-400',
    rose: 'bg-rose-500/10 border-rose-500/20 text-rose-400',
  };
  return (
    <div className={`rounded-xl border p-4 animate-slide-up ${colors[color]}`}>
      <div className="text-xs font-medium opacity-70 mb-2">{label}</div>
      <div className="num text-2xl font-bold">{value}</div>
      {sub && <div className="text-xs opacity-60 mt-1">{sub}</div>}
    </div>
  );
}

function IndexCard({ idx }: { idx: any }) {
  const up = idx.change_pct >= 0;
  return (
    <div className="glass-card p-4 rounded-xl animate-slide-up hover:border-violet-500/30 transition-all">
      <div className="flex justify-between items-start mb-3">
        <div className="text-xs font-semibold text-[rgb(var(--muted-foreground))]">{idx.name}</div>
        <span className={`text-[10px] px-1.5 py-0.5 rounded-full font-medium ${up ? 'bg-emerald-500/20 text-emerald-400' : 'bg-rose-500/20 text-rose-400'}`}>
          {up ? 'UP' : 'DOWN'}
        </span>
      </div>
      <div className="num text-xl font-bold text-[rgb(var(--foreground))] mb-1">
        {idx.last?.toLocaleString('en-IN', { maximumFractionDigits: 2 })}
      </div>
      <div className={`flex items-center gap-1 text-sm font-semibold ${up ? 'text-bull' : 'text-bear'}`}>
        {up ? <TrendingUp size={14} /> : <TrendingDown size={14} />}
        {up ? '+' : ''}{idx.change?.toFixed(2)} ({up ? '+' : ''}{idx.change_pct?.toFixed(2)}%)
      </div>
      <div className="mt-2 grid grid-cols-3 gap-1 text-[10px] text-[rgb(var(--muted-foreground))]">
        <div>O: <span className="num text-[rgb(var(--foreground))]">{idx.open?.toLocaleString('en-IN')}</span></div>
        <div>H: <span className="num text-emerald-400">{idx.high?.toLocaleString('en-IN')}</span></div>
        <div>L: <span className="num text-rose-400">{idx.low?.toLocaleString('en-IN')}</span></div>
      </div>
    </div>
  );
}

export default function DashboardPage() {
  const [indices, setIndices] = useState<any[]>([]);
  const [stats, setStats] = useState<any>({});
  const [breadth, setBreadth] = useState<any>({});
  const [swing, setSwing] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const load = async () => {
      try {
        const [idxRes, statsRes, breadthRes, swingRes] = await Promise.all([
          fetch(`${API}/api/market/indices`),
          fetch(`${API}/api/market/stats`),
          fetch(`${API}/api/market/breadth`),
          fetch(`${API}/api/swing/today`),
        ]);
        if (idxRes.ok) setIndices(await idxRes.json());
        if (statsRes.ok) setStats(await statsRes.json());
        if (breadthRes.ok) setBreadth(await breadthRes.json());
        if (swingRes.ok) setSwing(await swingRes.json());
      } catch (e) {
        console.error(e);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);

  const totalBreadth = (breadth.advances || 0) + (breadth.declines || 0) + (breadth.unchanged || 0);
  const advPct = totalBreadth ? Math.round((breadth.advances / totalBreadth) * 100) : 0;

  return (
    <div className="p-6 space-y-6 hero-gradient min-h-full">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold gradient-text">Market Dashboard</h1>
          <p className="text-sm text-[rgb(var(--muted-foreground))] mt-0.5">
            NSE Equity Market • {new Date().toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'short', year: 'numeric' })}
          </p>
        </div>
        <div className="flex items-center gap-2 text-xs text-emerald-400 bg-emerald-500/10 border border-emerald-500/20 px-3 py-1.5 rounded-full">
          <div className="w-1.5 h-1.5 bg-emerald-400 rounded-full animate-pulse" />
          Live Data
        </div>
      </div>

      {/* Index Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {loading
          ? Array(4).fill(0).map((_, i) => <div key={i} className="glass-card h-28 rounded-xl animate-pulse" />)
          : indices.map(idx => <IndexCard key={idx.name} idx={idx} />)
        }
      </div>

      {/* Market Breadth + Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
        <StatCard label="Total Stocks" value={stats.total_stocks || 0} sub="NSE Tracked" color="violet" />
        <StatCard label="Above 50 DMA" value={stats.above_50dma || 0} sub="Stocks in uptrend" color="emerald" />
        <StatCard label="Above 200 DMA" value={stats.above_200dma || 0} sub="Long-term uptrend" color="cyan" />
        <StatCard label="52W Highs" value={stats.week_52_highs || 0} sub="Near yearly high" color="amber" />
        <StatCard label="Delivery Signals" value={stats.delivery_breakouts || 0} sub="Delivery > 60%" color="rose" />
      </div>

      {/* Advance/Decline + Swing Table */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* Advance/Decline */}
        <div className="glass-card p-5 rounded-xl">
          <div className="flex items-center gap-2 mb-4">
            <Activity size={16} className="text-violet-400" />
            <h2 className="font-semibold text-sm">Market Breadth</h2>
          </div>
          <div className="space-y-3">
            <div>
              <div className="flex justify-between text-xs mb-1">
                <span className="text-emerald-400 font-medium">Advances</span>
                <span className="num font-bold text-emerald-400">{breadth.advances || 0}</span>
              </div>
              <div className="h-2 bg-[rgb(var(--border))] rounded-full overflow-hidden">
                <div className="h-full bg-emerald-500 rounded-full transition-all" style={{ width: `${advPct}%` }} />
              </div>
            </div>
            <div>
              <div className="flex justify-between text-xs mb-1">
                <span className="text-rose-400 font-medium">Declines</span>
                <span className="num font-bold text-rose-400">{breadth.declines || 0}</span>
              </div>
              <div className="h-2 bg-[rgb(var(--border))] rounded-full overflow-hidden">
                <div className="h-full bg-rose-500 rounded-full transition-all"
                  style={{ width: totalBreadth ? `${Math.round((breadth.declines / totalBreadth) * 100)}%` : '0%' }} />
              </div>
            </div>
            <div>
              <div className="flex justify-between text-xs mb-1">
                <span className="text-[rgb(var(--muted-foreground))]">Unchanged</span>
                <span className="num text-[rgb(var(--muted-foreground))]">{breadth.unchanged || 0}</span>
              </div>
            </div>
            <div className="pt-2 border-t border-[rgb(var(--border))] flex justify-between text-xs">
              <span className="text-[rgb(var(--muted-foreground))]">A/D Ratio</span>
              <span className={`num font-bold ${advPct > 50 ? 'text-emerald-400' : 'text-rose-400'}`}>
                {breadth.declines ? (breadth.advances / breadth.declines).toFixed(2) : '—'}
              </span>
            </div>
          </div>
        </div>

        {/* Top Swing Picks */}
        <div className="glass-card p-5 rounded-xl lg:col-span-2">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <Zap size={16} className="text-amber-400" />
              <h2 className="font-semibold text-sm">Top Swing Picks Today</h2>
            </div>
            <a href="/swing" className="text-xs text-violet-400 hover:underline flex items-center gap-1">
              View All <ArrowUpRight size={11} />
            </a>
          </div>
          {loading ? (
            <div className="space-y-2">
              {Array(5).fill(0).map((_, i) => <div key={i} className="h-8 bg-[rgb(var(--border))] rounded animate-pulse" />)}
            </div>
          ) : swing.length === 0 ? (
            <div className="text-center py-8 text-[rgb(var(--muted-foreground))] text-sm">
              <BarChart2 size={32} className="mx-auto mb-2 opacity-30" />
              <p>No swing data yet. Run ETL to populate.</p>
              <a href="http://localhost:8000/api/admin/run-etl" target="_blank"
                className="mt-2 inline-block text-xs text-violet-400 hover:underline">
                Trigger ETL Pipeline →
              </a>
            </div>
          ) : (
            <div className="space-y-1">
              {swing.slice(0, 8).map((s: any) => (
                <a key={s.symbol} href={`/stocks/${s.symbol}`}
                  className="flex items-center justify-between py-2 px-2 rounded-lg hover:bg-[rgba(255,255,255,0.04)] transition-colors group">
                  <div className="flex items-center gap-3">
                    <div className="w-7 h-7 rounded-lg bg-violet-500/20 flex items-center justify-center text-[10px] font-bold text-violet-400">
                      {s.symbol?.slice(0, 2)}
                    </div>
                    <div>
                      <div className="text-xs font-semibold group-hover:text-violet-400 transition-colors">{s.symbol}</div>
                      <div className="text-[10px] text-[rgb(var(--muted-foreground))]">{s.sector || '—'}</div>
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    <div className="text-right">
                      <div className="num text-xs font-bold">₹{Number(s.close || s.entry_price || 0).toFixed(2)}</div>
                      <div className={`text-[10px] ${Number(s.change_pct) >= 0 ? 'text-bull' : 'text-bear'}`}>
                        {Number(s.change_pct || 0) >= 0 ? '+' : ''}{Number(s.change_pct || 0).toFixed(2)}%
                      </div>
                    </div>
                    <span className={`text-[9px] px-2 py-0.5 rounded-full font-semibold ${
                      s.signal === 'STRONG BUY' ? 'bg-emerald-500/20 text-emerald-400' :
                      s.signal === 'BUY' ? 'bg-cyan-500/20 text-cyan-400' :
                      'bg-amber-500/20 text-amber-400'
                    }`}>{s.signal}</span>
                    <div className="num text-xs font-bold text-violet-400 w-6 text-right">{Math.round(s.total_score)}</div>
                  </div>
                </a>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
