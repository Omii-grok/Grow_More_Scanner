'use client';
import { useEffect, useState } from 'react';
import { PieChart, TrendingUp, TrendingDown } from 'lucide-react';

const API = 'http://localhost:8000';

const SECTOR_COLORS = [
  '#8b5cf6','#06b6d4','#10b981','#f59e0b','#ef4444',
  '#ec4899','#6366f1','#14b8a6','#84cc16','#f97316',
  '#a855f7','#0ea5e9','#22c55e','#eab308','#f43f5e',
];

export default function SectorsPage() {
  const [sectors, setSectors] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch(`${API}/api/sectors`)
      .then(r => r.json())
      .then(d => { setSectors(Array.isArray(d) ? d : []); setLoading(false); })
      .catch(() => setLoading(false));
  }, []);

  return (
    <div className="p-6 space-y-5 min-h-full">
      <div>
        <h1 className="text-2xl font-bold gradient-text flex items-center gap-2">
          <PieChart size={24} className="text-violet-400" /> Sector Analysis
        </h1>
        <p className="text-sm text-[rgb(var(--muted-foreground))] mt-0.5">NSE sector performance and rotation heatmap</p>
      </div>

      {/* Heatmap-style grid */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3">
        {loading ? Array(12).fill(0).map((_, i) => (
          <div key={i} className="h-24 glass-card rounded-xl animate-pulse" />
        )) : sectors.map((s, i) => {
          const up = Number(s.avg_change_pct) >= 0;
          const intensity = Math.min(Math.abs(Number(s.avg_change_pct)) * 20, 80);
          return (
            <div key={s.sector}
              className="rounded-xl p-4 border transition-all hover:scale-[1.02] cursor-pointer"
              style={{
                background: up
                  ? `rgba(16,185,129,${intensity / 300})`
                  : `rgba(239,68,68,${intensity / 300})`,
                borderColor: up ? `rgba(16,185,129,0.3)` : `rgba(239,68,68,0.3)`,
              }}>
              <div className="text-xs font-semibold text-[rgb(var(--foreground))] mb-1 truncate">{s.sector}</div>
              <div className={`num text-xl font-bold ${up ? 'text-emerald-400' : 'text-rose-400'} flex items-center gap-1`}>
                {up ? <TrendingUp size={16} /> : <TrendingDown size={16} />}
                {up ? '+' : ''}{Number(s.avg_change_pct || 0).toFixed(2)}%
              </div>
              <div className="text-[10px] text-[rgb(var(--muted-foreground))] mt-1">
                {s.stock_count} stocks • RSI {Number(s.avg_rsi || 0).toFixed(0)}
              </div>
            </div>
          );
        })}
      </div>

      {/* Table */}
      <div className="glass-card rounded-xl overflow-hidden">
        <table className="w-full text-xs">
          <thead>
            <tr className="border-b border-[rgb(var(--border))] bg-[rgba(255,255,255,0.02)]">
              <th className="text-left px-4 py-3 text-[rgb(var(--muted-foreground))] font-medium">Sector</th>
              <th className="text-right px-4 py-3 text-[rgb(var(--muted-foreground))] font-medium">Stocks</th>
              <th className="text-right px-4 py-3 text-[rgb(var(--muted-foreground))] font-medium">Avg Change</th>
              <th className="text-right px-4 py-3 text-[rgb(var(--muted-foreground))] font-medium">Avg RSI</th>
              <th className="text-right px-4 py-3 text-[rgb(var(--muted-foreground))] font-medium">Avg Score</th>
            </tr>
          </thead>
          <tbody>
            {sectors.map((s, i) => (
              <tr key={s.sector} className="border-b border-[rgb(var(--border))]/40 hover:bg-[rgba(255,255,255,0.02)] transition-colors">
                <td className="px-4 py-3">
                  <div className="flex items-center gap-2">
                    <div className="w-2 h-2 rounded-full" style={{ background: SECTOR_COLORS[i % SECTOR_COLORS.length] }} />
                    <span className="font-medium">{s.sector}</span>
                  </div>
                </td>
                <td className="px-4 py-3 text-right num">{s.stock_count}</td>
                <td className={`px-4 py-3 text-right num font-semibold ${Number(s.avg_change_pct) >= 0 ? 'text-bull' : 'text-bear'}`}>
                  {Number(s.avg_change_pct || 0) >= 0 ? '+' : ''}{Number(s.avg_change_pct || 0).toFixed(2)}%
                </td>
                <td className="px-4 py-3 text-right num">{s.avg_rsi ? Number(s.avg_rsi).toFixed(1) : '—'}</td>
                <td className="px-4 py-3 text-right num font-bold text-violet-400">
                  {s.avg_score ? Number(s.avg_score).toFixed(1) : '—'}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
