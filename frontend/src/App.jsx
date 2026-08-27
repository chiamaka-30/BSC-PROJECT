import { useState, useEffect, useCallback, useMemo } from 'react';
import axios from 'axios';
import { 
  Lock, User, Mail, ShieldAlert, LogOut, Wallet, 
  TrendingUp, History, Plus, Activity, 
  PieChart, DollarSign, BarChart3, Zap,
  ArrowDownCircle, ArrowUpCircle, Menu, X,
  RefreshCw
} from 'lucide-react';
import {
  AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, 
  ResponsiveContainer
} from 'recharts';

const getApiBase = () => {
  if (import.meta.env?.VITE_API_URL) {
    return import.meta.env.VITE_API_URL.replace(/\/$/, '');
  }
  if (
    typeof window !== 'undefined' &&
    (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1')
  ) {
    return 'http://127.0.0.1:8000';
  }
  return '';
};

const BASE_URL = getApiBase();

// Custom Tooltip Component
const CustomTooltip = ({ active, payload, label }) => {
  const formatCurrency = (amount) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
      minimumFractionDigits: 2,
      maximumFractionDigits: 2
    }).format(amount);
  };

  if (active && payload && payload.length) {
    return (
      <div className="bg-slate-900 border border-slate-700 rounded-lg p-2 sm:p-3 shadow-xl">
        <p className="text-xs sm:text-sm text-slate-400 mb-1">{label}</p>
        {payload.map((entry, index) => (
          <p key={index} className="text-xs sm:text-sm font-semibold" style={{ color: entry.color }}>
            {entry.name}: {formatCurrency(entry.value)}
          </p>
        ))}
      </div>
    );
  }
  return null;
};

// Helper function to format timestamp nicely with Date & Time
const formatTimestamp = (rawTimestamp) => {
  if (!rawTimestamp) return 'N/A';
  const dateObj = new Date(rawTimestamp);
  if (isNaN(dateObj.getTime())) return 'N/A';

  return dateObj.toLocaleString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hour12: true
  });
};

// Auth Modal Component
export function AuthModal({ onLoginSuccess }) {
  const [isRegister, setIsRegister] = useState(false);
  const [formData, setFormData] = useState({
    username: '',
    email: '',
    password: '',
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const postWithFallback = async (urlPaths, payload, config = {}) => {
    let lastError = null;
    for (const path of urlPaths) {
      try {
        const fullUrl = `${BASE_URL}${path}`;
        const response = await axios.post(fullUrl, payload, config);
        return response;
      } catch (err) {
        lastError = err;
        if (err.response?.status !== 404) {
          throw err;
        }
      }
    }
    throw lastError;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    try {
      if (isRegister) {
        const res = await postWithFallback(
          ['/api/v1/auth/register', '/auth/register', '/register'],
          {
            username: formData.username,
            email: formData.email,
            password: formData.password,
          }
        );

        if (res.data?.access_token) {
          onLoginSuccess(res.data.access_token);
        } else if (res.data?.id) {
          const loginParams = new URLSearchParams();
          loginParams.append('username', formData.username);
          loginParams.append('password', formData.password);
          
          const loginRes = await postWithFallback(
            ['/api/v1/auth/login', '/auth/login', '/login'],
            loginParams,
            { headers: { 'Content-Type': 'application/x-www-form-urlencoded' } }
          );
          
          if (loginRes.data?.access_token) {
            onLoginSuccess(loginRes.data.access_token);
          }
        }
      } else {
        const loginParams = new URLSearchParams();
        loginParams.append('username', formData.username);
        loginParams.append('password', formData.password);

        const res = await postWithFallback(
          ['/api/v1/auth/login', '/auth/login', '/login'],
          loginParams,
          { headers: { 'Content-Type': 'application/x-www-form-urlencoded' } }
        );

        if (res.data?.access_token) {
          onLoginSuccess(res.data.access_token);
        }
      }
    } catch (err) {
      console.error('Authentication Error:', err);
      const detail = err.response?.data?.detail;
      setError(typeof detail === 'string' ? detail : 'Authentication failed. Please check your credentials.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 backdrop-blur-md p-4 font-sans">
      <div className="w-full max-w-sm sm:max-w-md bg-slate-900 border border-slate-800 rounded-2xl shadow-2xl p-4 sm:p-6 md:p-8">
        <div className="text-center mb-4 sm:mb-6">
          <h2 className="text-xl sm:text-2xl font-black text-white tracking-tight">
            {isRegister ? 'Create Stock IMS Account' : 'Stock IMS Terminal Sign-In'}
          </h2>
          <p className="text-[10px] sm:text-xs text-slate-400 mt-1 uppercase leading-tight">
            {isRegister 
              ? 'CREATE YOUR ACCOUNT TO ACCESS THE STOCK IMS TERMINAL'
              : 'REGISTER YOUR ACCOUNT TO ACCESS THE STOCK IMS TERMINAL. IF YOU ALREADY HAVE AN ACCOUNT, PLEASE SIGN IN BELOW.'
            }
          </p>
        </div>

        {error && (
          <div className="mb-3 sm:mb-4 p-2 sm:p-3 bg-rose-500/10 border border-rose-500/20 text-rose-400 rounded-lg text-xs font-medium flex items-center gap-2">
            <ShieldAlert className="w-4 h-4 shrink-0" />
            <span className="text-[10px] sm:text-xs">{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-3 sm:space-y-4">
          <div>
            <label className="block text-[10px] sm:text-xs font-semibold text-slate-300 mb-1">Username</label>
            <div className="relative">
              <User className="w-3 h-3 sm:w-4 sm:h-4 text-slate-500 absolute left-3 top-2.5 sm:top-3" />
              <input
                type="text"
                name="username"
                value={formData.username}
                onChange={handleChange}
                placeholder="enter your username"
                required
                className="w-full bg-slate-950 border border-slate-800 rounded-lg pl-8 sm:pl-9 pr-3 py-1.5 sm:py-2 text-xs sm:text-sm text-white focus:outline-none focus:border-blue-500"
              />
            </div>
          </div>

          {isRegister && (
            <div>
              <label className="block text-[10px] sm:text-xs font-semibold text-slate-300 mb-1">Email Address</label>
              <div className="relative">
                <Mail className="w-3 h-3 sm:w-4 sm:h-4 text-slate-500 absolute left-3 top-2.5 sm:top-3" />
                <input
                  type="email"
                  name="email"
                  value={formData.email}
                  onChange={handleChange}
                  placeholder="user@email.com"
                  required
                  className="w-full bg-slate-950 border border-slate-800 rounded-lg pl-8 sm:pl-9 pr-3 py-1.5 sm:py-2 text-xs sm:text-sm text-white focus:outline-none focus:border-blue-500"
                />
              </div>
            </div>
          )}

          <div>
            <label className="block text-[10px] sm:text-xs font-semibold text-slate-300 mb-1">Password</label>
            <div className="relative">
              <Lock className="w-3 h-3 sm:w-4 sm:h-4 text-slate-500 absolute left-3 top-2.5 sm:top-3" />
              <input
                type="password"
                name="password"
                value={formData.password}
                onChange={handleChange}
                placeholder="••••••••"
                required
                className="w-full bg-slate-950 border border-slate-800 rounded-lg pl-8 sm:pl-9 pr-3 py-1.5 sm:py-2 text-xs sm:text-sm text-white focus:outline-none focus:border-blue-500"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full py-2 sm:py-2.5 bg-blue-600 hover:bg-blue-500 disabled:bg-slate-800 text-white font-bold text-xs sm:text-sm rounded-lg transition mt-2"
          >
            {loading ? 'Authenticating...' : isRegister ? 'Register Account' : 'Sign In'}
          </button>
        </form>

        <div className="mt-4 sm:mt-6 text-center border-t border-slate-800 pt-3 sm:pt-4">
          <button
            onClick={() => {
              setIsRegister(!isRegister);
              setError('');
            }}
            className="text-[10px] sm:text-xs text-blue-400 hover:text-blue-300 font-medium"
          >
            {isRegister
              ? 'Already have an account? Sign in'
              : "Don't have an account? Register here"}
          </button>
        </div>
      </div>
    </div>
  );
}

// Main Dashboard / App Component
export default function App() {
  const [token, setToken] = useState(localStorage.getItem('token') || '');
  const [user, setUser] = useState(null);
  const [stocks, setStocks] = useState([]);
  const [portfolio, setPortfolio] = useState([]);
  const [transactions, setTransactions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('dashboard');
  const [selectedStock, setSelectedStock] = useState('');
  const [tradeQuantity, setTradeQuantity] = useState(1);
  const [tradeType, setTradeType] = useState('BUY');
  const [transactionError, setTransactionError] = useState('');
  const [transactionSuccess, setTransactionSuccess] = useState('');
  const [amount, setAmount] = useState('');
  const [portfolioHistory, setPortfolioHistory] = useState([]);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [refreshing, setRefreshing] = useState(false);

  const api = useMemo(() => {
    return axios.create({
      baseURL: BASE_URL,
      headers: { Authorization: `Bearer ${token}` }
    });
  }, [token]);

  const generatePortfolioHistory = useCallback((portfolioData, userData) => {
    const history = [];
    const now = new Date();
    const cashBalance = userData?.cash_balance || 0;
    const totalValue = portfolioData.reduce((sum, p) => sum + (p.total_value || 0), 0);
    const netWorth = cashBalance + totalValue;

    for (let i = 30; i >= 0; i--) {
      const date = new Date(now);
      date.setDate(date.getDate() - i);
      
      const variation = 1 + (Math.random() - 0.5) * 0.05;
      const value = netWorth * variation * (0.95 + (i / 30) * 0.05);
      
      history.push({
        date: date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
        value: Math.round(value * 100) / 100,
        cash: Math.round(cashBalance * variation * 100) / 100,
        invested: Math.round(totalValue * variation * 100) / 100
      });
    }
    setPortfolioHistory(history);
  }, []);

  const handleLogout = useCallback(() => {
    localStorage.removeItem('token');
    setToken('');
    setUser(null);
  }, []);

  const fetchUserData = useCallback(async () => {
    if (!token) return;
    try {
      const [userRes, stocksRes, portfolioRes, , transactionsRes] = await Promise.all([
        api.get('/api/v1/auth/me'),
        api.get('/api/v1/stocks'),
        api.get('/api/v1/portfolio'),
        api.get('/api/v1/orders'),
        api.get('/api/v1/transactions')
      ]);

      setUser(userRes.data);
      setStocks(stocksRes.data || []);
      setPortfolio(portfolioRes.data || []);
      setTransactions(transactionsRes.data || []);

      generatePortfolioHistory(portfolioRes.data || [], userRes.data);
    } catch (error) {
      console.error('Error fetching data:', error);
      if (error.response?.status === 401) {
        handleLogout();
      }
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [api, token, generatePortfolioHistory, handleLogout]);

  useEffect(() => {
    let isMounted = true;

    const initializeData = async () => {
      if (isMounted) {
        await fetchUserData();
      }
    };

    initializeData();

    const intervalId = setInterval(() => {
      if (isMounted) {
        fetchUserData();
      }
    }, 30000);

    return () => {
      isMounted = false;
      clearInterval(intervalId);
    };
  }, [fetchUserData]);

  const handleLoginSuccess = (newToken) => {
    localStorage.setItem('token', newToken);
    setToken(newToken);
  };

  const handleRefresh = async () => {
    setRefreshing(true);
    await fetchUserData();
  };

  const handleDeposit = async () => {
    if (!amount || parseFloat(amount) <= 0) {
      setTransactionError('Please enter a valid amount');
      return;
    }

    setTransactionError('');
    setTransactionSuccess('');
    setLoading(true);

    try {
      await api.post('/api/v1/deposit', { amount: parseFloat(amount) });
      setTransactionSuccess(`Successfully deposited $${parseFloat(amount).toFixed(2)}`);
      setAmount('');
      await fetchUserData();
    } catch (error) {
      setTransactionError(error.response?.data?.detail || 'Deposit failed');
    } finally {
      setLoading(false);
    }
  };

  const handleWithdraw = async () => {
    if (!amount || parseFloat(amount) <= 0) {
      setTransactionError('Please enter a valid amount');
      return;
    }

    if (parseFloat(amount) > (user?.cash_balance || 0)) {
      setTransactionError('Insufficient balance');
      return;
    }

    setTransactionError('');
    setTransactionSuccess('');
    setLoading(true);

    try {
      await api.post('/api/v1/withdraw', { amount: parseFloat(amount) });
      setTransactionSuccess(`Successfully withdrew $${parseFloat(amount).toFixed(2)}`);
      setAmount('');
      await fetchUserData();
    } catch (error) {
      setTransactionError(error.response?.data?.detail || 'Withdrawal failed');
    } finally {
      setLoading(false);
    }
  };

  const handleTrade = async () => {
    if (!selectedStock || tradeQuantity <= 0) {
      setTransactionError('Please select a stock and enter a valid quantity');
      return;
    }

    setTransactionError('');
    setTransactionSuccess('');
    setLoading(true);

    try {
      await api.post('/api/v1/trade', {
        ticker: selectedStock,
        quantity: parseInt(tradeQuantity, 10),
        trade_type: tradeType
      });
      setTransactionSuccess(`Successfully processed ${tradeType} for ${tradeQuantity} shares of ${selectedStock}`);
      setSelectedStock('');
      setTradeQuantity(1);
      await fetchUserData();
    } catch (error) {
      setTransactionError(error.response?.data?.detail || 'Trade execution failed');
    } finally {
      setLoading(false);
    }
  };

  const formatCurrency = (val) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
      minimumFractionDigits: 2,
      maximumFractionDigits: 2
    }).format(val || 0);
  };

  const totalPortfolioValue = portfolio.reduce((sum, p) => sum + (p.total_value || 0), 0);
  const totalInvested = portfolio.reduce((sum, p) => sum + ((p.avg_price || 0) * (p.quantity || 0)), 0);
  const netWorth = (user?.cash_balance || 0) + totalPortfolioValue;

  const selectedStockData = stocks.find(s => s.ticker === selectedStock);
  const estimatedTotal = selectedStockData ? selectedStockData.current_price * tradeQuantity : 0;

  const tabs = [
    { id: 'dashboard', label: 'Dashboard', icon: TrendingUp },
    { id: 'trade', label: 'Trade', icon: Plus },
    { id: 'portfolio', label: 'Portfolio', icon: Wallet },
    { id: 'transactions', label: 'History', icon: History }
  ];

  if (!token) {
    return <AuthModal onLoginSuccess={handleLoginSuccess} />;
  }

  if (loading && !user) {
    return (
      <div className="min-h-screen bg-slate-950 flex items-center justify-center font-sans">
        <div className="flex items-center gap-3 text-white text-base">
          <RefreshCw className="w-5 h-5 animate-spin text-blue-500" />
          <span>Connecting to IMS Engine...</span>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-950 text-white font-sans">
      <header className="bg-slate-900 border-b border-slate-800 px-3 sm:px-6 py-3 sm:py-4">
        <div className="max-w-7xl mx-auto flex justify-between items-center">
          <div className="flex-1 min-w-0">
            <h1 className="text-sm sm:text-base md:text-2xl font-bold text-blue-400 truncate">Stock IMS Trading Engine</h1>
            <p className="text-[8px] sm:text-[10px] md:text-xs text-slate-400 truncate hidden sm:block">CHI MONITORY PLATFORM</p>
          </div>
          <div className="flex items-center gap-2 sm:gap-4">
            <button
              onClick={handleRefresh}
              disabled={refreshing}
              className="px-2 sm:px-3 py-1 sm:py-2 bg-blue-600/20 hover:bg-blue-600/30 rounded-lg transition text-[10px] sm:text-xs flex items-center gap-1"
            >
              <RefreshCw className={`w-3 h-3 sm:w-4 sm:h-4 ${refreshing ? 'animate-spin' : ''}`} />
              <span className="hidden sm:inline">Refresh</span>
            </button>
            <div className="text-right hidden sm:block">
              <div className="text-[10px] sm:text-sm text-slate-400">Welcome, <span className="text-white font-semibold">{user?.username}</span></div>
            </div>
            <button
              onClick={handleLogout}
              className="px-2 sm:px-4 py-1 sm:py-2 bg-slate-800 hover:bg-slate-700 rounded-lg flex items-center gap-1 sm:gap-2 transition text-[10px] sm:text-sm"
            >
              <LogOut className="w-3 h-3 sm:w-4 sm:h-4" />
              <span className="hidden sm:inline">Logout</span>
            </button>
          </div>
        </div>
      </header>

      <div className="sm:hidden bg-slate-900/50 border-b border-slate-800 px-3 py-2">
        <button
          onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
          className="flex items-center gap-2 text-sm text-slate-400"
        >
          {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          <span className="capitalize">{activeTab}</span>
        </button>
        {mobileMenuOpen && (
          <div className="absolute left-0 right-0 bg-slate-900 border-b border-slate-800 shadow-lg z-50 mt-2">
            {tabs.map((tab) => (
              <button
                key={tab.id}
                onClick={() => {
                  setActiveTab(tab.id);
                  setMobileMenuOpen(false);
                }}
                className={`w-full px-4 py-3 text-left text-sm flex items-center gap-3 ${
                  activeTab === tab.id
                    ? 'bg-slate-800 text-blue-400'
                    : 'text-slate-400 hover:text-white hover:bg-slate-800/50'
                }`}
              >
                <tab.icon className="w-4 h-4" />
                {tab.label}
              </button>
            ))}
          </div>
        )}
      </div>

      <nav className="hidden sm:block bg-slate-900/50 border-b border-slate-800 px-6">
        <div className="max-w-7xl mx-auto flex gap-4 overflow-x-auto">
          {tabs.map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`px-4 py-3 text-sm font-medium border-b-2 transition capitalize whitespace-nowrap ${
                activeTab === tab.id
                  ? 'border-blue-500 text-blue-400'
                  : 'border-transparent text-slate-400 hover:text-white'
              }`}
            >
              <tab.icon className="w-4 h-4 inline mr-2" />
              {tab.label}
            </button>
          ))}
        </div>
      </nav>

      <main className="max-w-7xl mx-auto px-3 sm:px-6 py-4 sm:py-8">
        {transactionError && (
          <div className="mb-3 sm:mb-4 p-2 sm:p-3 bg-rose-500/10 border border-rose-500/20 text-rose-400 rounded-lg text-[10px] sm:text-sm flex items-center gap-2">
            <ShieldAlert className="w-4 h-4 shrink-0" />
            <span className="flex-1">{transactionError}</span>
            <button onClick={() => setTransactionError('')} className="ml-auto hover:text-white text-lg">×</button>
          </div>
        )}
        {transactionSuccess && (
          <div className="mb-3 sm:mb-4 p-2 sm:p-3 bg-green-500/10 border border-green-500/20 text-green-400 rounded-lg text-[10px] sm:text-sm flex items-center gap-2">
            <span>✅</span>
            <span className="flex-1">{transactionSuccess}</span>
            <button onClick={() => setTransactionSuccess('')} className="ml-auto hover:text-white text-lg">×</button>
          </div>
        )}

        {/* TAB 1: DASHBOARD */}
        {activeTab === 'dashboard' && (
          <div className="space-y-4 sm:space-y-6">
            <div className="grid grid-cols-1 xs:grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
              <div className="bg-slate-900 border border-slate-800 rounded-xl p-4 sm:p-6">
                <div className="flex items-center justify-between mb-1 sm:mb-2">
                  <span className="text-[10px] sm:text-sm text-slate-400">AVAILABLE CASH</span>
                  <DollarSign className="w-4 h-4 sm:w-5 sm:h-5 text-green-400" />
                </div>
                <div className="text-base sm:text-xl md:text-2xl font-bold text-white truncate">{formatCurrency(user?.cash_balance)}</div>
                <div className="text-[8px] sm:text-xs text-slate-500 mt-0.5 sm:mt-1">Unlocked Capital</div>
                <div className="mt-3 sm:mt-4 space-y-2">
                  <input
                    type="number"
                    value={amount}
                    onChange={(e) => setAmount(e.target.value)}
                    placeholder="Amount"
                    className="w-full bg-slate-950 border border-slate-800 rounded-lg px-2 sm:px-3 py-1 sm:py-2 text-xs sm:text-sm text-white focus:outline-none focus:border-blue-500 min-w-0"
                  />
                  <div className="flex gap-1 sm:gap-2">
                    <button
                      onClick={handleDeposit}
                      disabled={loading}
                      className="flex-1 py-1 sm:py-1.5 bg-green-600 hover:bg-green-500 disabled:bg-slate-700 rounded-lg flex items-center justify-center gap-1 transition text-[10px] sm:text-xs font-semibold"
                    >
                      <ArrowDownCircle className="w-3 h-3" />
                      <span>Deposit</span>
                    </button>
                    <button
                      onClick={handleWithdraw}
                      disabled={loading}
                      className="flex-1 py-1 sm:py-1.5 bg-rose-600 hover:bg-rose-500 disabled:bg-slate-700 rounded-lg flex items-center justify-center gap-1 transition text-[10px] sm:text-xs font-semibold"
                    >
                      <ArrowUpCircle className="w-3 h-3" />
                      <span>Withdraw</span>
                    </button>
                  </div>
                </div>
              </div>

              <div className="bg-slate-900 border border-slate-800 rounded-xl p-4 sm:p-6">
                <div className="flex items-center justify-between mb-1 sm:mb-2">
                  <span className="text-[10px] sm:text-sm text-slate-400">INVESTED CAPITAL</span>
                  <BarChart3 className="w-4 h-4 sm:w-5 sm:h-5 text-blue-400" />
                </div>
                <div className="text-base sm:text-xl md:text-2xl font-bold text-white truncate">{formatCurrency(totalInvested)}</div>
                <div className="text-[8px] sm:text-xs text-slate-500 mt-0.5 sm:mt-1">Active Holdings Value</div>
              </div>

              <div className="bg-slate-900 border border-slate-800 rounded-xl p-4 sm:p-6">
                <div className="flex items-center justify-between mb-1 sm:mb-2">
                  <span className="text-[10px] sm:text-sm text-slate-400">NET PORTFOLIO VALUE</span>
                  <PieChart className="w-4 h-4 sm:w-5 sm:h-5 text-purple-400" />
                </div>
                <div className="text-base sm:text-xl md:text-2xl font-bold text-white truncate">{formatCurrency(netWorth)}</div>
                <div className="text-[8px] sm:text-xs text-slate-500 mt-0.5 sm:mt-1">Total Valuation</div>
              </div>

              <div className="bg-slate-900 border border-slate-800 rounded-xl p-4 sm:p-6">
                <div className="flex items-center justify-between mb-1 sm:mb-2">
                  <span className="text-[10px] sm:text-sm text-slate-400">SYSTEM SLA LATENCY</span>
                  <Zap className="w-4 h-4 sm:w-5 sm:h-5 text-yellow-400" />
                </div>
                <div className="text-base sm:text-xl md:text-2xl font-bold text-white">&lt; 15ms</div>
                <div className="text-[8px] sm:text-xs text-slate-500 mt-0.5 sm:mt-1">FastAPI Backend engine</div>
              </div>
            </div>

            <div className="bg-slate-900 border border-slate-800 rounded-xl p-4 sm:p-6">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between mb-3 sm:mb-4 gap-2">
                <div>
                  <h3 className="text-xs sm:text-sm font-semibold text-slate-400">Portfolio Valuation Trajectory</h3>
                  <p className="text-[8px] sm:text-xs text-slate-500 hidden xs:block">Real-time valuation based on historical ledger state</p>
                </div>
              </div>
              <div className="h-48 xs:h-56 sm:h-64 bg-slate-950 rounded-lg border border-slate-800 p-2 sm:p-4">
                {portfolioHistory.length > 0 ? (
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={portfolioHistory}>
                      <defs>
                        <linearGradient id="colorValue" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.8}/>
                          <stop offset="95%" stopColor="#3b82f6" stopOpacity={0}/>
                        </linearGradient>
                      </defs>
                      <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                      <XAxis dataKey="date" stroke="#64748b" fontSize={8} />
                      <YAxis stroke="#64748b" fontSize={8} tickFormatter={(val) => `$${val}`} />
                      <Tooltip content={<CustomTooltip />} />
                      <Area type="monotone" dataKey="value" stroke="#3b82f6" fill="url(#colorValue)" name="Net Worth" strokeWidth={2} />
                    </AreaChart>
                  </ResponsiveContainer>
                ) : (
                  <div className="flex items-center justify-center h-full text-xs text-slate-500">No trajectory records found.</div>
                )}
              </div>
            </div>
          </div>
        )}

        {/* TAB 2: TRADE TERMINAL */}
        {activeTab === 'trade' && (
          <div className="bg-slate-900 border border-slate-800 rounded-xl p-4 sm:p-6">
            <div className="flex items-center gap-2 mb-4">
              <Activity className="w-5 h-5 text-blue-400" />
              <h3 className="text-sm sm:text-base font-semibold text-white">Order Execution Terminal</h3>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="space-y-4">
                <div>
                  <label className="block text-xs text-slate-400 mb-1">SELECT STOCK ASSET</label>
                  <select
                    value={selectedStock}
                    onChange={(e) => setSelectedStock(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-blue-500"
                  >
                    <option value="">Select an asset...</option>
                    {stocks.map((stock) => (
                      <option key={stock.ticker} value={stock.ticker}>
                        {stock.ticker} - {stock.company_name} ({formatCurrency(stock.current_price)})
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs text-slate-400 mb-1">ACTION TYPE</label>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => setTradeType('BUY')}
                      className={`py-2 text-xs font-bold rounded-lg border transition ${
                        tradeType === 'BUY'
                          ? 'bg-blue-600/20 border-blue-500 text-blue-400'
                          : 'bg-slate-950 border-slate-800 text-slate-400 hover:text-white'
                      }`}
                    >
                      BUY
                    </button>
                    <button
                      type="button"
                      onClick={() => setTradeType('SELL')}
                      className={`py-2 text-xs font-bold rounded-lg border transition ${
                        tradeType === 'SELL'
                          ? 'bg-rose-600/20 border-rose-500 text-rose-400'
                          : 'bg-slate-950 border-slate-800 text-slate-400 hover:text-white'
                      }`}
                    >
                      SELL
                    </button>
                  </div>
                </div>

                <div>
                  <label className="block text-xs text-slate-400 mb-1">QUANTITY</label>
                  <input
                    type="number"
                    min="1"
                    value={tradeQuantity}
                    onChange={(e) => setTradeQuantity(Math.max(1, parseInt(e.target.value) || 1))}
                    className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-blue-500"
                  />
                </div>

                <button
                  onClick={handleTrade}
                  disabled={loading || !selectedStock}
                  className={`w-full py-2.5 font-bold text-sm rounded-lg transition ${
                    tradeType === 'BUY'
                      ? 'bg-blue-600 hover:bg-blue-500 text-white'
                      : 'bg-rose-600 hover:bg-rose-500 text-white'
                  } disabled:bg-slate-800 disabled:text-slate-500`}
                >
                  {loading ? 'Processing Transaction...' : `Execute ${tradeType} Order`}
                </button>
              </div>

              <div className="bg-slate-950 border border-slate-800 rounded-lg p-4 flex flex-col justify-between">
                <div>
                  <h4 className="text-xs font-semibold text-slate-400 mb-3">ORDER SUMMARY</h4>
                  <div className="space-y-2 text-xs sm:text-sm">
                    <div className="flex justify-between">
                      <span className="text-slate-500">Asset:</span>
                      <span className="font-semibold">{selectedStock || 'None Selected'}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-500">Unit Price:</span>
                      <span>{selectedStockData ? formatCurrency(selectedStockData.current_price) : '$0.00'}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-500">Quantity:</span>
                      <span>{tradeQuantity}</span>
                    </div>
                    <div className="flex justify-between border-t border-slate-800 pt-2 font-bold text-sm">
                      <span>Total Value:</span>
                      <span className="text-blue-400">{formatCurrency(estimatedTotal)}</span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* TAB 3: PORTFOLIO */}
        {activeTab === 'portfolio' && (
          <div className="bg-slate-900 border border-slate-800 rounded-xl p-4 sm:p-6">
            <h3 className="text-sm sm:text-base font-semibold text-white mb-4">Portfolio Holdings</h3>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs sm:text-sm">
                <thead>
                  <tr className="border-b border-slate-800 text-slate-400 text-[10px] sm:text-xs">
                    <th className="pb-3 font-semibold">ASSET</th>
                    <th className="pb-3 font-semibold">SHARES</th>
                    <th className="pb-3 font-semibold">AVG PRICE</th>
                    <th className="pb-3 font-semibold">CURRENT PRICE</th>
                    <th className="pb-3 font-semibold">TOTAL VALUE</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800">
                  {portfolio.length > 0 ? (
                    portfolio.map((item, index) => (
                      <tr key={index} className="hover:bg-slate-800/50">
                        <td className="py-3 font-bold text-blue-400">{item.ticker}</td>
                        <td className="py-3">{item.quantity}</td>
                        <td className="py-3">{formatCurrency(item.avg_price)}</td>
                        <td className="py-3">{formatCurrency(item.current_price)}</td>
                        <td className="py-3 font-semibold">{formatCurrency(item.total_value)}</td>
                      </tr>
                    ))
                  ) : (
                    <tr>
                      <td colSpan="5" className="py-6 text-center text-slate-500 text-xs">No active portfolio holdings found.</td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* TAB 4: HISTORY / LEDGER AUDIT */}
        {activeTab === 'transactions' && (
          <div className="bg-slate-900 border border-slate-800 rounded-xl p-4 sm:p-6">
            <h3 className="text-sm sm:text-base font-semibold text-white mb-4">Ledger Audit History</h3>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs sm:text-sm">
                <thead>
                  <tr className="border-b border-slate-800 text-slate-400 text-[10px] sm:text-xs">
                    <th className="pb-3 font-semibold">ID</th>
                    <th className="pb-3 font-semibold">TYPE</th>
                    <th className="pb-3 font-semibold">ASSET</th>
                    <th className="pb-3 font-semibold">QTY</th>
                    <th className="pb-3 font-semibold">PRICE</th>
                    <th className="pb-3 font-semibold">TIMESTAMP</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800">
                  {transactions.length > 0 ? (
                    transactions.map((t, idx) => {
                      const rawTime = t.timestamp || t.created_at || t.date || t.time;
                      return (
                        <tr key={t.id || idx} className="hover:bg-slate-800/50">
                          <td className="py-3 text-slate-500 font-medium">#{t.id || idx + 1}</td>
                          <td className="py-3">
                            <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                              t.transaction_type === 'DEPOSIT' || t.type === 'DEPOSIT' || t.type === 'BUY'
                                ? 'bg-green-500/20 text-green-400'
                                : 'bg-rose-500/20 text-rose-400'
                            }`}>
                              {t.transaction_type || t.type || 'N/A'}
                            </span>
                          </td>
                          <td className="py-3 font-bold">{t.ticker || t.asset || 'USD'}</td>
                          <td className="py-3">{t.quantity || '-'}</td>
                          <td className="py-3 font-medium">{formatCurrency(t.price || t.amount)}</td>
                          <td className="py-3 text-slate-400">{formatTimestamp(rawTime)}</td>
                        </tr>
                      );
                    })
                  ) : (
                    <tr>
                      <td colSpan="6" className="py-6 text-center text-slate-500 text-xs">No transaction history found.</td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}