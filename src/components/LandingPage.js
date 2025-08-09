import React from 'react';
import Header from './Header';
import Hero from './Hero';
import StockGrid from './StockGrid';
import MarketOverview from './MarketOverview';
import TradingFeatures from './TradingFeatures';
import Footer from './Footer';

const LandingPage = () => {
  return (
    <div className="min-h-screen bg-app-bg text-app-text">
      <Header />
      <Hero />
      <MarketOverview />
      <StockGrid />
      <TradingFeatures />
      <Footer />
    </div>
  );
};

export default LandingPage;