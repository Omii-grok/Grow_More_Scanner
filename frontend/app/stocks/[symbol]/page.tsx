'use client';

import { useEffect, useState } from 'react';
import { use } from 'react';
import { Loader2 } from 'lucide-react';
import { TradingViewWidget } from '@/components/charts/TradingViewWidget';
import { StockHeader } from '@/components/stocks/StockHeader';
import { TechnicalSignals } from '@/components/stocks/TechnicalSignals';
import { AIResearchCard } from '@/components/stocks/AIResearchCard';
import { stocksAPI, researchAPI, StockDetail, IndicatorData, ResearchReport, DeliveryData } from '@/lib/api';
import { cn } from '@/lib/utils';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  Cell,
} from 'recharts';

const TABS = ['Technical', 'Fundamental', 'AI Research', 'Delivery', 'Institutional'] as const;
type Tab = typeof TABS[number];

const MOCK_STOCK: StockDetail = {
  symbol: 'RELIANCE',
  name: 'Reliance Industries Ltd',
  sector: 'Energy',
  industry: 'Diversified',
  price: 2845.5,
  change: 38.2,
  changePercent: 1.36,
  volume: 3254890,
  avgVolume: 4123456,
  rsi: 58.4,
  emaTrend: 'BULLISH',
  swingScore: 78,
  signal: 'BUY',
  marketCap: 19.2e12,
  deliveryPercent: 48.3,
  high52w: 3024.9,
  low52w: 2220.3,
  pe: 28.4,
  pb: 2.1,
  eps: 100.2,
  dividendYield: 0.35,
  roe: 9.8,
  debtToEquity: 0.42,
  promoterHolding: 50.3,
  fiiHolding: 23.1,
  diiHolding: 18.4,
  publicHolding: 8.2,
  description: 'Reliance Industries Limited is an Indian multinational conglomerate company headquartered in Mumbai, India.',
};

const MOCK_INDICATORS: IndicatorData = {
  rsi: 58.4,
  ema20: 2790.3,
  ema50: 2720.8,
  ema200: 2580.4,
  macd: 22.4,
  macdSignal: 18.7,
  macdHistogram: 3.7,
  supertrend: 'UP',
  supertrendValue: 2710.5,
  bbUpper: 2920.4,
  bbMiddle: 2795.2,
  bbLower: 2670.0,
  atr: 45.2,
  obv: 18234567,
  volumeRatio: 1.35,
  closeVsEma20: 'ABOVE',
  closeVsEma50: 'ABOVE',
  closeVsEma200: 'ABOVE',
  overallSignal: 'BULLISH',
  confidence: 74,
};

const MOCK_DELIVERY: DeliveryData[] = Array.from({ length: 15 }, (_, i) => ({
  date: new Date(Date.now() - i * 86400000).toISOString().slice(0, 10),
  deliveryQty: Math.floor(800000 + Math.random() * 500000),
  deliveryPercent: 35 + Math.random() * 30,
  totalVolume: Math.floor(2000000 + Math.random() * 2000000),
  price: 2780 + Math.random() * 80,
})).reverse();

const MOCK_REPORT: ResearchReport = {
  symbol: 'RELIANCE',
  name: 'Reliance Industries Ltd',
  verdict: 'BUY',
  confidence: 74,
  business: 'Reliance Industries is a diversified conglomerate with operations in petrochemicals, refining, oil & gas, retail, telecom (Jio), and media. The company has a dominant market position across its business verticals with strong pricing power.',
  technical: 'Price is trading above all key EMAs (20, 50, 200). RSI at 58 is in the neutral-positive zone with room to run. Supertrend is bullish. MACD shows a fresh bullish crossover. Volume ratio above average indicates institutional accumulation.',
  financial: 'Revenue growth of 8% YoY. EBITDA margins stable at 16%. Jio and Retail are growing faster than legacy business. Debt has been reducing with free cash flow improvement. ROE at 9.8% with improving trajectory.',
  risk: 'Global crude price volatility impacts refining margins. Regulatory risk in telecom. High capex for Jio and New Energy initiatives. Competition in retail from established players and quick commerce.',
  bullCase: 'Jio Financial Services becoming a major NBFC. New Energy business could unlock massive value. Retail expansion to smaller cities. 5G rollout benefits for Jio. Strong promoter backing.',
  bearCase: 'Oil prices crash impacts GRM. Telecom competitive intensity. Jio subscriber growth slowdown. High debt from capex. Global slowdown impacting petrochemical demand.',
  entry: 2840,
  target: 3100,
  stopLoss: 2720,
  generatedAt: new Date().toISOString(),
};

export default function StockDetailPage({ params }: { params: Promise<{ symbol: string }> }) {
  const { symbol } = use(params);
  const [stock, setStock] = useState<StockDetail | null>(null);
  const [indicators, setIndicators] = useState<IndicatorData | null>(null);
  const [delivery, setDelivery] = useState<DeliveryData[]>([]);
  const [report, setReport] = useState<ResearchReport | null>(null);
  const [activeTab, setActiveTab] = useState<Tab>('Technical');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [stockData, indicData, delData] = await Promise.all([
          stocksAPI.getDetail(symbol),
          stocksAPI.getIndicators(symbol),
          stocksAPI.getDelivery(symbol),
        ]);
        setStock(stockData);
        setIndicators(indicData);
        setDelivery(delData);
      } catch {
        setStock({ ...MOCK_STOCK, symbol: symbol.toUpperCase() });
        setIndicators(MOCK_INDICATORS);
        setDelivery(MOCK_DELIVERY);
      }

      try {
        const res = await researchAPI.get(symbol);
        setReport(res);
      } catch {
        setReport({ ...MOCK_REPORT, symbol: symbol.toUpperCase() });
      }

      setLoading(false);
    };
    fetchData();
  }, [symbol]);

  if (loading) {
    return (
      <div className="flex items-center justify-center h-full">
        <Loader2 className="w-6 h-6 text-violet-400 animate-spin" />
      </div>
    );
  }

  if (!stock) return null;

  return (
    <div className="p-6 space-y-4 min-h-full">
      {/* Stock Header */}
      <StockHeader stock={stock} />

      {/* Chart */}
      <TradingViewWidget symbol={symbol.toUpperCase()} height={520} theme="dark" />

      {/* Tabs */}
      <div className="glass-card border border-white/5 overflow-hidden">
        <div className="flex border-b border-white/5 overflow-x-auto">
          {TABS.map((tab) => (
            <button
              key={tab}
              onClick={() => setActiveTab(tab)}
              className={cn(
                'flex-shrink-0 px-5 py-3 text-sm font-semibold transition-all border-b-2 -mb-px',
                activeTab === tab
                  ? 'border-violet-500 text-violet-400'
                  : 'border-transparent text-zinc-500 hover:text-zinc-300'
              )}
            >
              {tab}
            </button>
          ))}
        </div>

        <div className="p-5">
          {activeTab === 'Technical' && indicators && (
            <TechnicalSignals data={indicators} price={stock.price} />
          )}

          {activeTab === 'Fundamental' && (
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              {[
                { label: 'P/E Ratio', value: stock.pe?.toFixed(2) },
                { label: 'P/B Ratio', value: stock.pb?.toFixed(2) },
                { label: 'EPS', value: `₹${stock.eps?.toFixed(2)}` },
                { label: 'Dividend Yield', value: `${stock.dividendYield?.toFixed(2)}%` },
                { label: 'ROE', value: `${stock.roe?.toFixed(2)}%` },
                { label: 'Debt/Equity', value: stock.debtToEquity?.toFixed(2) },
                { label: 'Promoter %', value: `${stock.promoterHolding?.toFixed(2)}%` },
                { label: 'FII %', value: `${stock.fiiHolding?.toFixed(2)}%` },
                { label: 'DII %', value: `${stock.diiHolding?.toFixed(2)}%` },
                { label: 'Public %', value: `${stock.publicHolding?.toFixed(2)}%` },
                { label: 'Market Cap', value: stock.marketCap ? `₹${(stock.marketCap / 1e12).toFixed(2)}T` : '—' },
                { label: 'Avg Volume', value: stock.avgVolume?.toLocaleString('en-IN') },
              ].map((item) => (
                <div key={item.label} className="p-4 rounded-xl bg-white/5 border border-white/10">
                  <p className="text-xs text-zinc-500 mb-1">{item.label}</p>
                  <p className="num text-base font-bold text-white">{item.value ?? '—'}</p>
                </div>
              ))}
              <div className="col-span-full p-4 rounded-xl bg-white/5 border border-white/10">
                <p className="text-xs text-zinc-500 mb-2">About</p>
                <p className="text-sm text-zinc-300 leading-relaxed">{stock.description}</p>
              </div>
            </div>
          )}

          {activeTab === 'AI Research' && (
            <AIResearchCard report={report} symbol={symbol} onRefresh={setReport} />
          )}

          {activeTab === 'Delivery' && (
            <div>
              <h3 className="text-sm font-semibold text-white mb-4">Delivery % History (Last 15 Days)</h3>
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={delivery} margin={{ top: 4, right: 4, bottom: 4, left: 0 }}>
                    <XAxis
                      dataKey="date"
                      tick={{ fill: '#71717a', fontSize: 10 }}
                      tickLine={false}
                      axisLine={false}
                      tickFormatter={(d) => d.slice(5)}
                    />
                    <YAxis
                      tick={{ fill: '#71717a', fontSize: 10 }}
                      tickLine={false}
                      axisLine={false}
                      tickFormatter={(v) => `${v}%`}
                    />
                    <Tooltip
                      contentStyle={{ background: '#18181b', border: '1px solid #27272a', borderRadius: 8 }}
                      labelStyle={{ color: '#a1a1aa', fontSize: 11 }}
                      formatter={(v: any) => [`${Number(v).toFixed(1)}%`, 'Delivery %']}
                    />
                    <Bar dataKey="deliveryPercent" radius={[4, 4, 0, 0]}>
                      {delivery.map((d, i) => (
                        <Cell key={i} fill={d.deliveryPercent >= 50 ? '#10b981' : d.deliveryPercent >= 35 ? '#eab308' : '#ef4444'} />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
              <div className="mt-4 overflow-x-auto">
                <table className="w-full text-xs">
                  <thead>
                    <tr className="text-zinc-500 border-b border-white/5">
                      <th className="py-2 text-left">Date</th>
                      <th className="py-2 text-right">Price</th>
                      <th className="py-2 text-right">Total Vol</th>
                      <th className="py-2 text-right">Del Qty</th>
                      <th className="py-2 text-right">Del %</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/5">
                    {delivery.map((d, i) => (
                      <tr key={i} className="text-zinc-300">
                        <td className="py-2">{d.date}</td>
                        <td className="py-2 text-right num">₹{d.price.toFixed(2)}</td>
                        <td className="py-2 text-right num">{d.totalVolume.toLocaleString('en-IN')}</td>
                        <td className="py-2 text-right num">{d.deliveryQty.toLocaleString('en-IN')}</td>
                        <td className={cn('py-2 text-right num font-semibold', d.deliveryPercent >= 50 ? 'text-emerald-400' : d.deliveryPercent <= 30 ? 'text-red-400' : 'text-yellow-400')}>
                          {d.deliveryPercent.toFixed(1)}%
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {activeTab === 'Institutional' && (
            <div className="space-y-4">
              <h3 className="text-sm font-semibold text-white">Shareholding Pattern</h3>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                {[
                  { label: 'Promoter', value: stock.promoterHolding, color: '#8b5cf6' },
                  { label: 'FII', value: stock.fiiHolding, color: '#06b6d4' },
                  { label: 'DII', value: stock.diiHolding, color: '#10b981' },
                  { label: 'Public', value: stock.publicHolding, color: '#eab308' },
                ].map((item) => (
                  <div key={item.label} className="p-4 rounded-xl bg-white/5 border border-white/10 space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-xs text-zinc-500">{item.label}</span>
                      <span className="num text-base font-bold text-white">{item.value?.toFixed(2)}%</span>
                    </div>
                    <div className="h-1.5 bg-zinc-800 rounded-full overflow-hidden">
                      <div className="h-full rounded-full" style={{ width: `${item.value}%`, backgroundColor: item.color }} />
                    </div>
                  </div>
                ))}
              </div>
              <p className="text-sm text-zinc-500 text-center mt-4">
                View full bulk/block deals in the{' '}
                <a href="/institutional" className="text-violet-400 hover:underline">
                  Institutional Activity
                </a>{' '}
                section.
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
