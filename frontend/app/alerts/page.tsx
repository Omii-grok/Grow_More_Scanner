'use client';

import { useState } from 'react';
import { Bell, Plus, X, Mail, MessageSquare, ToggleLeft, ToggleRight, Clock } from 'lucide-react';
import { cn } from '@/lib/utils';

interface Alert {
  id: string;
  symbol: string;
  type: 'Price' | 'RSI' | 'Volume' | 'Breakout';
  condition: 'Above' | 'Below' | 'Crosses Above' | 'Crosses Below';
  value: number;
  channel: 'Telegram' | 'Email' | 'Both';
  active: boolean;
  triggeredAt?: string;
}

interface TriggeredAlert extends Alert {
  triggeredAt: string;
  triggeredValue: number;
}

const ALERT_TYPES = ['Price', 'RSI', 'Volume', 'Breakout'] as const;
const CONDITIONS = ['Above', 'Below', 'Crosses Above', 'Crosses Below'] as const;
const CHANNELS = ['Telegram', 'Email', 'Both'] as const;

const MOCK_ALERTS: Alert[] = [
  { id: '1', symbol: 'RELIANCE', type: 'Price', condition: 'Above', value: 2900, channel: 'Telegram', active: true },
  { id: '2', symbol: 'INFY', type: 'RSI', condition: 'Below', value: 30, channel: 'Email', active: true },
  { id: '3', symbol: 'HDFCBANK', type: 'Volume', condition: 'Above', value: 5000000, channel: 'Both', active: false },
  { id: '4', symbol: 'TCS', type: 'Breakout', condition: 'Crosses Above', value: 3500, channel: 'Telegram', active: true },
];

const MOCK_HISTORY: TriggeredAlert[] = [
  { id: 'h1', symbol: 'BAJFINANCE', type: 'Price', condition: 'Above', value: 7000, channel: 'Telegram', active: false, triggeredAt: new Date(Date.now() - 2 * 3600000).toISOString(), triggeredValue: 7234.5 },
  { id: 'h2', symbol: 'ICICIBANK', type: 'RSI', condition: 'Above', value: 70, channel: 'Email', active: false, triggeredAt: new Date(Date.now() - 86400000).toISOString(), triggeredValue: 72.3 },
  { id: 'h3', symbol: 'AXISBANK', type: 'Price', condition: 'Below', value: 1100, channel: 'Both', active: false, triggeredAt: new Date(Date.now() - 2 * 86400000).toISOString(), triggeredValue: 1098.3 },
];

function ChannelIcon({ channel }: { channel: string }) {
  if (channel === 'Telegram')
    return (
      <div className="flex items-center gap-1 text-cyan-400">
        <MessageSquare className="w-3.5 h-3.5" />
        <span className="text-xs">Telegram</span>
      </div>
    );
  if (channel === 'Email')
    return (
      <div className="flex items-center gap-1 text-violet-400">
        <Mail className="w-3.5 h-3.5" />
        <span className="text-xs">Email</span>
      </div>
    );
  return (
    <div className="flex items-center gap-1 text-zinc-400">
      <MessageSquare className="w-3.5 h-3.5" />
      <Mail className="w-3.5 h-3.5" />
      <span className="text-xs">Both</span>
    </div>
  );
}

export default function AlertsPage() {
  const [alerts, setAlerts] = useState<Alert[]>(MOCK_ALERTS);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({
    symbol: '',
    type: 'Price' as Alert['type'],
    condition: 'Above' as Alert['condition'],
    value: '',
    channel: 'Telegram' as Alert['channel'],
  });

  const addAlert = () => {
    if (!form.symbol || !form.value) return;
    const newAlert: Alert = {
      id: Date.now().toString(),
      symbol: form.symbol.toUpperCase(),
      type: form.type,
      condition: form.condition,
      value: Number(form.value),
      channel: form.channel,
      active: true,
    };
    setAlerts((prev) => [newAlert, ...prev]);
    setForm({ symbol: '', type: 'Price', condition: 'Above', value: '', channel: 'Telegram' });
    setShowForm(false);
  };

  const toggleAlert = (id: string) => {
    setAlerts((prev) => prev.map((a) => (a.id === id ? { ...a, active: !a.active } : a)));
  };

  const removeAlert = (id: string) => {
    setAlerts((prev) => prev.filter((a) => a.id !== id));
  };

  const activeAlerts = alerts.filter((a) => a.active);
  const inactiveAlerts = alerts.filter((a) => !a.active);

  return (
    <div className="p-6 space-y-5 min-h-full">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-amber-500/15 border border-amber-500/20 flex items-center justify-center">
            <Bell className="w-4.5 h-4.5 text-amber-400" />
          </div>
          <div>
            <h1 className="text-xl font-bold text-white">Alerts</h1>
            <p className="text-sm text-zinc-500">{activeAlerts.length} active alerts</p>
          </div>
        </div>
        <button
          onClick={() => setShowForm(!showForm)}
          className="flex items-center gap-2 px-4 py-2 rounded-xl bg-violet-600 hover:bg-violet-500 text-white text-sm font-semibold transition-all"
        >
          <Plus className="w-4 h-4" /> Create Alert
        </button>
      </div>

      {/* Create Alert Form */}
      {showForm && (
        <div className="glass-card border border-white/5 p-5 animate-slide-up">
          <h3 className="text-sm font-semibold text-white mb-4">New Alert</h3>
          <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
            <div>
              <label className="text-xs text-zinc-500 mb-1 block">Symbol</label>
              <input
                type="text"
                placeholder="RELIANCE"
                value={form.symbol}
                onChange={(e) => setForm((f) => ({ ...f, symbol: e.target.value.toUpperCase() }))}
                className="w-full bg-zinc-900 border border-white/10 rounded-lg px-3 py-2 text-sm text-white placeholder-zinc-600 outline-none focus:border-violet-500/50"
              />
            </div>
            <div>
              <label className="text-xs text-zinc-500 mb-1 block">Alert Type</label>
              <select
                value={form.type}
                onChange={(e) => setForm((f) => ({ ...f, type: e.target.value as Alert['type'] }))}
                className="w-full bg-zinc-900 border border-white/10 rounded-lg px-3 py-2 text-sm text-white outline-none"
              >
                {ALERT_TYPES.map((t) => <option key={t} value={t}>{t}</option>)}
              </select>
            </div>
            <div>
              <label className="text-xs text-zinc-500 mb-1 block">Condition</label>
              <select
                value={form.condition}
                onChange={(e) => setForm((f) => ({ ...f, condition: e.target.value as Alert['condition'] }))}
                className="w-full bg-zinc-900 border border-white/10 rounded-lg px-3 py-2 text-sm text-white outline-none"
              >
                {CONDITIONS.map((c) => <option key={c} value={c}>{c}</option>)}
              </select>
            </div>
            <div>
              <label className="text-xs text-zinc-500 mb-1 block">Value</label>
              <input
                type="number"
                placeholder="2900"
                value={form.value}
                onChange={(e) => setForm((f) => ({ ...f, value: e.target.value }))}
                className="w-full bg-zinc-900 border border-white/10 rounded-lg px-3 py-2 text-sm text-white placeholder-zinc-600 outline-none focus:border-violet-500/50"
              />
            </div>
            <div>
              <label className="text-xs text-zinc-500 mb-1 block">Channel</label>
              <select
                value={form.channel}
                onChange={(e) => setForm((f) => ({ ...f, channel: e.target.value as Alert['channel'] }))}
                className="w-full bg-zinc-900 border border-white/10 rounded-lg px-3 py-2 text-sm text-white outline-none"
              >
                {CHANNELS.map((c) => <option key={c} value={c}>{c}</option>)}
              </select>
            </div>
          </div>
          <div className="flex gap-2 mt-4">
            <button onClick={addAlert} className="px-4 py-2 rounded-lg bg-violet-600 hover:bg-violet-500 text-white text-sm font-semibold transition-colors">
              Create
            </button>
            <button onClick={() => setShowForm(false)} className="px-4 py-2 rounded-lg bg-white/5 text-zinc-400 text-sm transition-colors hover:bg-white/10">
              Cancel
            </button>
          </div>
        </div>
      )}

      {/* Active Alerts */}
      <div className="glass-card border border-white/5 overflow-hidden">
        <div className="px-5 py-4 border-b border-white/5 flex items-center gap-2">
          <div className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
          <h2 className="text-sm font-semibold text-white">Active Alerts</h2>
          <span className="ml-auto text-xs text-zinc-500">{activeAlerts.length}</span>
        </div>
        <div className="divide-y divide-white/5">
          {activeAlerts.length === 0 && (
            <p className="px-5 py-10 text-center text-zinc-600 text-sm">No active alerts. Create one above.</p>
          )}
          {activeAlerts.map((alert) => (
            <div key={alert.id} className="flex items-center gap-4 px-5 py-3 hover:bg-white/5 transition-colors">
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="font-bold text-white text-sm">{alert.symbol}</span>
                  <span className="text-xs px-2 py-0.5 rounded bg-violet-500/15 text-violet-400 border border-violet-500/20">{alert.type}</span>
                  <span className="text-xs text-zinc-400">{alert.condition}</span>
                  <span className="num text-xs font-bold text-white">{alert.value.toLocaleString('en-IN')}</span>
                </div>
              </div>
              <ChannelIcon channel={alert.channel} />
              <button onClick={() => toggleAlert(alert.id)} className="text-emerald-400 hover:text-emerald-300 transition-colors">
                <ToggleRight className="w-6 h-6" />
              </button>
              <button onClick={() => removeAlert(alert.id)} className="text-zinc-600 hover:text-red-400 transition-colors">
                <X className="w-4 h-4" />
              </button>
            </div>
          ))}
        </div>
      </div>

      {/* Inactive Alerts */}
      {inactiveAlerts.length > 0 && (
        <div className="glass-card border border-white/5 overflow-hidden">
          <div className="px-5 py-4 border-b border-white/5">
            <h2 className="text-sm font-semibold text-zinc-400">Paused Alerts</h2>
          </div>
          <div className="divide-y divide-white/5">
            {inactiveAlerts.map((alert) => (
              <div key={alert.id} className="flex items-center gap-4 px-5 py-3 opacity-50 hover:opacity-70 transition-opacity">
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="font-bold text-white text-sm">{alert.symbol}</span>
                    <span className="text-xs text-zinc-500">{alert.type} {alert.condition} {alert.value.toLocaleString('en-IN')}</span>
                  </div>
                </div>
                <button onClick={() => toggleAlert(alert.id)} className="text-zinc-600 hover:text-zinc-400 transition-colors">
                  <ToggleLeft className="w-6 h-6" />
                </button>
                <button onClick={() => removeAlert(alert.id)} className="text-zinc-700 hover:text-red-400 transition-colors">
                  <X className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Alert History */}
      <div className="glass-card border border-white/5 overflow-hidden">
        <div className="px-5 py-4 border-b border-white/5 flex items-center gap-2">
          <Clock className="w-4 h-4 text-zinc-500" />
          <h2 className="text-sm font-semibold text-white">Alert History</h2>
        </div>
        <div className="divide-y divide-white/5">
          {MOCK_HISTORY.map((alert) => (
            <div key={alert.id} className="flex items-center gap-4 px-5 py-3">
              <div className="w-1.5 h-1.5 rounded-full bg-amber-400 flex-shrink-0" />
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="font-bold text-white text-sm">{alert.symbol}</span>
                  <span className="text-xs text-zinc-400">{alert.type} {alert.condition} {alert.value.toLocaleString('en-IN')}</span>
                  <span className="num text-xs text-amber-400 font-semibold">→ {alert.triggeredValue.toLocaleString('en-IN')}</span>
                </div>
                <p className="text-[11px] text-zinc-600 mt-0.5">
                  Triggered {new Date(alert.triggeredAt).toLocaleString('en-IN', { timeZone: 'Asia/Kolkata' })}
                </p>
              </div>
              <ChannelIcon channel={alert.channel} />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
