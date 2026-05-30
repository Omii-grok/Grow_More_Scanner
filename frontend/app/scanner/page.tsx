'use client';
import { useEffect, useState } from 'react';
import { ScanLine, Play, ChevronRight, TrendingUp } from 'lucide-react';

const API = 'http://localhost:8000';

const PRESET_ICONS: Record<string, string> = {
  delivery_breakout: '📦', strong_uptrend: '🚀', rsi_momentum: '📊',
  near_52w_high: '🏔️', volume_surge: '⚡', supertrend_buy: '🟢',
  macd_bullish: '📈', oversold_bounce: '🔄', institutional_buying: '🏛️', bollinger_squeeze: '💥',
};

export default function ScannerPage() {
  const [presets, setPresets] = useState<any[]>([]);
  const [results, setResults] = useState<any[]>([]);
  const [active, setActive] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    fetch(`${API}/api/scanner/presets`).then(r => r.json()).then(setPresets).catch(() => {});
  }, []);

  const runPreset = async (id: string) => {
    setActive(id);
    setLoading(true);
    setResults([]);
    try {
      const res = await fetch(`${API}/api/scanner/result/${id}`);
      const data = await res.json();
      setResults(data.results || []);
    } catch {}
    setLoading(false);
  };

  return (
    <div className="flex h-full overflow-hidden">
      {/* Left: Presets */}
      <div className="w-64 flex-shrink-0 border-r border-[rgb(var(--border))] bg-[rgb(var(--card))] overflow-y-auto p-3 space-y-1">
        <div className="px-2 py-2 text-[11px] font-semibold text-[rgb(var(--muted-foreground))] uppercase tracking-wider">
          Preset Scanners
        </div>
        {presets.map(p => (
          <button key={p.id} onClick={() => runPreset(p.id)}
            className={`w-full text-left px-3 py-3 rounded-lg transition-all group ${
              active === p.id
                ? 'bg-violet-600/20 border border-violet-500/30 text-violet-300'
                : 'hover:bg-[rgba(255,255,255,0.04)] text-[rgb(var(--muted-foreground))] hover:text-[rgb(var(--foreground))]'
            }`}>
            <div className="flex items-center gap-2">
              <span className="text-base">{PRESET_ICONS[p.id] || '🔍'}</span>
              <div className="flex-1 min-w-0">
                <div className="text-xs font-semibold truncate">{p.name}</div>
                <div className="text-[10px] opacity-60 truncate mt-0.5">{p.description}</div>
              </div>
              {active === p.id && <ChevronRight size={12} />}
            </div>
          </button>
        ))}
      </div>

      {/* Right: Results */}
      <div className="flex-1 overflow-y-auto p-6">
        {!active ? (
          <div className="flex flex-col items-center justify-center h-full text-[rgb(var(--muted-foreground))]">
            <ScanLine size={48} className="mb-4 opacity-30" />
            <p className="text-lg font-medium">Select a Scanner</p>
            <p className="text-sm mt-1">Choose a preset from the left panel to scan NSE stocks</p>
          </div>
        ) : (
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="font-bold text-lg gradient-text">{presets.find(p => p.id === active)?.name}</h2>
              <div className="num text-sm font-bold text-violet-400">{results.length} stocks found</div>
            </div>
            {loading ? (
              <div className="space-y-2">
                {Array(8).fill(0).map((_, i) => <div key={i} className="h-12 glass-card rounded-lg animate-pulse" />)}
              </div>
            ) : results.length === 0 ? (
              <div className="text-center py-16 text-[rgb(var(--muted-foreground))]">
                <TrendingUp size={32} className="mx-auto mb-3 opacity-30" />
                <p>No stocks match this scan right now.</p>
                <p className="text-xs mt-1">Run the ETL pipeline first to populate market data.</p>
              </div>
            ) : (
              <div className="glass-card rounded-xl overflow-hidden">
                <table className="w-full text-xs">
                  <thead>
                    <tr className="border-b border-[rgb(var(--border))] bg-[rgba(255,255,255,0.02)]">
                      <th className="text-left px-4 py-3 text-[rgb(var(--muted-foreground))] font-medium">#</th>
                      <th className="text-left px-4 py-3 text-[rgb(var(--muted-foreground))] font-medium">Stock</th>
                      <th className="text-right px-3 py-3 text-[rgb(var(--muted-foreground))] font-medium">Price</th>
                      <th className="text-right px-3 py-3 text-[rgb(var(--muted-foreground))] font-medium">Chg%</th>
                      <th className="text-right px-3 py-3 text-[rgb(var(--muted-foreground))] font-medium">Volume</th>
                      <th className="text-right px-3 py-3 text-[rgb(var(--muted-foreground))] font-medium">RSI</th>
                      <th className="text-right px-3 py-3 text-[rgb(var(--muted-foreground))] font-medium">Del%</th>
                      <th className="text-right px-3 py-3 text-[rgb(var(--muted-foreground))] font-medium">Score</th>
                      <th className="text-center px-3 py-3 text-[rgb(var(--muted-foreground))] font-medium">Signal</th>
                    </tr>
                  </thead>
                  <tbody>
                    {results.map((s, i) => (
                      <tr key={s.symbol} className="border-b border-[rgb(var(--border))]/40 hover:bg-[rgba(255,255,255,0.02)] transition-colors">
                        <td className="px-4 py-3 text-[rgb(var(--muted-foreground))]">{i + 1}</td>
                        <td className="px-4 py-3">
                          <div className="font-bold text-[rgb(var(--foreground))]">{s.symbol}</div>
                          <div className="text-[10px] text-[rgb(var(--muted-foreground))]">{s.sector || '—'}</div>
                        </td>
                        <td className="px-3 py-3 text-right num font-medium">₹{Number(s.close || 0).toFixed(2)}</td>
                        <td className={`px-3 py-3 text-right num font-semibold ${Number(s.change_pct) >= 0 ? 'text-bull' : 'text-bear'}`}>
                          {Number(s.change_pct || 0) >= 0 ? '+' : ''}{Number(s.change_pct || 0).toFixed(2)}%
                        </td>
                        <td className="px-3 py-3 text-right num text-[rgb(var(--muted-foreground))]">
                          {s.volume ? (Number(s.volume) / 1e5).toFixed(1) + 'L' : '—'}
                        </td>
                        <td className="px-3 py-3 text-right num">{s.rsi_14 ? Number(s.rsi_14).toFixed(1) : '—'}</td>
                        <td className="px-3 py-3 text-right num">{s.delivery_pct ? `${Number(s.delivery_pct).toFixed(1)}%` : '—'}</td>
                        <td className="px-3 py-3 text-right num font-bold text-violet-400">
                          {s.total_score ? Number(s.total_score).toFixed(0) : '—'}
                        </td>
                        <td className="px-3 py-3 text-center">
                          {s.signal ? (
                            <span className={`px-2 py-0.5 rounded-full text-[9px] font-bold border ${
                              s.signal === 'STRONG BUY' ? 'bg-emerald-500/20 text-emerald-400 border-emerald-500/30' :
                              s.signal === 'BUY' ? 'bg-cyan-500/20 text-cyan-400 border-cyan-500/30' :
                              'bg-amber-500/20 text-amber-400 border-amber-500/30'
                            }`}>{s.signal}</span>
                          ) : '—'}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
