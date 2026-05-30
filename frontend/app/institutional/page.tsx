'use client';
import { useEffect, useState } from 'react';
import { Building2 } from 'lucide-react';

const API = 'http://localhost:8000';

export default function InstitutionalPage() {
  const [tab, setTab] = useState<'bulk' | 'block'>('bulk');
  const [data, setData] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    fetch(`${API}/api/institutional/${tab}-deals?days=30`)
      .then(r => r.json())
      .then(d => { setData(Array.isArray(d) ? d : []); setLoading(false); })
      .catch(() => setLoading(false));
  }, [tab]);

  return (
    <div className="p-6 space-y-5 min-h-full">
      <div>
        <h1 className="text-2xl font-bold gradient-text flex items-center gap-2">
          <Building2 size={24} className="text-indigo-400" /> Institutional Activity
        </h1>
        <p className="text-sm text-[rgb(var(--muted-foreground))] mt-0.5">Bulk & Block deals — smart money tracking</p>
      </div>

      <div className="flex gap-2">
        {(['bulk', 'block'] as const).map(t => (
          <button key={t} onClick={() => setTab(t)}
            className={`px-4 py-2 rounded-lg text-xs font-semibold border transition-all ${
              tab === t ? 'bg-violet-600 border-violet-500 text-white' : 'border-[rgb(var(--border))] text-[rgb(var(--muted-foreground))]'
            }`}>{t === 'bulk' ? 'Bulk Deals' : 'Block Deals'}</button>
        ))}
        <span className="ml-auto num text-xs text-[rgb(var(--muted-foreground))] self-center">{data.length} deals (last 30 days)</span>
      </div>

      <div className="glass-card rounded-xl overflow-hidden">
        <table className="w-full text-xs">
          <thead>
            <tr className="border-b border-[rgb(var(--border))] bg-[rgba(255,255,255,0.02)]">
              <th className="text-left px-4 py-3 text-[rgb(var(--muted-foreground))] font-medium">Date</th>
              <th className="text-left px-4 py-3 text-[rgb(var(--muted-foreground))] font-medium">Symbol</th>
              <th className="text-left px-4 py-3 text-[rgb(var(--muted-foreground))] font-medium">Client Name</th>
              <th className="text-center px-3 py-3 text-[rgb(var(--muted-foreground))] font-medium">Type</th>
              <th className="text-right px-4 py-3 text-[rgb(var(--muted-foreground))] font-medium">Quantity</th>
              <th className="text-right px-4 py-3 text-[rgb(var(--muted-foreground))] font-medium">Price</th>
            </tr>
          </thead>
          <tbody>
            {loading ? Array(8).fill(0).map((_, i) => (
              <tr key={i} className="border-b border-[rgb(var(--border))]">
                {Array(6).fill(0).map((_, j) => <td key={j} className="px-4 py-3"><div className="h-3 bg-[rgb(var(--border))] rounded animate-pulse" /></td>)}
              </tr>
            )) : data.length === 0 ? (
              <tr><td colSpan={6} className="text-center py-16 text-[rgb(var(--muted-foreground))]">
                No deals found. Data updates daily after market close.
              </td></tr>
            ) : data.map((d, i) => (
              <tr key={i} className="border-b border-[rgb(var(--border))]/40 hover:bg-[rgba(255,255,255,0.02)] transition-colors">
                <td className="px-4 py-3 text-[rgb(var(--muted-foreground))]">{d.deal_date}</td>
                <td className="px-4 py-3 font-bold text-[rgb(var(--foreground))]">{d.symbol}</td>
                <td className="px-4 py-3 text-[rgb(var(--muted-foreground))] max-w-[180px] truncate">{d.client_name}</td>
                <td className="px-3 py-3 text-center">
                  <span className={`px-2 py-0.5 rounded-full text-[9px] font-bold ${
                    d.deal_type === 'BUY' ? 'bg-emerald-500/20 text-emerald-400' : 'bg-rose-500/20 text-rose-400'
                  }`}>{d.deal_type}</span>
                </td>
                <td className="px-4 py-3 text-right num">{Number(d.quantity || 0).toLocaleString('en-IN')}</td>
                <td className="px-4 py-3 text-right num font-medium">₹{Number(d.price || 0).toFixed(2)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
