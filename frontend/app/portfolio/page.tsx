'use client';
import { PieChart } from 'lucide-react';

export default function PortfolioPage() {
  return (
    <div className="p-6 flex flex-col items-center justify-center min-h-[60vh] text-center">
      <div className="w-16 h-16 rounded-2xl bg-violet-500/20 flex items-center justify-center mb-4">
        <PieChart size={32} className="text-violet-400" />
      </div>
      <h1 className="text-2xl font-bold gradient-text mb-2">Portfolio Tracker</h1>
      <p className="text-[rgb(var(--muted-foreground))] max-w-sm">
        Portfolio tracking is coming soon. You can track your holdings, P&L, and performance here.
      </p>
      <div className="mt-6 px-4 py-2 bg-violet-500/10 border border-violet-500/20 rounded-full text-xs text-violet-400">
        Coming Soon
      </div>
    </div>
  );
}
