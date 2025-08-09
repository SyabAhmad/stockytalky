import React from 'react';

const TradingFeatures = () => {
  const features = [
    {
      title: 'Real-time Trading',
      description: 'Execute trades instantly with real-time market data',
      icon: '📈',
      color: 'from-trading-profit to-accent-cyan'
    },
    {
      title: 'Advanced Analytics',
      description: 'Comprehensive charts and technical analysis tools',
      icon: '📊',
      color: 'from-primary-600 to-accent-blue'
    },
    {
      title: 'Portfolio Management',
      description: 'Track and manage your investments efficiently',
      icon: '💼',
      color: 'from-accent-pink to-primary-400'
    },
    {
      title: 'Risk Management',
      description: 'Set stop-loss and take-profit orders automatically',
      icon: '🛡️',
      color: 'from-trading-warning to-accent-yellow'
    },
    {
      title: 'Market News',
      description: 'Stay updated with latest market news and insights',
      icon: '📰',
      color: 'from-accent-cyan to-primary-500'
    },
    {
      title: 'Mobile Trading',
      description: 'Trade on the go with our mobile application',
      icon: '📱',
      color: 'from-primary-500 to-accent-pink'
    }
  ];

  return (
    <section className="py-16 bg-dark-800">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <h2 className="text-3xl font-bold text-center mb-12 text-app-text">Why Choose StockyTalky?</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
          {features.map((feature, index) => (
            <div key={index} className="text-center p-6 bg-card-bg rounded-lg hover:bg-hover-bg transition-all border border-app-border hover:border-primary-500 hover:shadow-lg">
              <div className={`text-4xl mb-4 p-3 rounded-full bg-gradient-to-r ${feature.color} w-16 h-16 mx-auto flex items-center justify-center`}>
                {feature.icon}
              </div>
              <h3 className="text-xl font-semibold mb-3 text-app-text">{feature.title}</h3>
              <p className="text-muted-text">{feature.description}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
};

export default TradingFeatures;