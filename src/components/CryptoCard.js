import React from 'react';

const CryptoCard = ({ crypto }) => {
  const isPositive = crypto.percent_change_24h >= 0;

  const formatVolume = (volume) => {
    if (volume >= 1e9) return `$${(volume / 1e9).toFixed(1)}B`;
    if (volume >= 1e6) return `$${(volume / 1e6).toFixed(1)}M`;
    if (volume >= 1e3) return `$${(volume / 1e3).toFixed(1)}K`;
    return `$${volume?.toFixed(2) || '0'}`;
  };

  const formatPrice = (price) => {
    if (price >= 1) return `$${price.toFixed(2)}`;
    return `$${price.toFixed(6)}`;
  };

  return (
    <div className="bg-card-bg rounded-lg shadow-lg p-6 hover:bg-hover-bg transition-all border border-app-border hover:border-primary-500 hover:shadow-xl">
      <div className="flex justify-between items-start mb-4">
        <div>
          <div className="text-xl font-bold text-app-text">{crypto.symbol}</div>
          <div className="text-sm text-muted-text">{crypto.name}</div>
        </div>
        <div className={`px-2 py-1 rounded-full text-xs font-semibold ${
          isPositive ? 'bg-trading-profit bg-opacity-20 text-trading-profit' : 'bg-trading-loss bg-opacity-20 text-trading-loss'
        }`}>
          {isPositive ? '+' : ''}{crypto.percent_change_24h?.toFixed(2) || '0.00'}%
        </div>
      </div>
      
      <div className="text-2xl font-bold text-app-text mb-2">
        {formatPrice(crypto.price_usd)}
      </div>
      
      <div className="text-sm text-muted-text mb-4">
        Volume: {formatVolume(crypto.volume_24h_usd)}
      </div>
      
      <div className="flex space-x-2">
        <button className="flex-1 bg-gradient-to-r from-trading-profit to-accent-cyan hover:from-green-600 hover:to-cyan-500 text-white py-2 px-3 rounded text-sm font-medium transition-all">
          Buy
        </button>
        <button className="flex-1 bg-gradient-to-r from-trading-loss to-accent-pink hover:from-red-600 hover:to-pink-500 text-white py-2 px-3 rounded text-sm font-medium transition-all">
          Sell
        </button>
        <button className="flex-1 bg-gradient-to-r from-primary-600 to-primary-700 hover:from-primary-700 hover:to-primary-800 text-white py-2 px-3 rounded text-sm font-medium transition-all">
          Watch
        </button>
      </div>
    </div>
  );
};

export default CryptoCard;