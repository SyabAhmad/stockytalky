import React, { useState, useEffect, useMemo } from 'react';
import Header from './Header';
import Footer from './Footer';
import { addToPortfolio, fetchPortfolio, deleteFromPortfolio } from '../services/portfolio';
import { useNavigate } from 'react-router-dom';
import { fetchAvailableSymbols } from '../services/api';

function PortfolioPage() {
  const navigate = useNavigate();
  const [portfolio, setPortfolio] = useState([]);
  const [totalValue, setTotalValue] = useState(0);
  const [showAdd, setShowAdd] = useState(false);
  const [addSymbol, setAddSymbol] = useState('');
  const [symbolSearch, setSymbolSearch] = useState('');
  const [addError, setAddError] = useState('');
  const [loading, setLoading] = useState(false);
  const [symbols, setSymbols] = useState([]);
  const [deletingAsset, setDeletingAsset] = useState(null);

  useEffect(() => {
    async function fetchData() {
      setLoading(true);
      try {
        const [pRes, sRes] = await Promise.allSettled([
          fetchPortfolio(),
          fetchAvailableSymbols(),
        ]);

        if (pRes.status === 'fulfilled' && Array.isArray(pRes.value)) {
          setPortfolio(pRes.value);
        } else {
          setPortfolio([]);
        }

        const rawSyms = sRes.status === 'fulfilled' ? sRes.value : [];
        const normalized = Array.isArray(rawSyms)
          ? rawSyms
              .map((s) => {
                if (typeof s === 'string') return s.trim();
                if (s && typeof s === 'object') {
                  const sym = s.symbol || s.ticker || s.code || s.Symbol || '';
                  return typeof sym === 'string' ? sym.trim() : '';
                }
                return '';
              })
              .filter((s) => s && s.length > 0)
          : [];
        const uniqueSorted = Array.from(new Set(normalized)).sort((a, b) => a.localeCompare(b));
        setSymbols(uniqueSorted);
      } catch (err) {
        console.error('Failed to load portfolio or symbols', err);
        setSymbols([]);
      } finally {
        setLoading(false);
      }
    }
    fetchData();
  }, []);

  const groupedPortfolio = useMemo(() => {
    const map = new Map();
    (Array.isArray(portfolio) ? portfolio : []).forEach((asset) => {
      const sym = (asset.symbol || '').toUpperCase();
      const amount = Number(asset.amount) || 0;
      const price = asset.price_usd != null ? Number(asset.price_usd) : null;
      const pct = asset.percent_change_24h != null ? Number(asset.percent_change_24h) : 0;
      const mcap = asset.market_cap_usd != null ? Number(asset.market_cap_usd) : null;

      if (!map.has(sym)) {
        map.set(sym, {
          symbol: sym,
          name: asset.name || '',
          amount,
          price_usd: price,
          percent_change_24h: pct,
          market_cap_usd: mcap,
          value: amount * (price || 0),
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
    return Array.from(map.values()).sort((a, b) => b.value - a.value);
  }, [portfolio]);

  useEffect(() => {
    const value = groupedPortfolio.reduce((sum, a) => sum + a.value, 0);
    setTotalValue(value);
  }, [groupedPortfolio]);

  const totalChange = useMemo(() => {
    if (!totalValue || groupedPortfolio.length === 0) return 0;
    const change = groupedPortfolio.reduce(
      (sum, asset) =>
        sum + asset.amount * asset.price_usd * (asset.percent_change_24h / 100),
      0
    );
    return (change / totalValue) * 100;
  }, [groupedPortfolio, totalValue]);

  const handleAddAsset = async () => {
    setAddError('');
    if (!addSymbol) {
      setAddError('Select a symbol');
      return;
    }
    try {
      const symbolToAdd = addSymbol.trim().toUpperCase();
      await addToPortfolio(symbolToAdd, 1);
      setShowAdd(false);
      setAddSymbol('');
      setAddError('');
      setLoading(true);
      const data = await fetchPortfolio();
      setPortfolio(data);
      setLoading(false);
    } catch (e) {
      console.error('Add asset error:', e);
      setAddError(e?.message || 'Failed to add asset');
      setLoading(false);
    }
  };

  const handleDeleteAsset = async (symbol) => {
    if (!window.confirm(`Delete ${symbol} from your portfolio?`)) return;
    try {
      setDeletingAsset(symbol);
      await deleteFromPortfolio(symbol);
      const data = await fetchPortfolio();
      setPortfolio(data);
    } catch (err) {
      console.error('Delete failed', err);
      setAddError(err?.message || 'Failed to delete');
    } finally {
      setDeletingAsset(null);
    }
  };

  return (
    <>
      <Header />
      <section className="bg-gradient-to-br from-dark-900 via-dark-800 to-primary-900 min-h-screen py-8">
        <div className="max-w-6xl mx-auto px-4">
          <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-8">
            <div>
              <button
                onClick={() => navigate(-1)}
                className="mb-4 flex items-center gap-2 px-4 py-2 rounded-lg bg-dark-800 text-app-text hover:bg-dark-700 transition-all font-medium shadow border border-app-border"
              >
                <span className="text-xl">&#8592;</span>
                Back
              </button>
              <h1 className="text-4xl md:text-5xl font-bold text-white tracking-tight">
                My Portfolio
              </h1>
              <p className="text-muted-text mt-2">
                Track and manage your cryptocurrency investments
              </p>
            </div>
            <div className="mt-4 md:mt-0">
              <div className="bg-dark-800 rounded-full px-4 py-2 flex items-center">
                <div className="w-3 h-3 rounded-full bg-green-500 mr-2 animate-pulse"></div>
                <span className="text-app-text">Live Market Data</span>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
            <div className="bg-card-bg rounded-2xl shadow-xl border border-app-border p-6 flex flex-col items-center">
              <div className="text-muted-text text-sm mb-2">Total Portfolio Value</div>
              <div className="text-3xl font-bold text-primary-400">
                ${totalValue.toLocaleString(undefined, { maximumFractionDigits: 2 })}
              </div>
            </div>
            <div className="bg-card-bg rounded-2xl shadow-xl border border-app-border p-6 flex flex-col items-center">
              <div className="text-muted-text text-sm mb-2">Assets</div>
              <div className="text-3xl font-bold text-primary-400">{groupedPortfolio.length}</div>
            </div>
            <div className="bg-card-bg rounded-2xl shadow-xl border border-app-border p-6 flex flex-col items-center">
              <div className="text-muted-text text-sm mb-2">24h Portfolio Change</div>
              <div className={`text-3xl font-bold ${totalChange >= 0 ? 'text-green-500' : 'text-red-500'}`}>
                {totalChange >= 0 ? '+' : ''}{totalChange.toFixed(2)}%
              </div>
            </div>
          </div>

          <div className="bg-card-bg rounded-2xl shadow-xl border border-app-border p-6 mb-10">
            <div className="flex flex-col md:flex-row md:items-center justify-between mb-6 gap-4">
              <div>
                <h2 className="text-2xl font-bold text-app-text">Your Holdings</h2>
                <p className="text-muted-text mt-1">
                  {groupedPortfolio.length} assets in your portfolio
                </p>
              </div>
              <button
                className="bg-gradient-to-r from-primary-600 to-primary-700 hover:from-primary-700 hover:to-primary-800 text-white px-5 py-3 rounded-xl font-semibold shadow-lg transition-all transform hover:scale-[1.02] flex items-center gap-2"
                onClick={() => { 
                  setShowAdd(true); 
                  setAddSymbol(''); 
                  setSymbolSearch(''); 
                  setAddError(''); 
                }}
              >
                <span className="text-xl">+</span>
                Add Asset
              </button>
            </div>

            {showAdd && (
              <div className="fixed inset-0 bg-black bg-opacity-70 flex items-center justify-center z-50 p-4">
                <div className="bg-dark-900 rounded-2xl p-6 w-full max-w-md shadow-2xl border border-app-border">
                  <div className="flex justify-between items-center mb-4">
                    <h3 className="text-2xl font-bold text-white">Add New Asset</h3>
                    <button 
                      onClick={() => setShowAdd(false)}
                      className="text-muted-text hover:text-white text-2xl"
                    >
                      &times;
                    </button>
                  </div>
                  <div className="flex flex-col gap-4">
                    <div>
                      <label className="block text-sm text-muted-text mb-2">Search Cryptocurrency</label>
                      <input
                        type="text"
                        placeholder="Search by symbol (e.g. BTC, ETH)..."
                        className="w-full px-4 py-3 rounded-xl border border-app-border bg-dark-800 text-app-text focus:outline-none focus:ring-2 focus:ring-primary-500"
                        value={symbolSearch}
                        onChange={e => setSymbolSearch(e.target.value)}
                        autoFocus
                      />
                    </div>
                    <div className="max-h-60 overflow-y-auto border border-app-border rounded-xl bg-dark-800">
                      {loading && (!symbols || symbols.length === 0) ? (
                        <div className="px-4 py-6 text-muted-text text-center">Loading symbols...</div>
                      ) : (() => {
                        const search = symbolSearch.trim().toLowerCase();
                        const filtered = Array.isArray(symbols)
                          ? symbols.filter((s) => s.toLowerCase().includes(search))
                          : [];
                        if (filtered.length === 0) {
                          return <div className="px-4 py-6 text-muted-text text-center">No symbols found</div>;
                        }
                        return filtered.map((s) => (
                          <div
                            key={s}
                            className={`px-4 py-3 cursor-pointer hover:bg-primary-700 text-app-text transition-colors ${
                              addSymbol === s ? 'bg-primary-600 text-white' : ''
                            }`}
                            onClick={() => setAddSymbol(s)}
                          >
                            <div className="font-medium">{s}</div>
                          </div>
                        ));
                      })()}
                    </div>
                    {addError && <div className="text-red-500 text-sm bg-red-500/10 p-3 rounded-lg">{addError}</div>}
                    <div className="flex gap-3 mt-2">
                      <button
                        className="flex-1 bg-gradient-to-r from-primary-600 to-primary-700 hover:from-primary-700 hover:to-primary-800 text-white px-4 py-3 rounded-xl font-semibold shadow transition-all"
                        onClick={handleAddAsset}
                      >
                        Add to Portfolio
                      </button>
                      <button
                        className="flex-1 bg-dark-700 hover:bg-dark-600 text-white px-4 py-3 rounded-xl font-semibold shadow transition-all"
                        onClick={() => setShowAdd(false)}
                      >
                        Cancel
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            )}

            <div className="overflow-x-auto">
              {loading ? (
                <div className="flex justify-center items-center py-16">
                  <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-primary-500"></div>
                </div>
              ) : groupedPortfolio.length === 0 ? (
                <div className="text-center py-16">
                  <div className="text-6xl mb-4">💰</div>
                  <h3 className="text-xl font-semibold text-app-text mb-2">Your portfolio is empty</h3>
                  <p className="text-muted-text mb-6">Add your first cryptocurrency to get started</p>
                  <button
                    className="bg-gradient-to-r from-primary-600 to-primary-700 hover:from-primary-700 hover:to-primary-800 text-white px-6 py-3 rounded-xl font-semibold shadow transition-all"
                    onClick={() => setShowAdd(true)}
                  >
                    Add Your First Asset
                  </button>
                </div>
              ) : (
                <div className="rounded-xl overflow-hidden border border-app-border">
                  <table className="min-w-full text-left text-app-text">
                    <thead className="bg-dark-800">
                      <tr>
                        <th className="px-6 py-4 font-bold text-primary-400">Asset</th>
                        <th className="px-6 py-4 font-bold text-primary-400 text-right">Holdings</th>
                        <th className="px-6 py-4 font-bold text-primary-400 text-right">Price</th>
                        <th className="px-6 py-4 font-bold text-primary-400 text-right">Value</th>
                        <th className="px-6 py-4 font-bold text-primary-400 text-right">24h Change</th>
                        <th className="px-6 py-4 font-bold text-primary-400 text-center">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-app-border">
                      {groupedPortfolio.map((asset) => (
                        <tr key={asset.symbol} className="hover:bg-dark-800/50 transition-colors">
                          <td className="px-6 py-4">
                            <div className="flex items-center">
                              <div className="bg-primary-600 w-10 h-10 rounded-full flex items-center justify-center mr-3">
                                <span className="font-bold">{asset.symbol.charAt(0)}</span>
                              </div>
                              <div>
                                <div className="font-bold">{asset.symbol}</div>
                                <div className="text-sm text-muted-text truncate max-w-[120px]">{asset.name}</div>
                              </div>
                            </div>
                          </td>
                          <td className="px-6 py-4 text-right">
                            <div className="font-medium">{asset.amount.toLocaleString(undefined, { maximumFractionDigits: 6 })}</div>
                          </td>
                          <td className="px-6 py-4 text-right">
                            <div>${Number(asset.price_usd).toLocaleString(undefined, { maximumFractionDigits: 2 })}</div>
                          </td>
                          <td className="px-6 py-4 text-right">
                            <div className="font-bold">${asset.value.toLocaleString(undefined, { maximumFractionDigits: 2 })}</div>
                          </td>
                          <td className="px-6 py-4 text-right">
                            <div className={`font-semibold ${asset.percent_change_24h >= 0 ? 'text-green-500' : 'text-red-500'}`}>
                              {asset.percent_change_24h >= 0 ? '+' : ''}{Number(asset.percent_change_24h).toFixed(2)}%
                            </div>
                          </td>
                          <td className="px-6 py-4 text-center">
                            <button
                              title={`Delete ${asset.symbol}`}
                              className={`text-red-400 hover:text-red-600 p-2 rounded-full hover:bg-red-500/10 transition-colors ${
                                deletingAsset === asset.symbol ? 'opacity-50 cursor-not-allowed' : ''
                              }`}
                              onClick={() => handleDeleteAsset(asset.symbol)}
                              disabled={deletingAsset === asset.symbol}
                            >
                              {deletingAsset === asset.symbol ? (
                                <div className="w-5 h-5 border-t-2 border-r-2 border-red-500 rounded-full animate-spin"></div>
                              ) : (
                                <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
                                  <path fillRule="evenodd" d="M9 2a1 1 0 00-.894.553L7.382 4H4a1 1 0 000 2v10a2 2 0 002 2h8a2 2 0 002-2V6a1 1 0 100-2h-3.382l-.724-1.447A1 1 0 0011 2H9zM7 8a1 1 0 012 0v6a1 1 0 11-2 0V8zm5-1a1 1 0 00-1 1v6a1 1 0 102 0V8a1 1 0 00-1-1z" clipRule="evenodd" />
                                </svg>
                              )}
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        </div>
      </section>
      <Footer />
    </>
  );
}

export default PortfolioPage;