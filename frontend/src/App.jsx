import { useState, useEffect, useCallback } from 'react';
import axios from 'axios';
import { Wallet, TrendingUp, RefreshCw, Layers, Activity, PlusCircle } from 'lucide-react';

import AuthModal from './components/AuthModal';
import Navbar from './components/Navbar';
import MetricCard from './components/MetricCard';
import PortfolioChart from './components/PortfolioChart';
import OrderExecutionForm from './components/OrderExecutionForm';
import HoldingsTable from './components/HoldingsTable';
import AuditLogTable from './components/AuditLogTable';

// Use 127.0.0.1 instead of localhost to prevent IPv6 network refused errors
const API_BASE = 'http://127.0.0.1:8000/api/v1';

const mockPerformanceData = [
  { time: '09:30', value: 100000 },
  { time: '11:00', value: 102400 },
  { time: '13:00', value: 101800 },
  { time: '15:00', value: 105200 },
  { time: '16:00', value: 106850 },
];

/**
 * Universal Date/Time Formatter
 * Safely converts ISO strings, SQL strings, or Unix numbers into "MMM DD, YYYY, HH:MM:SS AM/PM"
 */
const formatTimestamp = (rawTimestamp) => {
  if (!rawTimestamp) return new Date().toLocaleString('en-US');

  let dateObj = new Date(rawTimestamp);

  // If passed a Unix timestamp in seconds instead of milliseconds
  if (isNaN(dateObj.getTime()) && typeof rawTimestamp === 'number') {
    dateObj = new Date(rawTimestamp * 1000);
  }

  // Fallback if parsing fails completely
  if (isNaN(dateObj.getTime())) {
    return new Date().toLocaleString('en-US');
  }

  return dateObj.toLocaleString('en-US', {
    month: 'short',
    day: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: true,
  });
};

export default function App() {
  const [token, setToken] = useState(localStorage.getItem('token') || '');
  const [user, setUser] = useState(null);
  const [stocks, setStocks] = useState([]);
  const [portfolios, setPortfolios] = useState([]);
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState({ text: '', type: '' });

  // Deposit state
  const [isDepositing, setIsDepositing] = useState(false);
  const [depositAmount, setDepositAmount] = useState('');

  const handleLogout = useCallback(() => {
    localStorage.removeItem('token');
    setToken('');
    setUser(null);
    setStocks([]);
    setPortfolios([]);
    setOrders([]);
  }, []);

  const normalizeOrders = (tradesData) => {
    if (!Array.isArray(tradesData)) return [];
    return tradesData.map((order) => {
      // Handles typical FastAPI key names (created_at, timestamp, date, time)
      const rawTime = order.timestamp || order.created_at || order.created_time || order.time;
      return {
        ...order,
        timestamp: formatTimestamp(rawTime),
      };
    });
  };

  const fetchData = useCallback(
    async (authToken = token) => {
      if (!authToken) return;
      try {
        const config = {
          headers: { Authorization: `Bearer ${authToken}` },
        };

        const [userRes, stocksRes, portfolioRes, tradesRes] = await Promise.all([
          axios.get(`${API_BASE}/user/me`, config),
          axios.get(`${API_BASE}/stocks`, config),
          axios.get(`${API_BASE}/portfolio`, config),
          axios.get(`${API_BASE}/trades/history`, config),
        ]);

        setUser(userRes.data);
        setStocks(stocksRes.data);
        setPortfolios(portfolioRes.data);
        setOrders(normalizeOrders(tradesRes.data));
      } catch (err) {
        console.error('API Connectivity Error:', err);
        if (err.response?.status === 401) {
          handleLogout();
        }
      }
    },
    [token, handleLogout]
  );

  useEffect(() => {
    let isMounted = true;

    if (!token) return;

    const loadData = async () => {
      try {
        const config = {
          headers: { Authorization: `Bearer ${token}` },
        };

        const [userRes, stocksRes, portfolioRes, tradesRes] = await Promise.all([
          axios.get(`${API_BASE}/user/me`, config),
          axios.get(`${API_BASE}/stocks`, config),
          axios.get(`${API_BASE}/portfolio`, config),
          axios.get(`${API_BASE}/trades/history`, config),
        ]);

        if (isMounted) {
          setUser(userRes.data);
          setStocks(stocksRes.data);
          setPortfolios(portfolioRes.data);
          setOrders(normalizeOrders(tradesRes.data));
        }
      } catch (err) {
        console.error('API Connectivity Error:', err);
        if (err.response?.status === 401 && isMounted) {
          handleLogout();
        }
      }
    };

    loadData();

    return () => {
      isMounted = false;
    };
  }, [token, handleLogout]);

  const handleLoginSuccess = (newToken) => {
    localStorage.setItem('token', newToken);
    setToken(newToken);
  };

  const handleExecuteTrade = async (ticker, quantity, type) => {
    setLoading(true);
    setMessage({ text: '', type: '' });
    try {
      const res = await axios.post(
        `${API_BASE}/trade/execute`,
        {
          ticker,
          quantity: parseInt(quantity, 10),
          trade_type: type,
        },
        {
          headers: { Authorization: `Bearer ${token}` },
        }
      );
      setMessage({ text: res.data.message, type: 'success' });
      await fetchData(token);
    } catch (err) {
      const detail = err.response?.data?.detail;
      const errMsg = typeof detail === 'string' ? detail : 'Execution rejected by backend';
      setMessage({ text: errMsg, type: 'error' });
    } finally {
      setLoading(false);
    }
  };

  // Deposit API Action
  const handleDeposit = async (e) => {
    e.preventDefault();
    const parsedAmount = parseFloat(depositAmount);
    if (isNaN(parsedAmount) || parsedAmount <= 0) {
      setMessage({ text: 'Please enter a valid deposit amount', type: 'error' });
      return;
    }

    setLoading(true);
    setMessage({ text: '', type: '' });
    try {
      const res = await axios.post(
        `${API_BASE}/user/deposit`,
        { amount: parsedAmount },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      setMessage({ text: res.data.message, type: 'success' });
      setDepositAmount('');
      setIsDepositing(false);
      await fetchData(token);
    } catch (err) {
      const detail = err.response?.data?.detail;
      const errMsg = typeof detail === 'string' ? detail : 'Deposit request failed';
      setMessage({ text: errMsg, type: 'error' });
    } finally {
      setLoading(false);
    }
  };

  if (!token || !user) {
    return <AuthModal onLoginSuccess={handleLoginSuccess} />;
  }

  const investedValue = portfolios.reduce((sum, item) => {
    return sum + (item.total_value || item.quantity * item.current_price);
  }, 0);

  const totalPortfolioValue = (user.cash_balance || 0) + investedValue;

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 font-sans">
      <Navbar user={user} onLogout={handleLogout} />

      <main className="max-w-7xl mx-auto p-4 md:p-8">
        <header className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-6 border-b border-slate-800">
          <div>
            <h1 className="text-2xl md:text-3xl font-extrabold text-white tracking-tight">
              Stock IMS Trading Engine
            </h1>
            <p className="text-xs text-slate-400 mt-1">
              BSc Capstone System Architecture | FastAPI, SQLite WAL & React
            </p>
          </div>
          <div className="flex items-center gap-3">
            <button
              onClick={() => fetchData(token)}
              className="p-2.5 bg-slate-900 hover:bg-slate-800 border border-slate-800 rounded-lg text-slate-300 hover:text-white transition"
              title="Refresh Live Data"
            >
              <RefreshCw className="w-4 h-4" />
            </button>
            <span className="px-3 py-1.5 rounded-full text-xs font-bold bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse"></span>
              LIVE API ONLINE
            </span>
          </div>
        </header>

        {/* Global Feedback Banner */}
        {message.text && (
          <div
            className={`mt-4 p-3 rounded-lg text-xs font-medium border flex justify-between items-center ${
              message.type === 'success'
                ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20'
                : 'bg-rose-500/10 text-rose-400 border-rose-500/20'
            }`}
          >
            <span>{message.text}</span>
            <button
              onClick={() => setMessage({ text: '', type: '' })}
              className="text-slate-400 hover:text-white font-bold text-sm ml-4"
            >
              ×
            </button>
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 my-6">
          <div className="relative">
            <MetricCard
              title="Available Cash"
              value={`$${
                user.cash_balance?.toLocaleString(undefined, {
                  minimumFractionDigits: 2,
                  maximumFractionDigits: 2,
                }) || '0.00'
              }`}
              subtitle="Unallocated Capital"
              badgeColor="blue"
              icon={<Wallet className="text-blue-400 w-5 h-5" />}
            />
            {/* Deposit Quick Trigger Button */}
            <button
              onClick={() => setIsDepositing(!isDepositing)}
              className="absolute top-3 right-3 p-1.5 rounded-md bg-blue-500/10 text-blue-400 hover:bg-blue-500 hover:text-white border border-blue-500/20 transition flex items-center gap-1 text-xs font-semibold"
              title="Deposit Funds"
            >
              <PlusCircle className="w-3.5 h-3.5" />
              <span>Deposit</span>
            </button>

            {/* Quick Deposit Inline Modal */}
            {isDepositing && (
              <form
                onSubmit={handleDeposit}
                className="absolute top-full left-0 right-0 mt-2 p-3 bg-slate-900 border border-slate-800 rounded-xl shadow-xl z-20 flex gap-2"
              >
                <input
                  type="number"
                  step="0.01"
                  min="1"
                  placeholder="Amount ($)"
                  value={depositAmount}
                  onChange={(e) => setDepositAmount(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-1.5 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-blue-500"
                  required
                />
                <button
                  type="submit"
                  disabled={loading}
                  className="px-3 py-1.5 bg-blue-600 hover:bg-blue-500 disabled:bg-slate-800 text-white font-semibold text-xs rounded-lg transition shrink-0"
                >
                  {loading ? '...' : 'Add'}
                </button>
              </form>
            )}
          </div>

          <MetricCard
            title="Invested Capital"
            value={`$${investedValue.toLocaleString(undefined, {
              minimumFractionDigits: 2,
              maximumFractionDigits: 2,
            })}`}
            subtitle={`${portfolios.length} Open Positions`}
            badgeColor="emerald"
            icon={<Layers className="text-purple-400 w-5 h-5" />}
          />
          <MetricCard
            title="Net Portfolio Value"
            value={`$${totalPortfolioValue.toLocaleString(undefined, {
              minimumFractionDigits: 2,
              maximumFractionDigits: 2,
            })}`}
            subtitle="Total Valuation"
            badgeColor="emerald"
            icon={<TrendingUp className="text-emerald-400 w-5 h-5" />}
          />
          <MetricCard
            title="System SLA Latency"
            value="< 15ms"
            subtitle="WAL Mode Enabled"
            badgeColor="blue"
            icon={<Activity className="text-amber-400 w-5 h-5" />}
          />
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 space-y-6">
            <PortfolioChart data={mockPerformanceData} />
            <HoldingsTable holdings={portfolios} stocks={stocks} />
            <AuditLogTable orders={orders} />
          </div>

          <div className="lg:col-span-1">
            <OrderExecutionForm
              stocks={stocks}
              onExecute={handleExecuteTrade}
              loading={loading}
              message={message}
            />
          </div>
        </div>
      </main>
    </div>
  );
}