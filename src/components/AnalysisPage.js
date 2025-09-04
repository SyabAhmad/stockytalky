import React, { useState, useEffect, useMemo } from 'react';
import Header from './Header';
import Footer from './Footer';
import { fetchPortfolio } from '../services/portfolio';
import {
  ResponsiveContainer,
  ComposedChart,
  Area,
  Line,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
} from 'recharts';

const API_BASE_URL = process.env.REACT_APP_API_BASE_URL || 'http://localhost:8000';

/**
 * Simple SMA helper
 */
const computeSMA = (data = [], window = 7, valueKey = 'price_usd') => {
  const out = [];
  let sum = 0;
  for (let i = 0; i < data.length; i++) {
    const v = Number(data[i][valueKey]) || 0;
    sum += v;
    if (i >= window) sum -= Number(data[i - window][valueKey]) || 0;
    out.push(i >= window - 1 ? +(sum / window) : null);
  }
  return out;
};

// Custom tooltip component
const CustomTooltip = ({ active, payload, label }) => {
  if (active && payload && payload.length) {
    return (
      <div className="bg-dark-800 border border-app-border p-3 rounded-lg shadow-lg">
        <p className="text-app-text font-medium">{label}</p>
        {payload.map((entry, index) => (
          <p key={index} className="text-sm" style={{ color: entry.color }}>
            {entry.name}: {entry.name === 'Price' ? `$${entry.value.toLocaleString()}` : 
              entry.name === 'Volume' ? `$${entry.value.toLocaleString()}` : 
              `$${entry.value.toFixed(2)}`}
          </p>
        ))}
      </div>
    );
  }
  return null;
};

const AnalysisPage = () => {
  const [assets, setAssets] = useState([]);
  const [selected, setSelected] = useState(null);
  const [history, setHistory] = useState([]);
  const [loadingAssets, setLoadingAssets] = useState(true);
  const [loadingHistory, setLoadingHistory] = useState(false);
  const [error, setError] = useState('');

  // Chart toggles
  const [showSMA7, setShowSMA7] = useState(true);
  const [showSMA30, setShowSMA30] = useState(true);
  const [showVolume, setShowVolume] = useState(true);

  useEffect(() => {
    let mounted = true;
    const load = async () => {
      setLoadingAssets(true);
      try {
        const p = await fetchPortfolio();
        if (!mounted) return;
        const raw = Array.isArray(p) ? p : [];

        const map = new Map();
        raw.forEach((asset) => {
          const sym = (asset.symbol || '').toUpperCase();
          const amount = Number(asset.amount) || 0;
          const price = asset.price_usd != null ? Number(asset.price_usd) : null;
          const name = asset.name || '';
          const pct = asset.percent_change_24h != null ? Number(asset.percent_change_24h) : 0;
          const mcap = asset.market_cap_usd != null ? Number(asset.market_cap_usd) : null;

          if (!map.has(sym)) {
            map.set(sym, { 
              symbol: sym, 
              name, 
              amount, 
              price_usd: price, 
              percent_change_24h: pct, 
              market_cap_usd: mcap,
              value: amount * (price || 0)
            });
          } else {
            const e = map.get(sym);
            e.amount = (e.amount || 0) + amount;
            e.value = e.amount * (price || e.price_usd || 0);
            if (price !== null) e.price_usd = price;
            if (mcap !== null) e.market_cap_usd = mcap;
            if (asset.percent_change_24h != null) e.percent_change_24h = pct;
          }
        });
        
        const grouped = Array.from(map.values())
          .sort((a,b) => b.value - a.value);

        setAssets(grouped);
        if (grouped.length > 0) setSelected((prev) => prev || grouped[0].symbol);
      } catch (e) {
        console.error(e);
        if (mounted) setError('Failed to load portfolio');
      } finally {
        if (mounted) setLoadingAssets(false);
      }
    };
    load();
    return () => {
      mounted = false;
    };
  }, []);

  useEffect(() => {
    if (!selected) {
      setHistory([]);
      return;
    }
    let mounted = true;
    const loadHistory = async (symbol) => {
      setLoadingHistory(true);
      setError('');
      try {
        const url = `${API_BASE_URL}/api/crypto/history?symbol=${encodeURIComponent(symbol)}`;
        const res = await fetch(url, { credentials: 'include' });
        const text = await res.text();
        if (!res.ok) {
          throw new Error(`History fetch failed ${res.status}: ${text}`);
        }
        const json = JSON.parse(text);
        const normalized = (Array.isArray(json) ? json : []).map((d) => ({
          date: d.date || d.time || d.timestamp || '',
          price_usd: Number(d.price_usd ?? d.price ?? d.close ?? 0),
          volume_24h: Number(d.volume_24h ?? d.volume ?? 0),
        }));
        if (mounted) setHistory(normalized);
      } catch (e) {
        console.error('loadHistory error:', e);
        if (mounted) setError(e?.message || 'Failed to load history');
      } finally {
        if (mounted) setLoadingHistory(false);
      }
    };
    loadHistory(selected);
    return () => {
      mounted = false;
    };
  }, [selected]);

  const sma7 = useMemo(() => computeSMA(history, 7), [history]);
  const sma30 = useMemo(() => computeSMA(history, 30), [history]);

  const chartData = useMemo(() => {
    return history.map((d, i) => ({
      ...d,
      sma7: sma7[i] ?? null,
      sma30: sma30[i] ?? null,
      xLabel: d.date,
    }));
  }, [history, sma7, sma30]);

  // Calculate additional stats
  const latestData = chartData[chartData.length - 1] || {};
  const previousData = chartData[chartData.length - 2] || {};
  const priceChange = latestData.price_usd - previousData.price_usd;
  const priceChangePercent = previousData.price_usd ? 
    (priceChange / previousData.price_usd * 100) : 0;

  return (
    <>
      <Header />
      <section className="bg-gradient-to-br from-dark-900 via-dark-800 to-primary-900 min-h-screen py-8">
        <div className="max-w-7xl mx-auto px-4">
          <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-8">
            <div>
              <h1 className="text-4xl md:text-5xl font-bold text-white tracking-tight">
                Coin Analysis
              </h1>
              <p className="text-muted-text mt-2">
                Track and analyze your cryptocurrency portfolio performance
              </p>
            </div>
            <div className="mt-4 md:mt-0">
              <div className="bg-dark-800 rounded-full px-4 py-2 flex items-center">
                <div className="w-3 h-3 rounded-full bg-green-500 mr-2 animate-pulse"></div>
                <span className="text-app-text">Live Market Data</span>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
            {/* Left: list of assets */}
            <div className="lg:col-span-1 bg-card-bg rounded-2xl shadow-xl border border-app-border p-5">
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-xl font-bold text-app-text">My Assets</h2>
                <span className="bg-primary-600 text-white text-xs px-2 py-1 rounded-full">
                  {assets.length} coins
                </span>
              </div>

              {loadingAssets ? (
                <div className="flex justify-center items-center h-64">
                  <div className="animate-spin rounded-full h-10 w-10 border-t-2 border-b-2 border-primary-500"></div>
                </div>
              ) : assets.length === 0 ? (
                <div className="text-muted-text text-center py-10">
                  <div className="text-5xl mb-3">📊</div>
                  <p>No assets to analyze</p>
                </div>
              ) : (
                <div className="space-y-3 max-h-[60vh] overflow-y-auto pr-2 custom-scrollbar">
                  {assets.map((a) => (
                    <div
                      key={a.symbol}
                      className={`p-4 rounded-xl cursor-pointer transition-all duration-200 ${
                        selected === a.symbol 
                          ? 'bg-primary-600 shadow-lg transform scale-[1.02]' 
                          : 'bg-dark-800 hover:bg-dark-700'
                      }`}
                      onClick={() => setSelected(a.symbol)}
                    >
                      <div className="flex justify-between items-start">
                        <div>
                          <div className="font-bold text-app-text">{a.symbol}</div>
                          <div className="text-sm text-muted-text truncate max-w-[120px]">{a.name}</div>
                        </div>
                        <div className="text-right">
                          <div className="font-bold text-app-text">
                            ${(a.value || 0).toLocaleString(undefined, { maximumFractionDigits: 2 })}
                          </div>
                          <div className="text-xs text-muted-text">
                            {a.amount.toLocaleString(undefined, { maximumFractionDigits: 4 })} units
                          </div>
                        </div>
                      </div>
                      {a.percent_change_24h !== undefined && (
                        <div className={`text-xs mt-2 flex items-center ${
                          a.percent_change_24h >= 0 ? 'text-green-500' : 'text-red-500'
                        }`}>
                          <span>
                            {a.percent_change_24h >= 0 ? '▲' : '▼'} 
                            {Math.abs(a.percent_change_24h).toFixed(2)}%
                          </span>
                          <span className="ml-2">24h</span>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Right: chart and details */}
            <div className="lg:col-span-3 bg-card-bg rounded-2xl shadow-xl border border-app-border p-6">
              <div className="flex flex-col md:flex-row md:items-center justify-between mb-6 gap-4">
                <div>
                  <h3 className="text-2xl font-bold text-app-text flex items-center">
                    {selected ? (
                      <>
                        <span className="bg-primary-600 w-8 h-8 rounded-full flex items-center justify-center mr-3">
                          {selected.charAt(0)}
                        </span>
                        {selected}
                      </>
                    ) : (
                      'Select a coin'
                    )}
                  </h3>
                  <div className="text-sm text-muted-text mt-1">
                    Historical price analysis and performance metrics
                  </div>
                </div>

                <div className="flex flex-wrap gap-2">
                  <button 
                    onClick={() => setShowSMA7(!showSMA7)}
                    className={`px-3 py-1.5 rounded-full text-sm font-medium transition-colors ${
                      showSMA7 
                        ? 'bg-amber-500/20 text-amber-400 border border-amber-500/30' 
                        : 'bg-dark-800 text-muted-text hover:bg-dark-700'
                    }`}
                  >
                    SMA 7
                  </button>
                  <button 
                    onClick={() => setShowSMA30(!showSMA30)}
                    className={`px-3 py-1.5 rounded-full text-sm font-medium transition-colors ${
                      showSMA30 
                        ? 'bg-blue-500/20 text-blue-400 border border-blue-500/30' 
                        : 'bg-dark-800 text-muted-text hover:bg-dark-700'
                    }`}
                  >
                    SMA 30
                  </button>
                  <button 
                    onClick={() => setShowVolume(!showVolume)}
                    className={`px-3 py-1.5 rounded-full text-sm font-medium transition-colors ${
                      showVolume 
                        ? 'bg-cyan-500/20 text-cyan-400 border border-cyan-500/30' 
                        : 'bg-dark-800 text-muted-text hover:bg-dark-700'
                    }`}
                  >
                    Volume
                  </button>
                </div>
              </div>

              <div className="border border-app-border rounded-xl p-4 min-h-[400px] bg-gradient-to-br from-dark-900/50 to-dark-800/50">
                {loadingHistory ? (
                  <div className="flex flex-col items-center justify-center h-96">
                    <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-primary-500 mb-4"></div>
                    <p className="text-muted-text">Loading market data...</p>
                  </div>
                ) : error ? (
                  <div className="flex flex-col items-center justify-center h-96 text-center p-4">
                    <div className="text-5xl mb-4">⚠️</div>
                    <p className="text-red-400 text-lg mb-2">Error loading data</p>
                    <p className="text-muted-text">{error}</p>
                    <button 
                      onClick={() => window.location.reload()}
                      className="mt-4 px-4 py-2 bg-primary-600 hover:bg-primary-700 rounded-lg transition-colors"
                    >
                      Retry
                    </button>
                  </div>
                ) : chartData.length === 0 ? (
                  <div className="flex flex-col items-center justify-center h-96 text-center">
                    <div className="text-5xl mb-4">📉</div>
                    <p className="text-muted-text text-lg">No historical data available for {selected}</p>
                  </div>
                ) : (
                  <>
                    <div className="h-80">
                      <ResponsiveChart 
                        data={chartData} 
                        showSMA7={showSMA7} 
                        showSMA30={showSMA30} 
                        showVolume={showVolume} 
                      />
                    </div>

                    {/* Stats cards */}
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mt-6">
                      <div className="bg-dark-800/50 backdrop-blur rounded-xl p-4 border border-app-border">
                        <div className="text-sm text-muted-text mb-1">Current Price</div>
                        <div className="text-2xl font-bold text-app-text">
                          ${latestData.price_usd?.toLocaleString(undefined, { maximumFractionDigits: 2 })}
                        </div>
                        <div className={`text-sm mt-1 flex items-center ${
                          priceChange >= 0 ? 'text-green-500' : 'text-red-500'
                        }`}>
                          <span>
                            {priceChange >= 0 ? '▲' : '▼'} 
                            ${Math.abs(priceChange || 0).toFixed(2)} 
                            ({priceChangePercent.toFixed(2)}%)
                          </span>
                          <span className="ml-2">vs yesterday</span>
                        </div>
                      </div>
                      
                      <div className="bg-dark-800/50 backdrop-blur rounded-xl p-4 border border-app-border">
                        <div className="text-sm text-muted-text mb-1">24h Volume</div>
                        <div className="text-2xl font-bold text-app-text">
                          ${(latestData.volume_24h || 0).toLocaleString(undefined, { maximumFractionDigits: 0 })}
                        </div>
                        <div className="text-sm text-muted-text mt-1">
                          Market activity indicator
                        </div>
                      </div>
                      
                      <div className="bg-dark-800/50 backdrop-blur rounded-xl p-4 border border-app-border">
                        <div className="text-sm text-muted-text mb-1">Market Position</div>
                        <div className="text-2xl font-bold text-app-text">
                          #{assets.findIndex(a => a.symbol === selected) + 1}
                        </div>
                        <div className="text-sm text-muted-text mt-1">
                          of {assets.length} assets in portfolio
                        </div>
                      </div>
                    </div>
                  </>
                )}
              </div>
            </div>
          </div>
        </div>
      </section>
      <Footer />
    </>
  );
};

const ResponsiveChart = ({ data, showSMA7, showSMA30, showVolume }) => {
  if (!Array.isArray(data) || data.length === 0) return null;
  const maxVolume = Math.max(1, ...data.map((d) => Number(d.volume_24h || d.volume || 0)));
  
  return (
    <ResponsiveContainer width="100%" height="100%">
      <ComposedChart data={data} margin={{ top: 10, right: 30, left: 20, bottom: 30 }}>
        <CartesianGrid stroke="#2b2f36" strokeDasharray="4 4" vertical={false} />
        <XAxis 
          dataKey="xLabel" 
          tick={{ fill: '#94a3b8', fontSize: 12 }}
          tickFormatter={(v) => (typeof v === 'string' ? v.slice(0, 10) : v)}
          tickMargin={10}
        />
        <YAxis 
          yAxisId="left" 
          tick={{ fill: '#94a3b8', fontSize: 12 }}
          tickFormatter={(v) => `$${v.toLocaleString()}`}
          domain={['auto', 'auto']}
          tickMargin={10}
        />
        <YAxis 
          yAxisId="right" 
          orientation="right" 
          domain={[0, maxVolume * 3]}
          hide={!showVolume}
          tick={{ fill: '#94a3b8', fontSize: 12 }}
          tickMargin={10}
        />
        <Tooltip content={<CustomTooltip />} />
        <Legend 
          verticalAlign="top" 
          height={40}
          wrapperStyle={{ paddingBottom: '10px' }}
        />
        <Area 
          yAxisId="left" 
          type="monotone" 
          dataKey="price_usd" 
          stroke="#16c784" 
          fill="url(#priceGradient)" 
          strokeWidth={2}
          dot={false} 
          name="Price" 
        />
        {showSMA7 && (
          <Line 
            yAxisId="left" 
            type="monotone" 
            dataKey="sma7" 
            stroke="#ffb86b" 
            strokeWidth={2}
            dot={false} 
            name="SMA7" 
          />
        )}
        {showSMA30 && (
          <Line 
            yAxisId="left" 
            type="monotone" 
            dataKey="sma30" 
            stroke="#6ea8fe" 
            strokeWidth={2}
            dot={false} 
            name="SMA30" 
          />
        )}
        {showVolume && (
          <Bar 
            yAxisId="right" 
            dataKey="volume_24h" 
            barSize={8} 
            fill="#3b82f6" 
            fillOpacity={0.3} 
            name="Volume" 
            radius={[2, 2, 0, 0]}
          />
        )}
        <defs>
          <linearGradient id="priceGradient" x1="0" y1="0" x2="0" y2="1">
            <stop offset="5%" stopColor="#16c784" stopOpacity={0.4}/>
            <stop offset="95%" stopColor="#16c784" stopOpacity={0.05}/>
          </linearGradient>
        </defs>
      </ComposedChart>
    </ResponsiveContainer>
  );
};

export default AnalysisPage;