const API_BASE_URL = 'http://localhost:8000';

export const fetchPortfolio = async () => {
  const res = await fetch(`${API_BASE_URL}/api/portfolio`);
  if (!res.ok) throw new Error('Failed to fetch portfolio');
  return await res.json();
};

export const addToPortfolio = async (symbol, amount) => {
  const res = await fetch(`${API_BASE_URL}/api/portfolio`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ symbol, amount }),
  });
  if (!res.ok) throw new Error('Failed to add asset');
  return await res.json();
};
