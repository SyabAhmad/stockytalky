import React, { useState, useEffect } from 'react';
import Header from './Header';
import Footer from './Footer';
import { addToPortfolio, fetchPortfolio } from '../services/portfolio';
import { useNavigate } from 'react-router-dom';
import { fetchAvailableSymbols } from '../services/api';

function PortfolioPage() {
  const navigate = useNavigate();
  // Define your hooks and state here
  const [portfolio, setPortfolio] = useState([]);
  const [totalValue, setTotalValue] = useState(0);
  const [showAdd, setShowAdd] = useState(false);
  const [addSymbol, setAddSymbol] = useState('');
  const [symbolSearch, setSymbolSearch] = useState('');
  const [addError, setAddError] = useState('');
  const [loading, setLoading] = useState(false);
  const [symbols, setSymbols] = useState([]);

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
        // Dedupe and sort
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

  useEffect(() => {
    // Calculate total value
    const value = portfolio.reduce((sum, asset) => sum + asset.amount * asset.price_usd, 0);
    setTotalValue(value);
  }, [portfolio]);

  return (
    <>
      <Header />
      <section className="bg-gradient-to-br from-dark-900 via-dark-800 to-primary-900 min-h-screen py-12">
        <div className="max-w-5xl mx-auto px-4">
          <button
            onClick={() => navigate(-1)}
            className="mb-6 flex items-center gap-2 px-4 py-2 rounded-md bg-dark-800 text-app-text hover:bg-dark-700 transition-all font-medium shadow border border-app-border"
          >
            <span className="text-xl">&#8592;</span>
            Back
          </button>
          <h1 className="text-4xl md:text-5xl font-bold mb-10 text-white text-center tracking-tight">
            My Portfolio
          </h1>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8 mb-10">
            <div className="bg-card-bg rounded-xl shadow-lg border border-app-border p-6 flex flex-col items-center">
              <div className="text-muted-text text-sm mb-2">Total Value</div>
              <div className="text-3xl font-bold text-primary-400">
                ${totalValue ? totalValue.toLocaleString() : 0}
              </div>
            </div>
            <div className="bg-card-bg rounded-xl shadow-lg border border-app-border p-6 flex flex-col items-center">
              <div className="text-muted-text text-sm mb-2">Assets</div>
              <div className="text-3xl font-bold text-primary-400">{portfolio.length}</div>
            </div>
            <div className="bg-card-bg rounded-xl shadow-lg border border-app-border p-6 flex flex-col items-center">
              <div className="text-muted-text text-sm mb-2">24h Change</div>
              <div className="text-3xl font-bold">
                {portfolio.length && totalValue
                  ? (
                      portfolio.reduce(
                        (sum, asset) =>
                          sum + asset.amount * asset.price_usd * (asset.percent_change_24h / 100),
                        0
                      ) / totalValue * 100
                    ).toFixed(2)
                  : 0}
                %
              </div>
            </div>
          </div>
          <div className="bg-card-bg rounded-xl shadow-lg border border-app-border p-8 mb-10">
            <div className="flex justify-between items-center mb-6">
              <h2 className="text-2xl font-semibold text-app-text">Holdings</h2>
              <button
                className="bg-primary-600 hover:bg-primary-700 text-white px-4 py-2 rounded-md font-semibold shadow transition-all"
                onClick={() => { setShowAdd(true); setAddSymbol(''); setSymbolSearch(''); setAddError(''); }}
              >
                + Add Asset
              </button>
            </div>
            {showAdd && (
              <div className="fixed inset-0 bg-black bg-opacity-60 flex items-center justify-center z-50">
                <div className="bg-dark-900 rounded-xl p-8 w-full max-w-md shadow-lg border border-app-border">
                  <h3 className="text-xl font-bold mb-4 text-white">Add Asset</h3>
                  <div className="flex flex-col gap-4">
                    <input
                      type="text"
                      placeholder="Search symbol..."
                      className="px-4 py-2 rounded-md border border-app-border bg-dark-800 text-app-text"
                      value={symbolSearch}
                      onChange={e => setSymbolSearch(e.target.value)}
                    />
                    <div className="max-h-40 overflow-y-auto border border-app-border rounded-md bg-dark-800">
                      {(() => {
                        if (loading && (!symbols || symbols.length === 0)) {
                          return <div className="px-4 py-2 text-muted-text">Loading symbols...</div>;
                        }
                        const search = symbolSearch.trim().toLowerCase();
                        const filtered = Array.isArray(symbols)
                          ? symbols.filter((s) => s.toLowerCase().includes(search))
                          : [];
                        if (filtered.length === 0) {
                          return <div className="px-4 py-2 text-muted-text">No symbols found</div>;
                        }
                        return filtered.map((s) => (
                          <div
                            key={s}
                            className={`px-4 py-2 cursor-pointer hover:bg-primary-700 text-app-text ${addSymbol === s ? 'bg-primary-600 text-white' : ''}`}
                            onClick={() => setAddSymbol(s)}
                          >
                            {s}
                          </div>
                        ));
                      })()}
                    </div>
                    {addError && <div className="text-red-500 text-sm">{addError}</div>}
                    <div className="flex gap-3 mt-2">
                      <button
                        className="bg-primary-600 hover:bg-primary-700 text-white px-4 py-2 rounded-md font-semibold shadow"
                        onClick={async () => {
                          setAddError('');
                          if (!addSymbol) {
                            setAddError('Select a symbol');
                            return;
                          }
                          try {
                            await addToPortfolio(addSymbol, 1); // Default amount 1
                            setShowAdd(false);
                            setAddSymbol('');
                            setAddError('');
                            setLoading(true);
                            const data = await fetchPortfolio();
                            setPortfolio(data);
                            setLoading(false);
                          } catch (e) {
                            setAddError('Failed to add asset');
                          }
                        }}
                      >Add</button>
                      <button
                        className="bg-dark-700 hover:bg-dark-600 text-white px-4 py-2 rounded-md font-semibold shadow"
                        onClick={() => setShowAdd(false)}
                      >Cancel</button>
                    </div>
                  </div>
                </div>
              </div>
            )}
            <div className="overflow-x-auto">
              {loading ? (
                <div className="text-center text-muted-text py-10">Loading...</div>
              ) : portfolio.length === 0 ? (
                <div className="text-center text-muted-text py-10">No assets in your portfolio yet.</div>
              ) : (
                <table className="min-w-full text-left text-app-text text-sm">
                  <thead>
                    <tr className="bg-dark-800">
                      <th className="px-3 py-2 font-bold text-primary-400">Symbol</th>
                      <th className="px-3 py-2 font-bold text-primary-400">Name</th>
                      <th className="px-3 py-2 font-bold text-primary-400">Amount</th>
                      <th className="px-3 py-2 font-bold text-primary-400">Price</th>
                      <th className="px-3 py-2 font-bold text-primary-400">Value</th>
                      <th className="px-3 py-2 font-bold text-primary-400">24h %</th>
                      <th className="px-3 py-2 font-bold text-primary-400">Market Cap</th>
                    </tr>
                  </thead>
                  <tbody>
                    {portfolio.map((asset) => (
                      <tr key={asset.symbol} className="border-t border-app-border">
                        <td className="px-3 py-2 font-bold">{asset.symbol}</td>
                        <td className="px-3 py-2">{asset.name}</td>
                        <td className="px-3 py-2">{asset.amount}</td>
                        <td className="px-3 py-2">${Number(asset.price_usd).toLocaleString()}</td>
                        <td className="px-3 py-2 font-semibold">${(asset.amount * asset.price_usd).toLocaleString()}</td>
                        <td
                          className={`px-3 py-2 font-semibold ${
                            asset.percent_change_24h >= 0 ? 'text-trading-profit' : 'text-trading-loss'
                          }`}
                        >
                          {asset.percent_change_24h >= 0 ? '+' : ''}
                          {Number(asset.percent_change_24h).toFixed(2)}%
                        </td>
                        <td className="px-3 py-2">${Number(asset.market_cap_usd).toLocaleString()}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
          </div>
        </div>
      </section>
      <Footer />
    </>
  );
};

export default PortfolioPage;