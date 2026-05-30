'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  LayoutDashboard, ScanLine, TrendingUp, BarChart2,
  Building2, PieChart, Bell, Brain, ChevronRight
} from 'lucide-react';

const NAV = [
  { href: '/', label: 'Dashboard', icon: LayoutDashboard },
  { href: '/scanner', label: 'Scanner', icon: ScanLine },
  { href: '/swing', label: 'Swing Trades', icon: TrendingUp },
  { href: '/stocks', label: 'Stock List', icon: BarChart2 },
  { href: '/sectors', label: 'Sectors', icon: PieChart },
  { href: '/institutional', label: 'Institutional', icon: Building2 },
  { href: '/alerts', label: 'Alerts', icon: Bell },
];

export function Sidebar() {
  const path = usePathname();
  return (
    <aside className="w-56 flex-shrink-0 flex flex-col bg-[rgb(var(--card))] border-r border-[rgb(var(--border))] h-screen z-20">
      {/* Logo */}
      <div className="flex items-center gap-2 px-4 py-5 border-b border-[rgb(var(--border))]">
        <div className="w-7 h-7 rounded-lg bg-violet-600 flex items-center justify-center font-bold text-white text-xs">G</div>
        <div>
          <div className="font-bold text-sm leading-none gradient-text">GrowMore</div>
          <div className="text-[10px] text-[rgb(var(--muted-foreground))] leading-none mt-0.5">Alpha</div>
        </div>
      </div>

      {/* Nav */}
      <nav className="flex-1 py-3 px-2 space-y-0.5 overflow-y-auto">
        {NAV.map(({ href, label, icon: Icon }) => {
          const active = path === href;
          return (
            <Link
              key={href}
              href={href}
              className={`flex items-center gap-3 px-3 py-2 rounded-lg text-sm font-medium transition-all group ${
                active
                  ? 'nav-active text-violet-400'
                  : 'text-[rgb(var(--muted-foreground))] hover:text-[rgb(var(--foreground))] hover:bg-[rgba(255,255,255,0.04)]'
              }`}
            >
              <Icon size={16} className={active ? 'text-violet-400' : 'group-hover:text-violet-400 transition-colors'} />
              {label}
              {active && <ChevronRight size={12} className="ml-auto" />}
            </Link>
          );
        })}
      </nav>

      {/* Footer */}
      <div className="px-4 py-3 border-t border-[rgb(var(--border))]">
        <div className="flex items-center gap-2">
          <Brain size={14} className="text-violet-400" />
          <span className="text-[11px] text-[rgb(var(--muted-foreground))]">AI Research Engine</span>
          <span className="ml-auto text-[10px] bg-emerald-500/20 text-emerald-400 px-1.5 py-0.5 rounded-full">ON</span>
        </div>
      </div>
    </aside>
  );
}
