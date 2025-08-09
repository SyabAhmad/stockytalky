import React, { useState, useEffect } from 'react';
import { fetchTrendingCryptos } from '../services/api';

const Hero = () => {
  const [trendingData, setTrendingData] = useState([]);
  const [currentIndex, setCurrentIndex] = useState(0);

  useEffect(() => {
    const loadTrendingData = async () => {
      try {
        const data = await fetchTrendingCryptos();
        setTrendingData(data.slice(0, 5)); // Top 5 for animation
      } catch (error) {
        console.error('Error loading trending data:', error);
        // Fallback data
        setTrendingData([
          { symbol: 'BTC', percent_change_24h: 2.5 },
          { symbol: 'ETH', percent_change_24h: -1.2 },
          { symbol: 'BNB', percent_change_24h: 0.8 },
          { symbol: 'XRP', percent_change_24h: -0.3 },
          { symbol: 'ADA', percent_change_24h: 1.5 }
        ]);
      }
    };

    loadTrendingData();
  }, []);

  useEffect(() => {
    const interval = setInterval(() => {
      setCurrentIndex((prev) => (prev + 1) % trendingData.length);
    }, 2000);

    return () => clearInterval(interval);
  }, [trendingData.length]);

  const getBarHeight = (change) => {
    const normalized = Math.abs(change) * 10;
    return Math.max(20, Math.min(90, normalized));
  };

  const getBarColor = (change) => {
    return change >= 0 ? 'from-trading-profit to-accent-cyan' : 'from-trading-loss to-accent-pink';
  };

  return (
    <section className="bg-gradient-to-br from-dark-900 via-dark-800 to-primary-900 text-white py-20">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 items-center">
          <div>
            <h1 className="text-4xl md:text-6xl font-bold mb-6">
              Trade <span className="bg-gradient-to-r from-primary-400 to-accent-pink bg-clip-text text-transparent">Smart</span>, 
              Invest <span className="bg-gradient-to-r from-accent-cyan to-primary-400 bg-clip-text text-transparent">Better</span>
            </h1>
            <p className="text-xl mb-8 text-dark-300">
              Your all-in-one platform for cryptocurrency trading, market analysis, and portfolio management. 
              Make informed decisions with real-time data and advanced analytics.
            </p>
            <div className="flex flex-col sm:flex-row gap-4">
              <button className="bg-gradient-to-r from-primary-600 to-primary-700 hover:from-primary-700 hover:to-primary-800 text-white px-8 py-3 rounded-lg font-semibold transition-all shadow-lg hover:shadow-xl">
                Start Trading
              </button>
              <button className="border-2 border-primary-500 text-primary-400 px-8 py-3 rounded-lg font-semibold hover:bg-primary-500 hover:text-white transition-all">
                Explore Markets
              </button>
              <button className="bg-gradient-to-r from-accent-cyan to-primary-600 hover:from-cyan-600 hover:to-primary-700 text-white px-8 py-3 rounded-lg font-semibold transition-all shadow-lg hover:shadow-xl">
                Talk to AI
              </button>
            </div>
          </div>
          <div className="flex justify-center">
            <div className="bg-card-bg bg-opacity-50 backdrop-blur-sm rounded-lg p-8 border border-app-border">
              <div className="flex items-end space-x-2 h-32">
                {trendingData.map((crypto, index) => (
                  <div
                    key={crypto.symbol}
                    className={`bg-gradient-to-t ${getBarColor(crypto.percent_change_24h)} w-8 rounded transition-all duration-1000 transform ${
                      index === currentIndex ? 'scale-110' : 'scale-100'
                    }`}
                    style={{ height: `${getBarHeight(crypto.percent_change_24h)}%` }}
                    title={`${crypto.symbol}: ${crypto.percent_change_24h?.toFixed(2) || '0.00'}%`}
                  ></div>
                ))}
              </div>
              <div className="mt-4 text-center">
                <div className="text-sm text-muted-text">Live Market Data</div>
                {trendingData[currentIndex] && (
                  <div className="text-lg font-semibold">
                    {trendingData[currentIndex].symbol}: 
                    <span className={`ml-1 ${
                      trendingData[currentIndex].percent_change_24h >= 0 ? 'text-trading-profit' : 'text-trading-loss'
                    }`}>
                      {trendingData[currentIndex].percent_change_24h >= 0 ? '+' : ''}
                      {trendingData[currentIndex].percent_change_24h?.toFixed(2) || '0.00'}%
                    </span>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};

export default Hero;