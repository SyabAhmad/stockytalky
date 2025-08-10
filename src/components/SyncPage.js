import React, { useState, useEffect } from 'react';
import Header from './Header';
import Footer from './Footer';


const SyncPage = () => {
  const [step, setStep] = useState('ask'); // 'ask', 'ready'
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [isSyncing, setIsSyncing] = useState(false);
  // logs removed

  const handlePasswordSubmit = (e) => {
    e.preventDefault();
    setError('');
    if (password === '12345') {
      setStep('ready');
    } else {
      setError('Incorrect admin password');
    }
  };

    const handleStartSync = async () => {
        setError('');
        try {
            const res = await fetch('http://localhost:8000/api/sync/start', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({ password }),
            });
            if (res.ok) {
                setIsSyncing(true);
            } else {
                const data = await res.json().catch(() => ({}));
                setError(data.error || 'Failed to start sync');
                setIsSyncing(false);
            }
        } catch (err) {
            setError('Network error');
            setIsSyncing(false);
        }
    };

  // Removed polling of sync status. isSyncing is only updated after start/stop actions.

  // logs scroll effect removed

    const handleStopSync = async () => {
        try {
            const res = await fetch('http://localhost:8000/api/sync/stop', { method: 'POST' });
            if (res.ok) {
                setIsSyncing(false);
            }
        } catch (err) {
            // Optionally show error
        }
    };

  return (
    <>
      <Header />
      <section className="bg-gradient-to-br from-dark-900 via-dark-800 to-primary-900 min-h-screen py-12">
        <div className="max-w-2xl mx-auto px-4">
          <h1 className="text-3xl font-bold mb-8 text-white text-center">Sync Crypto Data</h1>
          {step === 'ready' && (
            <div className="flex justify-center gap-4 mb-6">
              <button
                onClick={handleStartSync}
                disabled={isSyncing}
                className={`flex items-center gap-2 px-5 py-2 rounded-full font-semibold shadow transition-all text-white text-base bg-gradient-to-r from-green-400 to-green-600 hover:from-green-500 hover:to-green-700 focus:outline-none ${isSyncing ? 'opacity-60 cursor-not-allowed' : ''}`}
              >
                <span role="img" aria-label="play">▶️</span> Start Sync
              </button>
              <button
                onClick={handleStopSync}
                disabled={!isSyncing}
                className={`flex items-center gap-2 px-5 py-2 rounded-full font-semibold shadow transition-all text-white text-base bg-gradient-to-r from-pink-400 to-pink-600 hover:from-pink-500 hover:to-pink-700 focus:outline-none ${!isSyncing ? 'opacity-60 cursor-not-allowed' : ''}`}
              >
                <span role="img" aria-label="stop">⏹️</span> Stop Sync
              </button>
            </div>
          )}
          {step === 'ask' && (
            <form onSubmit={handlePasswordSubmit} className="bg-card-bg rounded-xl shadow-lg border border-app-border p-8 flex flex-col gap-6">
              <label className="text-app-text font-medium text-lg">Enter admin password (12345) to sync data:</label>
              <input
                type="password"
                className="px-4 py-2 rounded-md border border-app-border bg-dark-800 text-app-text"
                value={password}
                onChange={e => setPassword(e.target.value)}
                required
              />
              {error && <div className="text-red-500">{error}</div>}
              <button
                type="submit"
                className="py-2 rounded-md bg-primary-600 hover:bg-primary-700 text-white font-semibold shadow transition-all"
              >
                Continue
              </button>
            </form>
          )}
          {/* Log box and logs UI removed as requested */}
          {step === 'ready' && (
            <div className="bg-card-bg rounded-xl shadow-lg border border-app-border p-8 text-center">
              <div className="text-primary-400 text-xl mb-4">{isSyncing ? 'Syncing in progress...' : 'Sync Ready!'}</div>
              <div className="text-app-text mb-4">{isSyncing ? 'Syncing your crypto data. You can stop syncing anytime.' : 'You can now start syncing your data.'}</div>
            </div>
          )}
        </div>
      </section>
      <Footer />
    </>
  );
};

export default SyncPage;