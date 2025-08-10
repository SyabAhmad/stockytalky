// Fetch all price points for a symbol (not grouped by day)
export const fetchCryptoHistoryPoints = async (symbol, limit = 100) => {
  try {
    const data = await apiCall(`/api/crypto/history_points/${symbol}?limit=${limit}`);
    return data || [];
  } catch (error) {
    console.error('Error fetching crypto history points:', error);
    return [];
  }
};
const API_BASE_URL = 'http://localhost:8000';

// Helper function to handle API calls with better error handling
const apiCall = async (endpoint, options = {}) => {
  try {
    const response = await fetch(`${API_BASE_URL}${endpoint}`, {
      headers: {
        'Content-Type': 'application/json',
        ...options.headers,
      },
      ...options,
    });
    
    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`);
    }
    
    return await response.json();
  } catch (error) {
    console.error(`API call failed for ${endpoint}:`, error);
    throw error;
  }
};

export const fetchCryptoData = async (limit = 100) => {
  try {
    const data = await apiCall(`/api/crypto/latest?limit=${limit}`);
    return data || [];
  } catch (error) {
    console.error('Error fetching crypto data:', error);
    // Return fallback data that matches backend schema
    return [
      { symbol: 'BTC', name: 'Bitcoin', price_usd: 45000, percent_change_24h: 2.5, volume_24h_usd: 25000000000, market_cap_usd: 850000000000 },
      { symbol: 'ETH', name: 'Ethereum', price_usd: 3200, percent_change_24h: -1.2, volume_24h_usd: 15000000000, market_cap_usd: 380000000000 },
      { symbol: 'BNB', name: 'BNB', price_usd: 320, percent_change_24h: 0.8, volume_24h_usd: 800000000, market_cap_usd: 50000000000 },
      { symbol: 'XRP', name: 'XRP', price_usd: 0.65, percent_change_24h: -0.3, volume_24h_usd: 1200000000, market_cap_usd: 35000000000 },
      { symbol: 'ADA', name: 'Cardano', price_usd: 0.48, percent_change_24h: 1.5, volume_24h_usd: 600000000, market_cap_usd: 20000000000 },
      { symbol: 'SOL', name: 'Solana', price_usd: 95, percent_change_24h: 3.2, volume_24h_usd: 2100000000, market_cap_usd: 40000000000 },
      { symbol: 'DOT', name: 'Polkadot', price_usd: 7.2, percent_change_24h: -0.8, volume_24h_usd: 340000000, market_cap_usd: 8000000000 },
      { symbol: 'DOGE', name: 'Dogecoin', price_usd: 0.08, percent_change_24h: 5.1, volume_24h_usd: 800000000, market_cap_usd: 11000000000 }
    ];
  }
};

export const fetchMarketOverview = async () => {
  try {
    const data = await apiCall('/api/crypto/market-overview');
    return data || [];
  } catch (error) {
    console.error('Error fetching market overview:', error);
    return [
      { symbol: 'BTC', name: 'Bitcoin', price_usd: 45000, percent_change_24h: 2.5, market_cap_usd: 850000000000 },
      { symbol: 'ETH', name: 'Ethereum', price_usd: 3200, percent_change_24h: -1.2, market_cap_usd: 380000000000 },
      { symbol: 'BNB', name: 'BNB', price_usd: 320, percent_change_24h: 0.8, market_cap_usd: 50000000000 },
      { symbol: 'XRP', name: 'XRP', price_usd: 0.65, percent_change_24h: -0.3, market_cap_usd: 35000000000 }
    ];
  }
};

export const fetchCryptoAnalysis = async (symbol) => {
  try {
    const data = await apiCall(`/api/crypto/analysis/${symbol}`);
    return data || {
      symbol: symbol,
      current_price: 0,
      percent_change_24h: 0,
      recommendation: 'Unable to fetch analysis at this time.',
      last_updated: new Date().toISOString()
    };
  } catch (error) {
    console.error('Error fetching crypto analysis:', error);
    return {
      symbol: symbol,
      current_price: 0,
      percent_change_24h: 0,
      recommendation: 'Unable to fetch analysis at this time. Please try again later.',
      last_updated: new Date().toISOString()
    };
  }
};

export const fetchTrendingCryptos = async () => {
  try {
    const response = await fetch('/api/crypto/trending');
    if (!response.ok) throw new Error('Failed to fetch trending cryptos');
    return await response.json();
  } catch (error) {
    console.error('Error fetching trending cryptos:', error);
    return [
      { symbol: 'BTC', percent_change_24h: 2.5, price_usd: 45000, volume_24h_usd: 25000000000 },
      { symbol: 'ETH', percent_change_24h: -1.2, price_usd: 3200, volume_24h_usd: 15000000000 },
      { symbol: 'BNB', percent_change_24h: 0.8, price_usd: 320, volume_24h_usd: 800000000 },
      { symbol: 'XRP', percent_change_24h: -0.3, price_usd: 0.65, volume_24h_usd: 1200000000 },
      { symbol: 'ADA', percent_change_24h: 1.5, price_usd: 0.48, volume_24h_usd: 600000000 }
    ];
  }
};

export const sendChatMessage = async (message) => {
  try {
    const data = await apiCall('/api/chat', {
      method: 'POST',
      body: JSON.stringify({ message }),
    });
    return data || { response: "I'm having trouble processing your request." };
  } catch (error) {
    console.error('Error sending chat message:', error);
    return { response: "I'm having trouble connecting to the server right now. Please try again later." };
  }
};

export const fetchCryptoHistory = async (symbol, days = 30) => {
  try {
    const data = await apiCall(`/api/crypto/history/${symbol}?days=${days}`);
    return data || [];
  } catch (error) {
    console.error('Error fetching crypto history:', error);
    return [];
  }
};

export const fetchAvailableSymbols = async () => {
  try {
    const data = await apiCall('/api/crypto/symbols');
    return data || [];
  } catch (error) {
    console.error('Error fetching available symbols:', error);
    return ['BTC', 'ETH', 'BNB', 'XRP', 'ADA', 'SOL', 'DOT', 'DOGE'];
  }
};

// Health check to test API connection
export const checkAPIHealth = async () => {
  try {
    const data = await apiCall('/health');
    return data.status === 'healthy';
  } catch (error) {
    console.error('API health check failed:', error);
    return false;
  }
};