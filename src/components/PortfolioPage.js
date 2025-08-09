import React, { useState, useEffect } from 'react';
import Header from './Header';
import Footer from './Footer';
import { useNavigate } from 'react-router-dom';

const PortfolioPage = () => {
  const [portfolio, setPortfolio] = useState([]);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  // Fetch portfolio data from your backend or context here
  useEffect(() => {
    // Example: fetch('/api/portfolio').then(...)
    // setPortfolio(response.data);
    // setLoading(false);
    setLoading(false); // Remove this when you add real fetch
  }, []);

  const totalValue = portfolio.reduce((sum, asset) => sum + asset.amount * asset.price_usd, 0);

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
              <button className="bg-primary-600 hover:bg-primary-700 text-white px-4 py-2 rounded-md font-semibold shadow transition-all">
                + Add Asset
              </button>
            </div>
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