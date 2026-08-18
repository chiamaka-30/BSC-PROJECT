import { useState } from "react";

export default function OrderExecutionForm({ stocks = [], onExecute, loading, message = {} }) {
  const [selectedTicker, setSelectedTicker] = useState('AAPL');
  const [quantity, setQuantity] = useState(10);

  // Derive active ticker safely during render (no useEffect needed)
  const isSelectedTickerValid = stocks.some(s => s.ticker === selectedTicker);
  const activeTicker = isSelectedTickerValid 
    ? selectedTicker 
    : (stocks[0]?.ticker || '');

  const selectedStock = stocks.find(s => s.ticker === activeTicker) || { current_price: 0 };
  const currentPrice = selectedStock.current_price || 0;
  const estimatedCost = currentPrice * (parseInt(quantity, 10) || 0);

  const handleSubmit = (type) => {
    const parsedQty = parseInt(quantity, 10);
    if (!activeTicker || isNaN(parsedQty) || parsedQty <= 0) return;
    onExecute(activeTicker, parsedQty, type);
  };

  return (
    <div className="bg-slate-900 border border-slate-800 rounded-xl p-5 flex flex-col justify-between shadow-sm">
      <div>
        <div className="flex items-center justify-between pb-3 mb-4 border-b border-slate-800">
          <h2 className="text-base font-bold text-white">Order Execution Terminal</h2>
          <span className="text-[10px] font-mono text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded border border-emerald-500/20">
            ACID TRANSACTION ENGINE
          </span>
        </div>

        {message?.text && (
          <div className={`p-3 rounded-lg text-xs font-semibold mb-4 border ${
            message.type === 'success' 
              ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20' 
              : 'bg-rose-500/10 text-rose-400 border-rose-500/20'
          }`}>
            {message.text}
          </div>
        )}

        <div className="space-y-4">
          <div>
            <label className="block text-xs font-medium text-slate-400 mb-1.5 uppercase">Select Stock Asset</label>
            <select 
              value={activeTicker} 
              onChange={(e) => setSelectedTicker(e.target.value)}
              disabled={stocks.length === 0}
              className="w-full bg-slate-950 border border-slate-800 rounded-lg p-2.5 text-sm text-white focus:ring-2 focus:ring-emerald-500 outline-none transition disabled:opacity-50"
            >
              {stocks.length === 0 ? (
                <option value="">No Stocks Available</option>
              ) : (
                stocks.map(s => (
                  <option key={s.ticker} value={s.ticker}>
                    {s.ticker} - {s.company_name || s.ticker} (${(s.current_price || 0).toFixed(2)})
                  </option>
                ))
              )}
            </select>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-400 mb-1.5 uppercase">Order Quantity</label>
            <input 
              type="number" 
              min="1" 
              value={quantity} 
              onChange={(e) => setQuantity(e.target.value)}
              className="w-full bg-slate-950 border border-slate-800 rounded-lg p-2.5 text-sm text-white focus:ring-2 focus:ring-emerald-500 outline-none transition" 
            />
          </div>

          <div className="p-3 bg-slate-950 rounded-lg border border-slate-800 space-y-2 text-xs">
            <div className="flex justify-between text-slate-400">
              <span>Current Market Price:</span>
              <span className="font-mono text-white">${currentPrice.toFixed(2)}</span>
            </div>
            <div className="flex justify-between text-slate-400">
              <span>Estimated Order Total:</span>
              <span className="font-mono text-emerald-400 font-bold">
                ${estimatedCost.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
              </span>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3 pt-2">
            <button 
              disabled={loading || stocks.length === 0}
              onClick={() => handleSubmit('BUY')} 
              className="w-full py-2.5 bg-emerald-600 hover:bg-emerald-500 font-bold rounded-lg text-sm text-white transition active:scale-[0.98] disabled:opacity-50 shadow-lg shadow-emerald-600/20"
            >
              {loading ? 'PROCESSING...' : 'BUY ASSET'}
            </button>
            <button 
              disabled={loading || stocks.length === 0}
              onClick={() => handleSubmit('SELL')} 
              className="w-full py-2.5 bg-rose-600 hover:bg-rose-500 font-bold rounded-lg text-sm text-white transition active:scale-[0.98] disabled:opacity-50 shadow-lg shadow-rose-600/20"
            >
              {loading ? 'PROCESSING...' : 'SELL ASSET'}
            </button>
          </div>
        </div>
      </div>

      <div className="mt-6 pt-4 border-t border-slate-800/80 text-center">
        <p className="text-[11px] text-slate-500 font-mono">SQLite WAL Engine | SLA Latency &lt; 15ms</p>
      </div>
    </div>
  );
}