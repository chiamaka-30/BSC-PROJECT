import { LogOut, User, Activity, Mail } from 'lucide-react';

export default function Navbar({ user, onLogout }) {
  return (
    <nav className="bg-slate-900 border-b border-slate-800 sticky top-0 z-40">
      <div className="max-w-7xl mx-auto px-4 md:px-8 py-3.5 flex items-center justify-between">
        {/* Brand / Logo */}
        <div className="flex items-center gap-3">
          <div className="p-2 bg-blue-600/10 rounded-lg text-blue-400 border border-blue-500/20">
            <Activity className="w-5 h-5" />
          </div>
          <div>
            <span className="text-base font-bold text-white tracking-wide block">
              Stock IMS
            </span>
            <span className="text-[10px] text-slate-400 font-mono tracking-wider uppercase">
              Trading Engine
            </span>
          </div>
        </div>

        {/* User Info & Actions */}
        {user && (
          <div className="flex items-center gap-4">
            <div className="hidden sm:flex items-center gap-2.5 px-3 py-1.5 bg-slate-950 rounded-lg border border-slate-800">
              <User className="w-4 h-4 text-slate-400" />
              <div className="text-xs">
                <span className="text-slate-200 font-medium block">
                  {user.username || 'Trader'}
                </span>
                {/* Email Display */}
                {user.email && (
                  <span className="text-[11px] text-slate-400 flex items-center gap-1 my-0.5">
                    <Mail className="w-3 h-3 text-slate-500" />
                    {user.email}
                  </span>
                )}
                <span className="text-[10px] text-emerald-400 font-mono block">
                  ${user.cash_balance?.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 }) || '0.00'} Cash
                </span>
              </div>
            </div>

            <button
              onClick={onLogout}
              className="flex items-center gap-2 px-3 py-1.5 bg-red-500/10 hover:bg-red-500/20 text-red-400 border border-red-500/20 rounded-lg text-xs font-medium transition"
              title="Sign Out"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>Logout</span>
            </button>
          </div>
        )}
      </div>
    </nav>
  );
}