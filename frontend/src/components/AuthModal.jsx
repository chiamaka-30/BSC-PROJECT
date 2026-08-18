import { useState } from 'react';
import axios from 'axios';
import { Lock, User, KeyRound, Mail, ArrowRight } from 'lucide-react';

// Use 127.0.0.1 instead of localhost to bypass IPv6 connection errors
const API_BASE = 'http://127.0.0.1:8000/api/v1';

export default function AuthModal({ onLoginSuccess }) {
  const [isLogin, setIsLogin] = useState(true);
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      if (isLogin) {
        // Use URLSearchParams for OAuth2 x-www-form-urlencoded
        const params = new URLSearchParams();
        params.append('username', username);
        params.append('password', password);

        const res = await axios.post(`${API_BASE}/auth/login`, params, {
          headers: { 'Content-Type': 'application/x-www-form-urlencoded' }
        });

        onLoginSuccess(res.data.access_token);
      } else {
        // Registration Payload
        await axios.post(`${API_BASE}/auth/register`, {
          username,
          email,
          password
        });

        // Auto-login after successful registration
        const params = new URLSearchParams();
        params.append('username', username);
        params.append('password', password);

        const loginRes = await axios.post(`${API_BASE}/auth/login`, params, {
          headers: { 'Content-Type': 'application/x-www-form-urlencoded' }
        });

        onLoginSuccess(loginRes.data.access_token);
      }
    } catch (err) {
      console.error('Authentication Error:', err);
      
      const responseData = err.response?.data;
      const detail = responseData?.detail;

      if (Array.isArray(detail)) {
        const formattedMsg = detail
          .map((item) => `${item.loc?.[item.loc.length - 1] || 'field'}: ${item.msg}`)
          .join(', ');
        setError(formattedMsg);
      } else if (typeof detail === 'string') {
        setError(detail);
      } else if (responseData?.message) {
        setError(responseData.message);
      } else if (err.message) {
        setError(err.message);
      } else {
        setError('Authentication failed. Server internal error (500). Check backend console.');
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 backdrop-blur-sm p-4">
      <div className="w-full max-w-md bg-slate-900 border border-slate-800 rounded-2xl shadow-2xl overflow-hidden">
        <div className="p-6 bg-slate-800/50 border-b border-slate-800 text-center">
          <div className="inline-flex p-3 bg-blue-500/10 rounded-xl text-blue-400 mb-3 border border-blue-500/20">
            <Lock className="w-6 h-6" />
          </div>
          <h2 className="text-xl font-bold text-white">
            {isLogin ? 'Sign In to Stock IMS' : 'Create Account'}
          </h2>
          <p className="text-xs text-slate-400 mt-1">
            {isLogin
              ? 'Enter your credentials to access your trading dashboard'
              : 'Register to start trading with virtual capital'}
          </p>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          {error && (
            <div className="p-3 bg-red-500/10 border border-red-500/20 text-red-400 text-xs rounded-lg font-mono break-words">
              {error}
            </div>
          )}

          <div className="space-y-1">
            <label className="text-xs font-medium text-slate-300">Username</label>
            <div className="relative">
              <User className="w-4 h-4 text-slate-500 absolute left-3 top-3" />
              <input
                type="text"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="Enter username"
                required
                className="w-full bg-slate-950 border border-slate-800 rounded-lg pl-9 pr-3 py-2 text-sm text-white focus:outline-none focus:border-blue-500 transition"
              />
            </div>
          </div>

          {!isLogin && (
            <div className="space-y-1">
              <label className="text-xs font-medium text-slate-300">Email Address</label>
              <div className="relative">
                <Mail className="w-4 h-4 text-slate-500 absolute left-3 top-3" />
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="name@example.com"
                  required
                  className="w-full bg-slate-950 border border-slate-800 rounded-lg pl-9 pr-3 py-2 text-sm text-white focus:outline-none focus:border-blue-500 transition"
                />
              </div>
            </div>
          )}

          <div className="space-y-1">
            <label className="text-xs font-medium text-slate-300">Password</label>
            <div className="relative">
              <KeyRound className="w-4 h-4 text-slate-500 absolute left-3 top-3" />
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter password"
                required
                className="w-full bg-slate-950 border border-slate-800 rounded-lg pl-9 pr-3 py-2 text-sm text-white focus:outline-none focus:border-blue-500 transition"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full mt-2 py-2.5 bg-blue-600 hover:bg-blue-500 text-white font-medium text-sm rounded-lg flex items-center justify-center gap-2 transition disabled:opacity-50"
          >
            {loading ? (
              <span>Processing...</span>
            ) : (
              <>
                <span>{isLogin ? 'Sign In' : 'Register Account'}</span>
                <ArrowRight className="w-4 h-4" />
              </>
            )}
          </button>
        </form>

        <div className="p-4 bg-slate-950/50 border-t border-slate-800 text-center text-xs text-slate-400">
          {isLogin ? "Don't have an account? " : 'Already have an account? '}
          <button
            type="button"
            onClick={() => {
              setIsLogin(!isLogin);
              setError('');
            }}
            className="text-blue-400 font-semibold hover:underline"
          >
            {isLogin ? 'Register' : 'Sign In'}
          </button>
        </div>
      </div>
    </div>
  );
}