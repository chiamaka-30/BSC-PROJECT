export default function MetricCard({ title, value, subtitle, icon, badgeColor = "emerald" }) {
  const badgeStyle = badgeColor === "emerald" 
    ? "bg-emerald-500/10 text-emerald-400 border-emerald-500/20" 
    : "bg-blue-500/10 text-blue-400 border-blue-500/20";

  return (
    <div className="bg-slate-900 border border-slate-800 rounded-xl p-5 flex flex-col justify-between hover:border-slate-700 transition duration-200">
      <div className="flex items-center justify-between">
        <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">{title}</span>
        <div className="p-2.5 bg-slate-950 rounded-lg border border-slate-800">{icon}</div>
      </div>
      <div className="mt-4">
        <div className="text-2xl font-extrabold text-white tracking-tight">{value}</div>
        {subtitle && (
          <div className="mt-1 flex items-center gap-1.5">
            <span className={`px-2 py-0.5 rounded text-[10px] font-semibold border ${badgeStyle}`}>
              {subtitle}
            </span>
          </div>
        )}
      </div>
    </div>
  );
}