'use client';
import { useState } from 'react';
import { Brain, RefreshCw, Loader2 } from 'lucide-react';

const API = 'http://localhost:8000';

export function AIResearchCard({ report, symbol, onRefresh }: { report: any; symbol: string; onRefresh: (r: any) => void }) {
  const [loading, setLoading] = useState(false);

  const refresh = async () => {
    setLoading(true);
    try {
      const res = await fetch(`${API}/api/research/${symbol}/refresh`, { method: 'POST' });
      const data = await res.json();
      onRefresh(data);
    } catch {}
    setLoading(false);
  };

  if (!report) return (
    <div className="text-center py-10 text-[rgb(var(--muted-foreground))]">
      <Brain size={32} className="mx-auto mb-3 opacity-30" />
      <p>No research report available.</p>
      <button onClick={refresh} className="mt-3 px-4 py-2 bg-violet-600 text-white rounded-lg text-xs font-semibold">
        Generate Report
      </button>
    </div>
  );

  const sections = [
    { label: 'Business Analysis', key: 'business_analysis' },
    { label: 'Technical Analysis', key: 'technical_analysis' },
    { label: 'Financial Analysis', key: 'financial_analysis' },
    { label: 'Risk Analysis', key: 'risk_analysis' },
    { label: 'Bull Case 🐂', key: 'bull_case' },
    { label: 'Bear Case 🐻', key: 'bear_case' },
  ];

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Brain size={16} className="text-violet-400" />
          <span className="font-semibold text-sm">AI Research Report</span>
          <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
            report.verdict === 'STRONG BUY' ? 'bg-emerald-500/20 text-emerald-400' :
            report.verdict === 'BUY' ? 'bg-cyan-500/20 text-cyan-400' :
            report.verdict === 'WATCHLIST' ? 'bg-amber-500/20 text-amber-400' :
            'bg-rose-500/20 text-rose-400'
          }`}>{report.verdict}</span>
          <span className="text-[10px] text-[rgb(var(--muted-foreground))]">Confidence: {report.confidence_score}%</span>
        </div>
        <button onClick={refresh} disabled={loading}
          className="flex items-center gap-1.5 text-xs text-violet-400 hover:text-violet-300 disabled:opacity-50 transition-colors">
          {loading ? <Loader2 size={12} className="animate-spin" /> : <RefreshCw size={12} />}
          Refresh
        </button>
      </div>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        {sections.map(s => report[s.key] && (
          <div key={s.key} className="p-4 rounded-xl bg-white/5 border border-white/10">
            <p className="text-xs font-semibold text-violet-400 mb-2">{s.label}</p>
            <p className="text-sm text-[rgb(var(--muted-foreground))] leading-relaxed">{report[s.key]}</p>
          </div>
        ))}
      </div>
    </div>
  );
}
