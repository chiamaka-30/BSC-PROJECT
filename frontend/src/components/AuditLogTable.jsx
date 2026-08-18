export default function AuditLogTable({ orders = [] }) {
  return (
    <div className="bg-slate-900 border border-slate-800 rounded-xl p-5 shadow-sm">
      <div className="flex items-center justify-between mb-4">
        <h2 className="text-base font-bold text-white">Immutable Transaction Audit Log</h2>
        <span className="text-[10px] font-mono text-slate-400 bg-slate-950 px-2 py-1 rounded border border-slate-800">
          LOG COUNT: {orders.length}
        </span>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full text-left text-sm text-slate-300">
          <thead className="bg-slate-950 text-slate-400 text-[11px] uppercase tracking-wider border-b border-slate-800">
            <tr>
              <th className="p-3">Order ID</th>
              <th className="p-3">Type</th>
              <th className="p-3">Asset Ticker</th>
              <th className="p-3">Quantity</th>
              <th className="p-3">Executed Price</th>
              <th className="p-3">Total Amount</th>
              <th className="p-3">Timestamp</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-800/60 font-mono text-xs">
            {orders.length === 0 ? (
              <tr>
                <td colSpan="7" className="p-6 text-center text-slate-500">No transaction logs recorded yet.</td>
              </tr>
            ) : (
              orders.slice().reverse().map((order) => (
                <tr key={order.id} className="hover:bg-slate-800/30 transition">
                  <td className="p-3 text-slate-500">#{order.id}</td>
                  <td className="p-3">
                    <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                      order.type === 'BUY' ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20' : 'bg-rose-500/10 text-rose-400 border border-rose-500/20'
                    }`}>
                      {order.type}
                    </span>
                  </td>
                  <td className="p-3 font-sans font-bold text-white">{order.ticker}</td>
                  <td className="p-3">{order.quantity}</td>
                  <td className="p-3">${order.executed_price.toFixed(2)}</td>
                  <td className="p-3 font-semibold text-white">${order.total_amount.toFixed(2)}</td>
                  <td className="p-3 text-slate-400">{new Date(order.timestamp).toLocaleString()}</td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}