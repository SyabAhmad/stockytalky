import React, { useEffect, useState, useCallback } from 'react';
import { fetchCryptoData, fetchCryptoHistoryPoints } from '../services/api';
import { 
  AreaChart, Area, XAxis, YAxis, Tooltip, ResponsiveContainer, 
  CartesianGrid, ReferenceLine, Brush, ReferenceArea, ComposedChart, Bar, Line, Legend
} from 'recharts';
import Header from './Header';
import Footer from './Footer';
import { useNavigate } from 'react-router-dom';
import { format } from 'date-fns';
import { debounce } from 'lodash';

const MarketPage = () => {
  const [cryptos, setCryptos] = useState([]);
  const [selected, setSelected] = useState(null);
  const [history, setHistory] = useState([]);
  const [loading, setLoading] = useState(true);
  const [sortBy, setSortBy] = useState('name');
  const [sortOrder, setSortOrder] = useState('asc');
  const [showAll, setShowAll] = useState(false);
  const [search, setSearch] = useState('');
  const navigate = useNavigate();
  const [timeframe, setTimeframe] = useState('30d');
  const [chartType, setChartType] = useState('area');
  const [indicator, setIndicator] = useState('price');
  const [zoomDomain, setZoomDomain] = useState(null);
  const [hoveredPoint, setHoveredPoint] = useState(null);
  const [prediction, setPrediction] = useState(null);
  const [isPredicting, setIsPredicting] = useState(false);

  // NEW: toggles for added indicators
  const [showSMA7, setShowSMA7] = useState(true);
  const [showSMA30, setShowSMA30] = useState(true);
  const [showVolume, setShowVolume] = useState(true);
  const [showPrediction, setShowPrediction] = useState(true);

  useEffect(() => {
    const load = async () => {
      setLoading(true);
      const data = await fetchCryptoData(50);
      setCryptos(data);
      setSelected(data[0]?.symbol || null);
      setLoading(false);
    };
    load();
  }, []);

  useEffect(() => {
    if (!selected) return;
    
    const loadHistory = async () => {
      let days;
      switch(timeframe) {
        case '24h': days = 1; break;
        case '7d': days = 7; break;
        case '30d': days = 30; break;
        case '90d': days = 90; break;
        case '1y': days = 365; break;
        default: days = 30;
      }
      
      const data = await fetchCryptoHistoryPoints(selected, days);
      setHistory(Array.isArray(data) ? data : []);
      setZoomDomain(null);
    };
    
    loadHistory();
  }, [selected, timeframe]);

  const predictFuture = useCallback(debounce(async () => {
    if (!selected || !history.length) return;
    
    setIsPredicting(true);
    await new Promise(resolve => setTimeout(resolve, 1000));
    
    const lastPrice = history[history.length - 1].price_usd;
    const predictionData = Array(7).fill(0).map((_, i) => ({
      date: new Date(new Date().getTime() + (i + 1) * 24 * 3600 * 1000).toISOString(),
      price_usd: lastPrice * (1 + (Math.random() * 0.1 - 0.05)),
      predicted: true
    }));
    
    setPrediction(predictionData);
    setIsPredicting(false);
  }, 500), [selected, history]);

  const formatTooltip = (value, name, props) => {
    if (name === 'Price') {
      return `$${Number(value).toLocaleString(undefined, {maximumFractionDigits: 8})}`;
    }
    return value;
  };

  const formatXAxis = (dateStr) => {
    if (!dateStr) return '';
    const date = new Date(dateStr);
    
    switch(timeframe) {
      case '24h': return format(date, 'HH:mm');
      case '7d': return format(date, 'EEE HH:mm');
      case '30d': return format(date, 'MMM dd');
      case '90d': return format(date, 'MMM dd');
      case '1y': return format(date, 'MMM yyyy');
      default: return format(date, 'MMM dd');
    }
  };

  const getPriceChangeColor = (percentChange) => {
    const absChange = Math.abs(percentChange);
    if (percentChange > 0) {
      return absChange > 10 ? '#00ff00' : 
             absChange > 5 ? '#7cfc00' : '#90ee90';
    } else {
      return absChange > 10 ? '#ff0000' : 
             absChange > 5 ? '#ff6347' : '#ffa07a';
    }
  };

  const getSortedCryptos = () => {
    let filtered = cryptos;
    if (search.trim()) {
      filtered = filtered.filter(
        c =>
          c.name?.toLowerCase().includes(search.toLowerCase()) ||
          c.symbol?.toLowerCase().includes(search.toLowerCase())
      );
    }
    const sorted = [...filtered];
    sorted.sort((a, b) => {
      let valA, valB;
      switch (sortBy) {
        case 'name':
          valA = a.name?.toLowerCase() || '';
          valB = b.name?.toLowerCase() || '';
          break;
        case 'price':
          valA = a.price_usd ?? 0;
          valB = b.price_usd ?? 0;
          break;
        case 'percent':
          valA = a.percent_change_24h ?? 0;
          valB = b.percent_change_24h ?? 0;
          break;
        case 'volume':
          valA = a.volume_24h_usd ?? 0;
          valB = b.volume_24h_usd ?? 0;
          break;
        case 'marketcap':
          valA = a.market_cap_usd ?? 0;
          valB = b.market_cap_usd ?? 0;
          break;
        default:
          valA = a.name?.toLowerCase() || '';
          valB = b.name?.toLowerCase() || '';
      }
      if (valA < valB) return sortOrder === 'asc' ? -1 : 1;
      if (valA > valB) return sortOrder === 'asc' ? 1 : -1;
      return 0;
    });
    return sorted;
  };

  // NEW helpers: compute simple moving average
  const computeSMA = (arr, window) => {
    if (!arr || !arr.length) return [];
    const sma = [];
    let sum = 0;
    for (let i = 0; i < arr.length; i++) {
      const v = Number(arr[i].price_usd) || 0;
      sum += v;
      if (i >= window) {
        sum -= Number(arr[i - window].price_usd) || 0;
      }
      if (i >= window - 1) {
        sma.push({
          date: arr[i].date,
          [`sma${window}`]: sum / window
        });
      } else {
        sma.push({ date: arr[i].date, [`sma${window}`]: null });
      }
    }
    return sma;
  };

  // NEW: combine history + prediction and compute SMAs
  const buildCombinedData = () => {
    const real = Array.isArray(history) ? history.slice() : [];
    const pred = showPrediction && Array.isArray(prediction) ? prediction : [];
    // ensure date ordering
    const combined = [...real.map(d => ({ ...d, predicted: false })), ...pred.map(d => ({ ...d, predicted: true }))];
    // compute SMAs on real only (so SMA doesn't jump into predicted)
    const sma7 = computeSMA(real, 7);
    const sma30 = computeSMA(real, 30);

    // merge SMAs into combined by date (match by exact date string)
    const sma7Map = new Map(sma7.map(s => [s.date, s.sma7]));
    const sma30Map = new Map(sma30.map(s => [s.date, s.sma30]));
    const data = combined.map(row => ({
      ...row,
      sma7: sma7Map.get(row.date) ?? null,
      sma30: sma30Map.get(row.date) ?? null,
      volume: row.volume_24h ?? row.volume_24h_usd ?? 0
    }));
    return data;
  };

  // REPLACED renderChart: richer composed chart with volume, SMA lines, prediction styling
  const renderChart = () => {
    const data = buildCombinedData();
    if (!data || data.length === 0) return <div className="text-center text-muted-text py-20">No chart data</div>;
    const lastRealDataPoint = history[history.length - 1];

    // volume axis max to scale bars nicely
    const maxVolume = Math.max(1, ...data.map(d => Number(d.volume || 0)));

    return (
      <ResponsiveContainer width="100%" height={480}>
        <ComposedChart data={data} margin={{ top: 10, right: 30, left: 20, bottom: 20 }}>
          <defs>
            <linearGradient id="colorPrice" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#16c784" stopOpacity={0.28}/>
              <stop offset="60%" stopColor="#16c784" stopOpacity={0.06}/>
              <stop offset="100%" stopColor="#23272f" stopOpacity={0}/>
            </linearGradient>
            <linearGradient id="predictedLine" x1="0" y1="0" x2="1" y2="0">
              <stop offset="0%" stopColor="#8884d8" stopOpacity={1}/>
              <stop offset="100%" stopColor="#6a5acd" stopOpacity={0.6}/>
            </linearGradient>
          </defs>

          <CartesianGrid strokeDasharray="3 3" stroke="#2b2f36" />
          <XAxis dataKey="date" tickFormatter={formatXAxis} stroke="#aaa" minTickGap={30} />
          <YAxis yAxisId="left" domain={['auto','auto']} stroke="#aaa" tickFormatter={v => `$${v.toLocaleString()}`} width={90} />
          <YAxis yAxisId="right" orientation="right" domain={[0, maxVolume * 3]} stroke="#666" tickCount={4} />

          <Tooltip
            wrapperStyle={{ zIndex: 9999 }}
            contentStyle={{ background: 'rgba(8,12,18,0.95)', border: '1px solid #333' }}
            labelFormatter={(label) => formatXAxis(label)}
            formatter={(value, name) => {
              if (value === null || value === undefined) return ['-', name];
              if (name === 'price_usd' || name === 'Price') {
                return [`$${Number(value).toLocaleString(undefined, { maximumFractionDigits: 8 })}`, 'Price'];
              }
              if (name === 'volume' || name === 'Volume') {
                return [`${Number(value).toLocaleString()}`, 'Volume'];
              }
              return [value, name];
            }}
            // guard against undefined items
            itemSorter={(a, b) => {
              if (!a || !b) return 0;
              const va = typeof a.value === 'number' ? a.value : Number(a.value) || 0;
              const vb = typeof b.value === 'number' ? b.value : Number(b.value) || 0;
              return va < vb ? 1 : va > vb ? -1 : 0;
            }}
          />
          <Legend verticalAlign="top" align="right" wrapperStyle={{ color: '#ddd' }} />

          {/* price area (actual) */}
          <Area
            yAxisId="left"
            type="monotone"
            dataKey="price_usd"
            stroke="#16c784"
            fill="url(#colorPrice)"
            fillOpacity={1}
            strokeWidth={2.2}
            dot={false}
            isAnimationActive={false}
            activeDot={{ r: 6, stroke: '#fff', strokeWidth: 2 }}
            name="Price"
            connectNulls
          />

          {/* predicted series styled as dashed line if present */}
          {showPrediction && prediction && prediction.length > 0 && (
            <Line
              yAxisId="left"
              dataKey="price_usd"
              stroke="#8884d8"
              strokeDasharray="6 6"
              dot={false}
              strokeWidth={2}
              isAnimationActive={false}
              name="Predicted"
              // mark predicted points visually
              strokeOpacity={0.9}
              // only use prediction segment: Recharts will draw line across whole dataset; it's OK because we keep nulls for missing
            />
          )}

          {/* SMA lines */}
          {showSMA7 && <Line yAxisId="left" type="monotone" dataKey="sma7" stroke="#ffb86b" strokeWidth={1.6} dot={false} name="SMA 7" />}
          {showSMA30 && <Line yAxisId="left" type="monotone" dataKey="sma30" stroke="#6ea8fe" strokeWidth={1.6} dot={false} name="SMA 30" />}

          {/* volume bars on right axis */}
          {showVolume && (
            <Bar
              yAxisId="right"
              dataKey="volume"
              barSize={10}
              fill="#3b82f6"
              fillOpacity={0.18}
              name="Volume"
            />
          )}

          {/* prediction start marker */}
          {lastRealDataPoint && prediction && prediction.length > 0 && (
            <ReferenceLine x={lastRealDataPoint.date} stroke="#ffffff" strokeDasharray="4 4" label={{ value: 'Prediction start', position: 'right', fill: '#fff', fontSize: 11 }} />
          )}

          <Brush dataKey="date" height={26} stroke="#16c784" travellerWidth={10} tickFormatter={formatXAxis} />
        </ComposedChart>
      </ResponsiveContainer>
    );
  };

  const sortedCryptos = getSortedCryptos();
  const visibleCryptos = showAll ? sortedCryptos : sortedCryptos.slice(0, 10);

  return (
    <>
      <Header />
      <section className="bg-gradient-to-br from-dark-900 via-dark-800 to-primary-900 min-h-screen py-12">
        <div className="max-w-7xl mx-auto px-4">
          <button
            onClick={() => navigate(-1)}
            className="mb-6 flex items-center gap-2 px-4 py-2 rounded-md bg-dark-800 text-app-text hover:bg-dark-700 transition-all font-medium shadow border border-app-border"
          >
            <span className="text-xl">&#8592;</span>
            Back
          </button>
          
          <h1 className="text-4xl md:text-5xl font-bold mb-10 text-white text-center tracking-tight">
            Advanced Market Analytics
          </h1>
          
          <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
            <div className="md:col-span-1">
              <div className="bg-card-bg rounded-xl shadow-lg border border-app-border p-6">
                <h2 className="text-lg font-semibold mb-4 text-app-text">Cryptocurrencies</h2>
                <input
                  type="text"
                  placeholder="Search..."
                  value={search}
                  onChange={e => setSearch(e.target.value)}
                  className="w-full mb-3 px-3 py-2 rounded-md border border-app-border bg-dark-800 text-app-text placeholder:text-muted-text focus:outline-none focus:ring-2 focus:ring-primary-500"
                />
                <ul className="space-y-1">
                  {visibleCryptos.map((c) => (
                    <li
                      key={c.symbol}
                      className={`flex items-center justify-between px-3 py-2 rounded-md cursor-pointer transition-all ${
                        selected === c.symbol
                          ? 'bg-primary-900/80 text-primary-400 font-bold border border-primary-500'
                          : 'hover:bg-dark-700 text-app-text'
                      }`}
                      onClick={() => setSelected(c.symbol)}
                    >
                      <span>
                        <span className="font-bold">{c.symbol}</span>
                        <span className="ml-2 text-muted-text font-normal">{c.name}</span>
                      </span>
                      <span className="text-xs text-muted-text">
                        {c.price_usd ? `$${Number(c.price_usd).toLocaleString()}` : '-'}
                      </span>
                    </li>
                  ))}
                </ul>
                {sortedCryptos.length > 10 && (
                  <button
                    onClick={() => setShowAll(!showAll)}
                    className="mt-3 w-full py-2 rounded-md bg-primary-600 hover:bg-primary-700 text-white font-semibold shadow transition-all"
                  >
                    {showAll ? "Show Less" : "See More"}
                  </button>
                )}
              </div>
            </div>
            
            <div className="md:col-span-3 flex flex-col gap-8">
              <div className="bg-card-bg rounded-xl shadow-lg border border-app-border p-8 flex flex-col min-h-[420px]">
                <div className="flex flex-col md:flex-row md:justify-between md:items-center mb-6 gap-4">
                  <h2 className="text-2xl font-semibold text-app-text">
                    {selected} Advanced Chart
                    <span className="text-muted-text font-normal text-lg ml-2">({timeframe})</span>
                  </h2>
                  
                  <div className="flex flex-wrap gap-3">
                    <select
                      value={timeframe}
                      onChange={e => setTimeframe(e.target.value)}
                      className="px-3 py-2 rounded-md border border-app-border bg-dark-800 text-app-text font-medium"
                    >
                      <option value="24h">24 Hours</option>
                      <option value="7d">7 Days</option>
                      <option value="30d">30 Days</option>
                      <option value="90d">90 Days</option>
                      <option value="1y">1 Year</option>
                    </select>
                    
                    <select
                      value={chartType}
                      onChange={e => setChartType(e.target.value)}
                      className="px-3 py-2 rounded-md border border-app-border bg-dark-800 text-app-text font-medium"
                    >
                      <option value="area">Area Chart</option>
                      <option value="candlestick">Candlestick</option>
                    </select>
                    
                    <button
                      onClick={predictFuture}
                      disabled={isPredicting || !history.length}
                      className={`px-3 py-2 rounded-md border border-app-border ${
                        isPredicting ? 'bg-dark-700' : 'bg-primary-600 hover:bg-primary-700'
                      } text-white font-medium transition-all`}
                    >
                      {isPredicting ? 'Predicting...' : '7-Day Forecast'}
                    </button>
                  </div>
                </div>
                
                <div className="flex-1 min-h-[300px]">
                  {history.length === 0 ? (
                    <div className="text-center text-muted-text py-20">Loading chart data...</div>
                  ) : (
                    renderChart()
                  )}
                </div>
                
                {hoveredPoint && (
                  <div className="mt-4 p-3 bg-dark-800 rounded-md border border-app-border">
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
                      <div>
                        <div className="text-muted-text">Date</div>
                        <div>{formatXAxis(hoveredPoint.date)}</div>
                      </div>
                      <div>
                        <div className="text-muted-text">Price</div>
                        <div>${Number(hoveredPoint.price_usd).toLocaleString()}</div>
                      </div>
                      <div>
                        <div className="text-muted-text">24h Change</div>
                        <div style={{ color: getPriceChangeColor(hoveredPoint.percent_change_24h || 0) }}>
                          {hoveredPoint.percent_change_24h ? 
                            `${hoveredPoint.percent_change_24h >= 0 ? '+' : ''}${Number(hoveredPoint.percent_change_24h).toFixed(2)}%` : 
                            'N/A'}
                        </div>
                      </div>
                      <div>
                        <div className="text-muted-text">Volume</div>
                        <div>${Number(hoveredPoint.volume_24h || 0).toLocaleString()}</div>
                      </div>
                    </div>
                  </div>
                )}
              </div>
              
              <div className="bg-card-bg rounded-xl shadow-lg border border-app-border p-8">
                <div className="flex flex-col md:flex-row md:justify-between md:items-center mb-6 gap-4">
                  <h3 className="text-xl font-semibold text-app-text">Market Data</h3>
                  <div className="flex gap-3">
                    <select
                      value={sortBy}
                      onChange={e => setSortBy(e.target.value)}
                      className="px-3 py-2 rounded-md border border-app-border bg-dark-800 text-app-text font-medium"
                    >
                      <option value="name">Name</option>
                      <option value="price">Price</option>
                      <option value="percent">24h %</option>
                      <option value="marketcap">Market Cap</option>
                      <option value="volume">24h Volume</option>
                    </select>
                    <select
                      value={sortOrder}
                      onChange={e => setSortOrder(e.target.value)}
                      className="px-3 py-2 rounded-md border border-app-border bg-dark-800 text-app-text font-medium"
                    >
                      <option value="asc">Low → High</option>
                      <option value="desc">High → Low</option>
                    </select>
                  </div>
                </div>
                <div className="overflow-x-auto">
                  <table className="min-w-full text-left text-app-text text-sm">
                    <thead>
                      <tr className="bg-dark-800">
                        <th className="px-3 py-2 font-bold text-primary-400">Symbol</th>
                        <th className="px-3 py-2 font-bold text-primary-400">Name</th>
                        <th className="px-3 py-2 font-bold text-primary-400">Price</th>
                        <th className="px-3 py-2 font-bold text-primary-400">24h %</th>
                        <th className="px-3 py-2 font-bold text-primary-400">Market Cap</th>
                        <th className="px-3 py-2 font-bold text-primary-400">24h Volume</th>
                      </tr>
                    </thead>
                    <tbody>
                      {visibleCryptos.map((c) => (
                        <tr
                          key={c.symbol}
                          className={`border-t border-app-border ${
                            selected === c.symbol ? 'bg-primary-900/40' : ''
                          }`}
                        >
                          <td className="px-3 py-2 font-bold">{c.symbol}</td>
                          <td className="px-3 py-2">{c.name}</td>
                          <td className="px-3 py-2">${Number(c.price_usd).toLocaleString()}</td>
                          <td
                            className={`px-3 py-2 font-semibold ${
                              c.percent_change_24h >= 0 ? 'text-trading-profit' : 'text-trading-loss'
                            }`}
                          >
                            {c.percent_change_24h >= 0 ? '+' : ''}
                            {Number(c.percent_change_24h).toFixed(2)}%
                          </td>
                          <td className="px-3 py-2">${Number(c.market_cap_usd).toLocaleString()}</td>
                          <td className="px-3 py-2">${Number(c.volume_24h_usd).toLocaleString()}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                  {sortedCryptos.length > 10 && (
                    <button
                      onClick={() => setShowAll(!showAll)}
                      className="mt-4 w-full py-2 rounded-md bg-primary-600 hover:bg-primary-700 text-white font-semibold shadow transition-all"
                    >
                      {showAll ? "Show Less" : "See More"}
                    </button>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>
      <Footer />
    </>
  );
};

export default MarketPage;