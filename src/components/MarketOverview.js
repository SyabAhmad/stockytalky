import React, { useState, useEffect } from 'react';
import { fetchMarketOverview } from '../services/api';

const MarketOverview = () => {
  const [marketData, setMarketData] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    const loadMarketData = async () => {
      try {
        setLoading(true);
        const data = await fetchMarketOverview();
        setMarketData(data);
      } catch (err) {
        setError('Failed to load market data');
        // Fallback to dummy data
        setMarketData([
          { symbol: 'BTC', name: 'Bitcoin', price_usd: 45000, percent_change_24h: 2.5, market_cap_usd: 850000000000 },
          { symbol: 'ETH', name: 'Ethereum', price_usd: 3200, percent_change_24h: -1.2, market_cap_usd: 380000000000 },
          { symbol: 'BNB', name: 'BNB', price_usd: 320, percent_change_24h: 0.8, market_cap_usd: 50000000000 },
          { symbol: 'XRP', name: 'XRP', price_usd: 0.65, percent_change_24h: -0.3, market_cap_usd: 35000000000 }
        ]);
      } finally {
        setLoading(false);
      }
    };

    loadMarketData();
  }, []);

  const formatMarketCap = (marketCap) => {
    if (marketCap >= 1e12) return `$${(marketCap / 1e12).toFixed(1)}T`;
    if (marketCap >= 1e9) return `$${(marketCap / 1e9).toFixed(1)}B`;
    if (marketCap >= 1e6) return `$${(marketCap / 1e6).toFixed(1)}M`;
    return `$${marketCap.toFixed(2)}`;
  };

  if (loading) {
    return (
      <section className="py-16 bg-dark-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <h2 className="text-3xl font-bold text-center mb-12 text-app-text">Market Overview</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            {[...Array(4)].map((_, index) => (
              <div key={index} className="bg-card-bg rounded-lg p-6 text-center animate-pulse">
                <div className="h-4 bg-hover-bg rounded mb-2"></div>
                <div className="h-8 bg-hover-bg rounded mb-2"></div>
                <div className="h-4 bg-hover-bg rounded"></div>
              </div>
            ))}
          </div>
        </div>
      </section>
    );
  }

  return (
    <section className="py-16 bg-dark-800">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <h2 className="text-3xl font-bold text-center mb-12 text-app-text">Market Overview</h2>
        {error && (
          <div className="mb-6 bg-red-900 bg-opacity-50 border border-red-500 rounded-lg p-4 text-center text-red-200">
            {error}
          </div>
        )}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {marketData.map((crypto, index) => (
            <div key={index} className="bg-card-bg rounded-lg p-6 text-center hover:bg-hover-bg transition-all border border-app-border hover:border-primary-500 hover:shadow-lg">
              <div className="flex items-center justify-center mb-2">
                <h3 className="text-lg font-semibold text-app-text">{crypto.symbol}</h3>
                <span className="text-sm text-muted-text ml-2">({crypto.name})</span>
              </div>
              <div className="text-2xl font-bold text-app-text mb-2">
                ${crypto.price_usd?.toFixed(2) || 'N/A'}
              </div>
              <div className={`text-sm font-semibold mb-2 ${
                crypto.percent_change_24h >= 0 ? 'text-trading-profit' : 'text-trading-loss'
              }`}>
                {crypto.percent_change_24h >= 0 ? '+' : ''}
                {crypto.percent_change_24h?.toFixed(2) || '0.00'}%
              </div>
              <div className="text-xs text-muted-text">
                Market Cap: {formatMarketCap(crypto.market_cap_usd)}
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
};

export default MarketOverview;