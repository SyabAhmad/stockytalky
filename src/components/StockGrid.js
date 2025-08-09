import React, { useState, useEffect } from 'react';
import CryptoCard from './CryptoCard';
import { fetchCryptoData } from '../services/api';

const StockGrid = () => {
  const [cryptos, setCryptos] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    const loadCryptoData = async () => {
      try {
        setLoading(true);
        const data = await fetchCryptoData(12); // Fetch top 12 cryptos
        setCryptos(data);
      } catch (err) {
        setError('Failed to load cryptocurrency data');
        // Fallback to dummy data
        setCryptos([
          { symbol: 'BTC', name: 'Bitcoin', price_usd: 45000, percent_change_24h: 2.5, volume_24h_usd: 25000000000 },
          { symbol: 'ETH', name: 'Ethereum', price_usd: 3200, percent_change_24h: -1.2, volume_24h_usd: 15000000000 },
          { symbol: 'BNB', name: 'BNB', price_usd: 320, percent_change_24h: 0.8, volume_24h_usd: 800000000 },
          { symbol: 'XRP', name: 'XRP', price_usd: 0.65, percent_change_24h: -0.3, volume_24h_usd: 1200000000 },
          { symbol: 'ADA', name: 'Cardano', price_usd: 0.48, percent_change_24h: 1.5, volume_24h_usd: 600000000 },
          { symbol: 'SOL', name: 'Solana', price_usd: 95, percent_change_24h: 3.2, volume_24h_usd: 2100000000 },
          { symbol: 'DOT', name: 'Polkadot', price_usd: 7.2, percent_change_24h: -0.8, volume_24h_usd: 340000000 },
          { symbol: 'DOGE', name: 'Dogecoin', price_usd: 0.08, percent_change_24h: 5.1, volume_24h_usd: 800000000 }
        ]);
      } finally {
        setLoading(false);
      }
    };

    loadCryptoData();
  }, []);

  if (loading) {
    return (
      <section className="py-16 bg-app-bg">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <h2 className="text-3xl font-bold text-center mb-12 text-app-text">Top Cryptocurrencies</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
            {[...Array(8)].map((_, index) => (
              <div key={index} className="bg-card-bg rounded-lg p-6 animate-pulse">
                <div className="h-4 bg-hover-bg rounded mb-2"></div>
                <div className="h-8 bg-hover-bg rounded mb-2"></div>
                <div className="h-4 bg-hover-bg rounded mb-4"></div>
                <div className="flex space-x-2">
                  <div className="flex-1 h-8 bg-hover-bg rounded"></div>
                  <div className="flex-1 h-8 bg-hover-bg rounded"></div>
                  <div className="flex-1 h-8 bg-hover-bg rounded"></div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>
    );
  }

  return (
    <section className="py-16 bg-app-bg">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <h2 className="text-3xl font-bold text-center mb-12 text-app-text">Top Cryptocurrencies</h2>
        {error && (
          <div className="mb-6 bg-red-900 bg-opacity-50 border border-red-500 rounded-lg p-4 text-center text-red-200">
            {error}
          </div>
        )}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
          {cryptos.map((crypto, index) => (
            <CryptoCard key={index} crypto={crypto} />
          ))}
        </div>
      </div>
    </section>
  );
};

export default StockGrid;