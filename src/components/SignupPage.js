import React, { useState } from 'react';
import Header from './Header';
import Footer from './Footer';
import { useNavigate, Link } from 'react-router-dom';

const SignupPage = () => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [error, setError] = useState('');
  const navigate = useNavigate();

  const handleSignup = async (e) => {
    e.preventDefault();
    setError('');
    if (password !== confirm) {
      setError('Passwords do not match');
      return;
    }
    try {
      const res = await fetch('http://localhost:8000/api/auth/signup', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password })
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Signup failed');
        return;
      }
      localStorage.setItem('token', data.token);
      localStorage.setItem('user_id', data.user_id);
      navigate('/portfolio');
    } catch (err) {
      setError('Network error');
    }
  };

  return (
    <>
      <Header />
      <section className="bg-gradient-to-br from-dark-900 via-dark-800 to-primary-900 min-h-screen flex items-center justify-center py-12">
        <div className="bg-card-bg rounded-xl shadow-lg border border-app-border p-8 w-full max-w-md">
          <h2 className="text-3xl font-bold mb-6 text-center text-app-text">Sign Up</h2>
          <form onSubmit={handleSignup} className="space-y-5">
            <input
              type="email"
              placeholder="Email"
              className="w-full px-4 py-2 rounded-md border border-app-border bg-dark-800 text-app-text placeholder:text-muted-text"
              value={email}
              onChange={e => setEmail(e.target.value)}
              required
            />
            <input
              type="password"
              placeholder="Password"
              className="w-full px-4 py-2 rounded-md border border-app-border bg-dark-800 text-app-text placeholder:text-muted-text"
              value={password}
              onChange={e => setPassword(e.target.value)}
              required
            />
            <input
              type="password"
              placeholder="Confirm Password"
              className="w-full px-4 py-2 rounded-md border border-app-border bg-dark-800 text-app-text placeholder:text-muted-text"
              value={confirm}
              onChange={e => setConfirm(e.target.value)}
              required
            />
            {error && <div className="text-red-500 text-sm">{error}</div>}
            <button
              type="submit"
              className="w-full py-2 rounded-md bg-primary-600 hover:bg-primary-700 text-white font-semibold shadow transition-all"
            >
              Sign Up
            </button>
          </form>
          <div className="text-center mt-4 text-muted-text">
            Already have an account?{' '}
            <Link to="/login" className="text-primary-400 hover:underline">Login</Link>
          </div>
        </div>
      </section>
      <Footer />
    </>
  );
};

export default SignupPage;