import './App.css';
import { BrowserRouter as Router, Route, Routes, Navigate } from 'react-router-dom';
import LandingPage from './components/LandingPage';
import MarketPage from './components/MarketPage';
import PortfolioPage from './components/PortfolioPage';
import LoginPage from './components/LoginPage';
import SignupPage from './components/SignupPage';
import AnalysisPage from './components/AnalysisPage';
import NewsPage from './components/NewsPage';
import SyncPage from './components/SyncPage'; // Import SyncPage
// import Chatbot from './components/Chatbot'; // if you use it

// Dummy auth check (replace with real auth logic)
const isAuthenticated = () => {
  return !!localStorage.getItem('token');
};

// PrivateRoute wrapper
const PrivateRoute = ({ children }) => {
  return isAuthenticated() ? children : <Navigate to="/login" />;
};

function App() {
  return (
    <Router>
      <div className="App">
        <Routes>
          {/* Public Routes */}
          <Route path="/" element={<LandingPage />} />
          <Route path="/market" element={<MarketPage />} />
          <Route path="/login" element={<LoginPage />} />
          <Route path="/signup" element={<SignupPage />} />
          <Route path="/analysis" element={<AnalysisPage />} />
          <Route path="/news" element={<NewsPage />} />

          {/* Private Route Example */}
          <Route
            path="/portfolio"
            element={
              <PrivateRoute>
                <PortfolioPage />
              </PrivateRoute>
            }
          />
          <Route
            path="/sync"
            element={
              <PrivateRoute>
                <SyncPage />
              </PrivateRoute>
            }
          />
        </Routes>
        {/* <Chatbot /> */}
      </div>
    </Router>
  );
}

export default App;
