const API = 'http://localhost:8000';

// ─── Types ────────────────────────────────────────────────────────────────────
export interface StockDetail {
  symbol: string; name: string; sector: string; industry?: string;
  price: number; change: number; changePercent: number;
  volume: number; avgVolume?: number; rsi?: number; emaTrend?: string;
  swingScore?: number; signal?: string; marketCap?: number;
  deliveryPercent?: number; high52w?: number; low52w?: number;
  pe?: number; pb?: number; eps?: number; dividendYield?: number;
  roe?: number; debtToEquity?: number; promoterHolding?: number;
  fiiHolding?: number; diiHolding?: number; publicHolding?: number;
  description?: string;
}

export interface IndicatorData {
  rsi: number; ema20: number; ema50: number; ema200: number;
  macd: number; macdSignal: number; macdHistogram: number;
  supertrend: string; supertrendValue: number;
  bbUpper: number; bbMiddle: number; bbLower: number;
  atr: number; obv?: number; volumeRatio?: number;
  closeVsEma20: string; closeVsEma50: string; closeVsEma200: string;
  overallSignal: string; confidence: number;
}

export interface ResearchReport {
  symbol: string; name?: string; verdict: string; confidence: number;
  business?: string; technical?: string; financial?: string; risk?: string;
  bullCase?: string; bearCase?: string;
  entry?: number; target?: number; stopLoss?: number;
  generatedAt: string;
}

export interface DeliveryData {
  date: string; deliveryQty: number; deliveryPercent: number;
  totalVolume: number; price: number;
}

// ─── API helpers ─────────────────────────────────────────────────────────────
async function get<T>(path: string): Promise<T> {
  const res = await fetch(`${API}${path}`);
  if (!res.ok) throw new Error(`API error ${res.status}`);
  return res.json();
}

export const stocksAPI = {
  getList: (params?: Record<string, string>) => {
    const q = params ? '?' + new URLSearchParams(params).toString() : '';
    return get<{ items: any[]; total: number }>(`/api/stocks${q}`);
  },
  getDetail: (symbol: string) => get<StockDetail>(`/api/stocks/${symbol}`),
  getIndicators: (symbol: string) => get<IndicatorData>(`/api/stocks/${symbol}/indicators`),
  getDelivery: (symbol: string) => get<DeliveryData[]>(`/api/stocks/${symbol}/delivery`),
  getPrices: (symbol: string, days = 365) => get<any[]>(`/api/stocks/${symbol}/prices?days=${days}`),
};

export const researchAPI = {
  get: (symbol: string) => get<ResearchReport>(`/api/research/${symbol}`),
  refresh: (symbol: string) =>
    fetch(`${API}/api/research/${symbol}/refresh`, { method: 'POST' }).then(r => r.json()),
};

export const marketAPI = {
  indices: () => get<any[]>('/api/market/indices'),
  stats: () => get<any>('/api/market/stats'),
  breadth: () => get<any>('/api/market/breadth'),
};

// ─── Scanner ──────────────────────────────────────────────────────────────────
export interface ScanCondition {
  indicator: string;
  operator: string;
  value: number | string;
}

export interface ScanResult {
  symbol: string;
  name?: string;
  sector?: string;
  close?: number;
  change_pct?: number;
  volume?: number;
  rsi_14?: number;
  delivery_pct?: number;
  total_score?: number;
  signal?: string;
  [key: string]: any;
}

export const scannerAPI = {
  runScan: (body: { conditions: ScanCondition[] }) =>
    fetch(`${API}/api/scanner/run`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    }).then(r => r.json()).then(d => d.results || d || []),

  runPreset: (name: string) =>
    fetch(`${API}/api/scanner/result/${name}`)
      .then(r => r.json())
      .then(d => d.results || d || []),

  getPresets: () => get<any[]>('/api/scanner/presets'),
};

