export function TechnicalSignals({ data, price }: { data: any; price: number }) {
  const signals = [
    { label: 'RSI (14)', value: data.rsi?.toFixed(1) ?? data.rsi_14?.toFixed(1), color: data.rsi > 70 ? 'text-rose-400' : data.rsi < 30 ? 'text-emerald-400' : 'text-amber-400' },
    { label: 'EMA 20', value: `₹${Number(data.ema20 ?? data.ema_20 ?? 0).toFixed(2)}`, color: price > (data.ema20 ?? data.ema_20) ? 'text-emerald-400' : 'text-rose-400' },
    { label: 'EMA 50', value: `₹${Number(data.ema50 ?? data.ema_50 ?? 0).toFixed(2)}`, color: price > (data.ema50 ?? data.ema_50) ? 'text-emerald-400' : 'text-rose-400' },
    { label: 'EMA 200', value: `₹${Number(data.ema200 ?? data.ema_200 ?? 0).toFixed(2)}`, color: price > (data.ema200 ?? data.ema_200) ? 'text-emerald-400' : 'text-rose-400' },
    { label: 'MACD', value: Number(data.macd ?? 0).toFixed(2), color: (data.macd ?? 0) > 0 ? 'text-emerald-400' : 'text-rose-400' },
    { label: 'ATR (14)', value: Number(data.atr ?? data.atr_14 ?? 0).toFixed(2), color: 'text-[rgb(var(--foreground))]' },
    { label: 'Supertrend', value: data.supertrend ?? data.supertrend_direction ?? '—', color: (data.supertrend ?? data.supertrend_direction) === 'UP' ? 'text-emerald-400' : 'text-rose-400' },
    { label: 'Vol vs Avg', value: data.volumeRatio ? `${data.volumeRatio.toFixed(2)}x` : '—', color: (data.volumeRatio ?? 1) > 1.5 ? 'text-emerald-400' : 'text-[rgb(var(--foreground))]' },
  ];
  return (
    <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
      {signals.map(s => (
        <div key={s.label} className="p-4 rounded-xl bg-white/5 border border-white/10">
          <p className="text-xs text-[rgb(var(--muted-foreground))] mb-1">{s.label}</p>
          <p className={`num text-base font-bold ${s.color}`}>{s.value ?? '—'}</p>
        </div>
      ))}
    </div>
  );
}
