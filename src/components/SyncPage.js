import React, { useState } from 'react';
import Header from './Header';
import Footer from './Footer';
import SyncTable from './SyncTable';

const SyncPage = () => {
  const [step, setStep] = useState('ask'); // 'ask', 'ready'
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [isSyncing, setIsSyncing] = useState(false);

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
      <section className="bg-gradient-to-br from-dark-900 via-dark-800 to-primary-900 min-h-screen py-8">
        <div className="max-w-4xl mx-auto px-4">
          <div className="text-center mb-10">
            <h1 className="text-4xl md:text-5xl font-bold text-white tracking-tight mb-3">
              Data Synchronization
            </h1>
            <p className="text-muted-text text-lg max-w-2xl mx-auto">
              Keep your cryptocurrency data up-to-date with real-time market information
            </p>
          </div>

          <div className="bg-card-bg rounded-2xl shadow-xl border border-app-border overflow-hidden">
            {step === 'ask' ? (
              <div className="p-8">
                <div className="text-center mb-8">
                  <div className="bg-primary-600/10 w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-4">
                    <svg className="w-8 h-8 text-primary-400" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
                    </svg>
                  </div>
                  <h2 className="text-2xl font-bold text-app-text mb-2">Admin Authentication Required</h2>
                  <p className="text-muted-text">Please enter the admin password to access sync controls</p>
                </div>

                <form onSubmit={handlePasswordSubmit} className="max-w-md mx-auto">
                  <div className="mb-6">
                    <label className="block text-app-text font-medium mb-2">Admin Password</label>
                    <input
                      type="password"
                      className="w-full px-4 py-3 rounded-xl border border-app-border bg-dark-800 text-app-text focus:outline-none focus:ring-2 focus:ring-primary-500"
                      value={password}
                      onChange={e => setPassword(e.target.value)}
                      placeholder="Enter password"
                      required
                    />
                  </div>
                  
                  {error && (
                    <div className="mb-4 p-3 bg-red-500/10 border border-red-500/30 rounded-lg text-red-400 text-center">
                      {error}
                    </div>
                  )}
                  
                  <button
                    type="submit"
                    className="w-full py-3 rounded-xl bg-gradient-to-r from-primary-600 to-primary-700 hover:from-primary-700 hover:to-primary-800 text-white font-semibold shadow-lg transition-all transform hover:scale-[1.02]"
                  >
                    Authenticate & Proceed
                  </button>
                </form>
              </div>
            ) : (
              <div className="p-6">
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-8 p-4 bg-dark-800/50 rounded-xl">
                  <div className="flex items-center">
                    <div className={`w-3 h-3 rounded-full mr-3 ${isSyncing ? 'bg-green-500 animate-pulse' : 'bg-amber-500'}`}></div>
                    <div>
                      <h2 className="text-xl font-bold text-app-text">
                        {isSyncing ? 'Sync in Progress' : 'Sync Ready'}
                      </h2>
                      <p className="text-muted-text text-sm">
                        {isSyncing 
                          ? 'Real-time data synchronization is active' 
                          : 'Ready to synchronize your crypto data'}
                      </p>
                    </div>
                  </div>
                  
                  <div className="flex gap-3">
                    <button
                      onClick={handleStartSync}
                      disabled={isSyncing}
                      className={`flex items-center gap-2 px-5 py-2.5 rounded-xl font-semibold shadow transition-all text-white ${
                        isSyncing 
                          ? 'bg-green-700 cursor-not-allowed' 
                          : 'bg-gradient-to-r from-green-500 to-green-600 hover:from-green-600 hover:to-green-700 transform hover:scale-105'
                      }`}
                    >
                      <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M14.752 11.168l-3.197-2.132A1 1 0 0010 9.87v4.263a1 1 0 001.555.832l3.197-2.132a1 1 0 000-1.664z" />
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                      </svg>
                      Start Sync
                    </button>
                    <button
                      onClick={handleStopSync}
                      disabled={!isSyncing}
                      className={`flex items-center gap-2 px-5 py-2.5 rounded-xl font-semibold shadow transition-all text-white ${
                        !isSyncing 
                          ? 'bg-gray-700 cursor-not-allowed' 
                          : 'bg-gradient-to-r from-pink-500 to-pink-600 hover:from-pink-600 hover:to-pink-700 transform hover:scale-105'
                      }`}
                    >
                      <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 10a1 1 0 011-1h4a1 1 0 011 1v4a1 1 0 01-1 1h-4a1 1 0 01-1-1v-4z" />
                      </svg>
                      Stop Sync
                    </button>
                  </div>
                </div>

                {error && (
                  <div className="mb-6 p-4 bg-red-500/10 border border-red-500/30 rounded-xl text-red-400">
                    <div className="flex items-center">
                      <svg className="w-5 h-5 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                      </svg>
                      {error}
                    </div>
                  </div>
                )}

                <div className="mb-6">
                  <h3 className="text-lg font-semibold text-app-text mb-3">Sync Status</h3>
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <div className="bg-dark-800/50 p-4 rounded-xl border border-app-border">
                      <div className="text-primary-400 text-2xl font-bold mb-1">24/7</div>
                      <div className="text-muted-text text-sm">Continuous Sync</div>
                    </div>
                    <div className="bg-dark-800/50 p-4 rounded-xl border border-app-border">
                      <div className="text-primary-400 text-2xl font-bold mb-1">Real-time</div>
                      <div className="text-muted-text text-sm">Market Updates</div>
                    </div>
                    <div className="bg-dark-800/50 p-4 rounded-xl border border-app-border">
                      <div className="text-primary-400 text-2xl font-bold mb-1">Secure</div>
                      <div className="text-muted-text text-sm">Encrypted Transfer</div>
                    </div>
                  </div>
                </div>

                <div className="border-t border-app-border pt-6">
                  <h3 className="text-xl font-bold text-app-text mb-4">Synced Assets</h3>
                  <div className="rounded-xl overflow-hidden">
                    <SyncTable />
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      </section>
      <Footer />
    </>
  );
};

export default SyncPage;