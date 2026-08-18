export default function HoldingsTable({ holdings = [], stocks = [] }) {
  const getLivePrice = (ticker) => {
    const stock = stocks.find(s => s.ticker === ticker);
    return stock ? stock.current_price : 0;
  };

  return (
    <div className="bg-slate-900 border border-slate-800 rounded-xl p-5 shadow-sm">
      <h2 className="text-base font-bold text-white mb-4">Active Portfolio Holdings</h2>
      <div className="overflow-x-auto">
        <table className="w-full text-left text-sm text-slate-300">
          <thead className="bg-slate-950 text-slate-400 text-[11px] uppercase tracking-wider border-b border-slate-800">
            <tr>
              <th className="p-3">Ticker</th>
              <th className="p-3">Quantity</th>
              <th className="p-3">Avg Buy Price</th>
              <th className="p-3">Current Market Price</th>
              <th className="p-3">Total Value</th>
              <th className="p-3">Unrealized P/L</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-800/60">
            {holdings.length === 0 ? (
              <tr>
                <td colSpan="6" className="p-6 text-center text-slate-500 text-xs">No active positions held in database ledger.</td>
              </tr>
            ) : (
              holdings.map((item) => {
                const livePrice = getLivePrice(item.ticker);
                const currentVal = item.quantity * livePrice;
                const costBasis = item.quantity * item.avg_price;
                const pnl = currentVal - costBasis;
                const isPositive = pnl >= 0;

                return (
                  <tr key={item.ticker} className="hover:bg-slate-800/30 transition">
                    <td className="p-3 font-bold text-white">{item.ticker}</td>
                    <td className="p-3 font-mono">{item.quantity}</td>
                    <td className="p-3 font-mono">${item.avg_price.toFixed(2)}</td>
                    <td className="p-3 font-mono text-emerald-400">${livePrice.toFixed(2)}</td>
                    <td className="p-3 font-mono font-semibold">${currentVal.toFixed(2)}</td>
                    <td className={`p-3 font-mono font-semibold ${isPositive ? 'text-emerald-400' : 'text-rose-400'}`}>
                      {isPositive ? '+' : ''}${pnl.toFixed(2)}
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}