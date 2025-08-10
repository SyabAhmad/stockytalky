import React, { useEffect, useState } from 'react';

const SyncTable = () => {
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const fetchTable = async () => {
      setLoading(true);
      setError('');
      try {
        const res = await fetch('http://localhost:8000/api/crypto/table');
        if (!res.ok) throw new Error('Failed to fetch table');
        const data = await res.json();
        setRows(data);
      } catch (err) {
        setError('Could not load table');
      }
      setLoading(false);
    };
    fetchTable();
  }, []);

  if (loading) return <div className="text-app-text">Loading table...</div>;
  if (error) return <div className="text-red-500">{error}</div>;
  if (!rows.length) return <div className="text-app-text">No data found.</div>;

  return (
    <div className="overflow-x-auto mt-6">
      <table className="min-w-full bg-dark-800 text-app-text rounded-lg shadow">
        <thead>
          <tr>
            <th className="px-3 py-2">Symbol</th>
            <th className="px-3 py-2">Price (USD)</th>
            <th className="px-3 py-2">Market Cap</th>
            <th className="px-3 py-2">24h Volume</th>
            <th className="px-3 py-2">24h %</th>
            <th className="px-3 py-2">Timestamp</th>
          </tr>
        </thead>
        <tbody>
          {rows.map(row => (
            <tr key={row.id} className="border-b border-dark-700 hover:bg-dark-700 transition">
              <td className="px-3 py-2 font-bold">{row.symbol}</td>
              <td className="px-3 py-2">{row.price_usd?.toLocaleString(undefined, {maximumFractionDigits: 8})}</td>
              <td className="px-3 py-2">{row.market_cap_usd?.toLocaleString()}</td>
              <td className="px-3 py-2">{row.volume_24h_usd?.toLocaleString()}</td>
              <td className={`px-3 py-2 ${row.percent_change_24h > 0 ? 'text-green-400' : row.percent_change_24h < 0 ? 'text-red-400' : ''}`}>{row.percent_change_24h?.toFixed(2)}%</td>
              <td className="px-3 py-2 text-xs">{row.timestamp}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
};

export default SyncTable;
