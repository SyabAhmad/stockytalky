import React from 'react';
import Header from './Header';
import Footer from './Footer';

const NewsPage = () => {
  // Placeholder news data - replace with actual API data
  const newsItems = [
    {
      id: 1,
      title: "Bitcoin Reaches New All-Time High Amid Institutional Adoption",
      summary: "Major corporations continue to add Bitcoin to their treasury reserves as the price突破s $70,000 for the first time.",
      source: "Crypto Daily",
      timestamp: "2 hours ago",
      category: "Market"
    },
    {
      id: 2,
      title: "Ethereum 2.0 Upgrade Shows Promising Results in Test Networks",
      summary: "The latest phase of Ethereum's scalability upgrade demonstrates significant performance improvements ahead of mainnet deployment.",
      source: "Blockchain Times",
      timestamp: "5 hours ago",
      category: "Technology"
    },
    {
      id: 3,
      title: "Regulatory Clarity Boosts Crypto Market Confidence",
      summary: "New framework from financial regulators provides clearer guidelines for digital asset exchanges and custodians.",
      source: "Finance Watch",
      timestamp: "1 day ago",
      category: "Regulation"
    },
    {
      id: 4,
      title: "DeFi Protocol Surpasses $10 Billion in Total Value Locked",
      summary: "Decentralized finance continues its explosive growth trajectory with record user adoption metrics.",
      source: "DeFi Pulse",
      timestamp: "1 day ago",
      category: "DeFi"
    },
    {
      id: 5,
      title: "Central Bank Digital Currencies Gain Momentum Globally",
      summary: "Over 80 countries are now exploring or developing their own digital currencies, according to latest IMF report.",
      source: "Global Finance",
      timestamp: "2 days ago",
      category: "CBDC"
    }
  ];

  return (
    <>
      <Header />
      <section className="bg-gradient-to-br from-dark-900 via-dark-800 to-primary-900 min-h-screen py-8">
        <div className="max-w-6xl mx-auto px-4">
          <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-8">
            <div>
              <h1 className="text-4xl md:text-5xl font-bold text-white tracking-tight">
                Crypto News
              </h1>
              <p className="text-muted-text mt-2">
                Stay updated with the latest developments in cryptocurrency and blockchain
              </p>
            </div>
            <div className="mt-4 md:mt-0">
              <div className="bg-dark-800 rounded-full px-4 py-2 flex items-center">
                <div className="w-3 h-3 rounded-full bg-green-500 mr-2 animate-pulse"></div>
                <span className="text-app-text">Live Updates</span>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
            {/* Categories sidebar */}
            <div className="lg:col-span-1">
              <div className="bg-card-bg rounded-2xl shadow-xl border border-app-border p-5 sticky top-6">
                <h2 className="text-xl font-bold text-app-text mb-4">Categories</h2>
                <ul className="space-y-2">
                  {['All News', 'Market', 'Technology', 'Regulation', 'DeFi', 'NFTs', 'Mining', 'Security'].map((category) => (
                    <li key={category}>
                      <button className={`w-full text-left px-4 py-2 rounded-lg transition-all ${
                        category === 'All News' 
                          ? 'bg-primary-600 text-white shadow-md' 
                          : 'text-muted-text hover:bg-dark-800 hover:text-app-text'
                      }`}>
                        {category}
                      </button>
                    </li>
                  ))}
                </ul>
                
                <div className="mt-8">
                  <h3 className="text-lg font-semibold text-app-text mb-3">Top Sources</h3>
                  <div className="space-y-3">
                    {['CoinDesk', 'Cointelegraph', 'CryptoSlate', 'The Block', 'Decrypt'].map((source) => (
                      <div key={source} className="flex items-center">
                        <div className="bg-dark-800 w-10 h-10 rounded-full flex items-center justify-center mr-3">
                          <span className="font-bold text-primary-400">{source.charAt(0)}</span>
                        </div>
                        <span className="text-app-text">{source}</span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>

            {/* Main news content */}
            <div className="lg:col-span-3">
              <div className="bg-card-bg rounded-2xl shadow-xl border border-app-border p-6">
                <div className="flex flex-col md:flex-row md:items-center justify-between mb-6 gap-4">
                  <h2 className="text-2xl font-bold text-app-text">Latest Updates</h2>
                  <div className="relative">
                    <input
                      type="text"
                      placeholder="Search news..."
                      className="bg-dark-800 text-app-text rounded-full py-2 px-4 pl-10 focus:outline-none focus:ring-2 focus:ring-primary-500 w-full md:w-64"
                    />
                    <svg className="w-5 h-5 text-muted-text absolute left-3 top-2.5" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                    </svg>
                  </div>
                </div>

                <div className="space-y-6">
                  {newsItems.map((item) => (
                    <div 
                      key={item.id} 
                      className="border border-app-border rounded-xl p-5 hover:bg-dark-800/50 transition-all duration-300 cursor-pointer group"
                    >
                      <div className="flex flex-col md:flex-row">
                        <div className="md:w-1/4 mb-4 md:mb-0 md:mr-6">
                          <div className="bg-gradient-to-br from-primary-700 to-primary-900 rounded-lg h-32 md:h-full flex items-center justify-center">
                            <span className="text-4xl font-bold text-white opacity-20">{item.category.charAt(0)}</span>
                          </div>
                        </div>
                        <div className="md:w-3/4">
                          <div className="flex flex-wrap items-center gap-2 mb-3">
                            <span className="bg-primary-600/20 text-primary-400 text-xs px-2 py-1 rounded-full">
                              {item.category}
                            </span>
                            <span className="text-muted-text text-sm">{item.timestamp}</span>
                            <span className="text-muted-text text-sm">•</span>
                            <span className="text-muted-text text-sm">{item.source}</span>
                          </div>
                          <h3 className="text-xl font-bold text-app-text mb-2 group-hover:text-primary-400 transition-colors">
                            {item.title}
                          </h3>
                          <p className="text-muted-text mb-4">
                            {item.summary}
                          </p>
                          <div className="flex items-center">
                            <button className="text-primary-400 font-medium hover:text-primary-300 flex items-center">
                              Read full story
                              <svg className="w-4 h-4 ml-1" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                              </svg>
                            </button>
                          </div>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>

                <div className="mt-8 flex justify-center">
                  <button className="bg-dark-800 hover:bg-dark-700 text-app-text px-6 py-3 rounded-full font-medium border border-app-border transition-all">
                    Load More News
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>
      <Footer />
    </>
  );
};

export default NewsPage;