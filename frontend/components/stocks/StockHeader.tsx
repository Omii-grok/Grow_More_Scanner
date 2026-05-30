export function StockHeader({ stock }: { stock: any }) {
  const up = stock.changePercent >= 0 || stock.change_pct >= 0;
  const chg = stock.changePercent ?? stock.change_pct ?? 0;
  const price = stock.price ?? stock.close ?? 0;
  return (
    <div className="glass-card p-5 rounded-xl flex flex-wrap items-start justify-between gap-4">
      <div>
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-violet-500/20 flex items-center justify-center text-sm font-bold text-violet-400">
            {stock.symbol?.slice(0, 2)}
          </div>
          <div>
            <h1 className="text-xl font-bold text-[rgb(var(--foreground))]">{stock.symbol}</h1>
            <p className="text-sm text-[rgb(var(--muted-foreground))]">{stock.name} • {stock.sector}</p>
          </div>
        </div>
      </div>
      <div className="text-right">
        <div className="num text-2xl font-bold">₹{Number(price).toFixed(2)}</div>
        <div className={`num text-sm font-semibold ${up ? 'text-emerald-400' : 'text-rose-400'}`}>
          {up ? '+' : ''}{Number(chg).toFixed(2)}%
        </div>
      </div>
    </div>
  );
}
