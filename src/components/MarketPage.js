import React, { useEffect, useState } from 'react';
import { fetchCryptoData, fetchCryptoHistory } from '../services/api';
import { LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from 'recharts';
import Header from './Header';
import Footer from './Footer';
import { useNavigate } from 'react-router-dom';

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
      const data = await fetchCryptoHistory(selected, 30);
      setHistory(data);
    };
    loadHistory();
  }, [selected]);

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

  const sortedCryptos = getSortedCryptos();
  const visibleCryptos = showAll ? sortedCryptos : sortedCryptos.slice(0, 10);

  return (
    <>
      <Header />
      <section className="bg-gradient-to-br from-dark-900 via-dark-800 to-primary-900 min-h-screen py-12">
        <div className="max-w-7xl mx-auto px-4">
          {/* Back Button */}
          <button
            onClick={() => navigate(-1)}
            className="mb-6 flex items-center gap-2 px-4 py-2 rounded-md bg-dark-800 text-app-text hover:bg-dark-700 transition-all font-medium shadow border border-app-border"
          >
            <span className="text-xl">&#8592;</span>
            Back
          </button>
          <h1 className="text-4xl md:text-5xl font-bold mb-10 text-white text-center tracking-tight">
            Market Overview
          </h1>
          <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
            {/* Sidebar */}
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
            {/* Main Content */}
            <div className="md:col-span-3 flex flex-col gap-8">
              <div className="bg-card-bg rounded-xl shadow-lg border border-app-border p-8 flex flex-col min-h-[420px]">
                <h2 className="text-2xl font-semibold mb-6 text-app-text">
                  {selected} Price Chart <span className="text-muted-text font-normal text-lg">(30d)</span>
                </h2>
                <div className="flex-1 min-h-[300px]">
                  {history.length === 0 ? (
                    <div className="text-center text-muted-text py-20">No chart data available.</div>
                  ) : (
                    <ResponsiveContainer width="100%" height={350}>
                      <LineChart data={history}>
                        <CartesianGrid strokeDasharray="3 3" />
                        <XAxis dataKey="date" tickFormatter={d => d?.slice(5)} />
                        <YAxis domain={['auto', 'auto']} />
                        <Tooltip />
                        <Line type="monotone" dataKey="price_usd" stroke="#3b82f6" dot={false} strokeWidth={2} />
                      </LineChart>
                    </ResponsiveContainer>
                  )}
                </div>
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