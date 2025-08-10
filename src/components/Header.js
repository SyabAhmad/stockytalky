import React from 'react';
import { Link, useNavigate } from 'react-router-dom';

const Header = () => {
  const navigate = useNavigate();
  const isLoggedIn = !!localStorage.getItem('token');

  const handleLogout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('user_id');
    navigate('/login');
  };

  return (
    <header className="bg-dark-900 border-b border-app-border shadow-lg">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between items-center h-16">
          <div className="flex items-center">
            <h1 className="text-2xl font-bold bg-gradient-to-r from-primary-400 to-accent-pink bg-clip-text text-transparent">
              StockyTalky
            </h1>
          </div>
          <nav className="hidden md:flex space-x-8">
            <Link to="/" className="text-muted-text hover:text-primary-400 px-3 py-2 text-sm font-medium transition-colors">Home</Link>
            <Link to="/market" className="text-muted-text hover:text-primary-400 px-3 py-2 text-sm font-medium transition-colors">Markets</Link>
            <Link to="/portfolio" className="text-muted-text hover:text-primary-400 px-3 py-2 text-sm font-medium transition-colors">Portfolio</Link>
            <Link to="/analysis" className="text-muted-text hover:text-primary-400 px-3 py-2 text-sm font-medium transition-colors">Analysis</Link>
            <Link to="/news" className="text-muted-text hover:text-primary-400 px-3 py-2 text-sm font-medium transition-colors">News</Link>
          </nav>
          <div className="flex items-center space-x-4">
            {isLoggedIn && (
              <Link
                to="/sync"
                className="text-primary-400 hover:text-primary-300 px-4 py-2 text-sm font-medium transition-colors"
              >
                Sync Data
              </Link>
            )}
            {!isLoggedIn ? (
              <>
                <Link to="/login" className="text-muted-text hover:text-primary-400 px-4 py-2 text-sm font-medium transition-colors">Login</Link>
                <Link to="/signup" className="bg-gradient-to-r from-primary-600 to-primary-700 hover:from-primary-700 hover:to-primary-800 text-white px-4 py-2 rounded-md text-sm font-medium transition-all shadow-lg">
                  Sign Up
                </Link>
              </>
            ) : (
              <button
                onClick={handleLogout}
                className="bg-gradient-to-r from-primary-600 to-primary-700 hover:from-primary-700 hover:to-primary-800 text-white px-4 py-2 rounded-md text-sm font-medium transition-all shadow-lg"
              >
                Logout
              </button>
            )}
          </div>
        </div>
      </div>
    </header>
  );
};

export default Header;