import React from 'react';

const StockCard = ({ stock }) => {
  const isPositive = stock.change > 0;

  return (
    <div className="bg-card-bg rounded-lg shadow-lg p-6 hover:bg-hover-bg transition-all border border-app-border hover:border-primary-500 hover:shadow-xl">
      <div className="flex justify-between items-start mb-4">
        <div>
          <div className="text-xl font-bold text-app-text">{stock.symbol}</div>
          <div className="text-sm text-muted-text">{stock.name}</div>
        </div>
      </div>
      
      <div className="text-2xl font-bold text-app-text mb-2">${stock.price}</div>
      
      <div className={`text-sm font-semibold mb-2 ${isPositive ? 'text-trading-profit' : 'text-trading-loss'}`}>
        {isPositive ? '+' : ''}{stock.change} ({isPositive ? '+' : ''}{stock.changePercent}%)
      </div>
      
      <div className="text-sm text-muted-text mb-4">Volume: {stock.volume}</div>
      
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

export default StockCard;