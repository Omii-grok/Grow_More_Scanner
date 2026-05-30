'use client';
import { useEffect, useState } from 'react';
import { Search, RefreshCw, TrendingUp, TrendingDown } from 'lucide-react';

interface Index {
  name: string;
  last: number;
  change: number;
  change_pct: number;
}

export function Navbar() {
  const [indices, setIndices] = useState<Index[]>([]);
  const [time, setTime] = useState('');

  useEffect(() => {
    const fetchIndices = async () => {
      try {
        const res = await fetch('http://localhost:8000/api/market/indices');
        if (res.ok) setIndices(await res.json());
      } catch {}
    };
    fetchIndices();
    const iv = setInterval(fetchIndices, 30000);
    return () => clearInterval(iv);
  }, []);

  useEffect(() => {
    const tick = () => setTime(new Date().toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', second: '2-digit' }));
    tick();
    const iv = setInterval(tick, 1000);
    return () => clearInterval(iv);
  }, []);

  return (
    <header className="h-12 border-b border-[rgb(var(--border))] bg-[rgb(var(--card))] flex items-center px-4 gap-4 shrink-0 z-10">
      {/* Ticker */}
      <div className="flex-1 overflow-hidden">
        <div className="flex gap-6 items-center animate-fade-in">
          {indices.map(idx => (
            <div key={idx.name} className="flex items-center gap-2 whitespace-nowrap">
              <span className="text-[11px] font-semibold text-[rgb(var(--muted-foreground))]">{idx.name.replace('NIFTY ', 'NIFTY ')}</span>
              <span className="num text-[12px] font-bold text-[rgb(var(--foreground))]">
                {idx.last?.toLocaleString('en-IN', { maximumFractionDigits: 2 })}
              </span>
              <span className={`flex items-center gap-0.5 text-[11px] font-medium ${idx.change_pct >= 0 ? 'text-bull' : 'text-bear'}`}>
                {idx.change_pct >= 0 ? <TrendingUp size={10} /> : <TrendingDown size={10} />}
                {idx.change_pct >= 0 ? '+' : ''}{idx.change_pct?.toFixed(2)}%
              </span>
            </div>
          ))}
        </div>
      </div>

      {/* Search */}
      <div className="relative hidden md:flex items-center">
        <Search size={13} className="absolute left-2.5 text-[rgb(var(--muted-foreground))]" />
        <input
          placeholder="Search stocks..."
          className="bg-[rgb(var(--background))] border border-[rgb(var(--border))] rounded-lg pl-8 pr-3 py-1.5 text-xs w-44 focus:outline-none focus:border-violet-500 transition-colors"
        />
      </div>

      {/* Time */}
      <div className="flex items-center gap-2 text-[rgb(var(--muted-foreground))]">
        <RefreshCw size={12} />
        <span className="num text-[11px]">{time} IST</span>
      </div>
    </header>
  );
}
