'use client';
import { useEffect, useRef } from 'react';

export function TradingViewWidget({ symbol, height = 500, theme = 'dark' }: { symbol: string; height?: number; theme?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!ref.current) return;
    ref.current.innerHTML = '';
    const script = document.createElement('script');
    script.src = 'https://s3.tradingview.com/tv.js';
    script.async = true;
    script.onload = () => {
      if (!(window as any).TradingView) return;
      new (window as any).TradingView.widget({
        container_id: ref.current!.id,
        autosize: true,
        symbol: `NSE:${symbol}`,
        interval: 'D',
        timezone: 'Asia/Kolkata',
        theme,
        style: '1',
        locale: 'en',
        toolbar_bg: '#18181b',
        enable_publishing: false,
        hide_top_toolbar: false,
        hide_legend: false,
        save_image: false,
        studies: ['RSI@tv-basicstudies', 'MACD@tv-basicstudies'],
      });
    };
    ref.current.appendChild(script);
  }, [symbol, theme]);

  return <div id={`tv-${symbol}`} ref={ref} style={{ height }} className="rounded-xl overflow-hidden" />;
}
