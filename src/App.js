import './App.css';
import { BrowserRouter as Router, Route, Routes } from 'react-router-dom';
import LandingPage from './components/LandingPage';
import MarketPage from './components/MarketPage';
import Chatbot from './components/Chatbot';
import PortfolioPage from './components/PortfolioPage';

function App() {
  return (
    <Router>
      <div className="App">
        <Routes>
          <Route path="/" element={<LandingPage />} />
          <Route path="/market" element={<MarketPage />} />
          <Route path="/portfolio" element={<PortfolioPage />} />
        </Routes>
        <Chatbot />
      </div>
    </Router>
  );
}

export default App;
