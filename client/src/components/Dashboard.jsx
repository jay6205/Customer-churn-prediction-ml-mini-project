import { useState, useEffect } from "react";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  Cell,
} from "recharts";

/* ── colour helpers ─────────────────────────────────────────────────────── */
const CHART_COLORS = ["#06b6d4", "#3b82f6", "#8b5cf6", "#f59e0b", "#10b981",
  "#ec4899", "#f43f5e", "#14b8a6", "#a855f7", "#6366f1"];

const medalColors = { 0: "#facc15", 1: "#94a3b8", 2: "#cd7f32" };

/* ── Custom recharts tooltip ────────────────────────────────────────────── */
const CustomTooltip = ({ active, payload, label }) => {
  if (!active || !payload?.length) return null;
  return (
    <div className="glass-card px-4 py-3 text-sm shadow-xl">
      <p className="mb-1 font-semibold text-white">{label}</p>
      {payload.map((p, i) => (
        <p key={i} style={{ color: p.color }}>
          {p.name}: {typeof p.value === "number" ? p.value.toFixed(4) : p.value}
        </p>
      ))}
    </div>
  );
};

/* ════════════════════════════════════════════════════════════════════════ */
export default function Dashboard() {
  const [leaderboard, setLeaderboard] = useState([]);
  const [features, setFeatures] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([
      fetch("/data/leaderboard.json").then((r) => r.json()),
      fetch("/data/feature_importance.json").then((r) => r.json()),
    ])
      .then(([lb, fi]) => {
        setLeaderboard(lb.sort((a, b) => b["Test AUC-ROC"] - a["Test AUC-ROC"]));
        setFeatures(fi.sort((a, b) => b.Importance - a.Importance));
      })
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <div className="flex h-96 items-center justify-center">
        <div className="h-10 w-10 animate-spin rounded-full border-4 border-cyan-500 border-t-transparent" />
      </div>
    );
  }

  /* ── Derived KPIs ─────────────────────────────────────────────────────── */
  const bestModel = leaderboard[0];
  const avgAuc = (
    leaderboard.reduce((s, m) => s + m["Test AUC-ROC"], 0) / leaderboard.length
  ).toFixed(4);
  const topFeature = features[0];

  const kpis = [
    {
      label: "Best Model",
      value: bestModel?.Model,
      sub: `AUC-ROC: ${bestModel?.["Test AUC-ROC"].toFixed(4)}`,
      color: "from-cyan-500 to-blue-600",
    },
    {
      label: "Top Feature",
      value: topFeature?.Feature,
      sub: `Importance: ${(topFeature?.Importance * 100).toFixed(1)}%`,
      color: "from-violet-500 to-purple-600",
    },
    {
      label: "Avg AUC-ROC",
      value: avgAuc,
      sub: `Across ${leaderboard.length} models`,
      color: "from-emerald-500 to-teal-600",
    },
    {
      label: "Models Evaluated",
      value: leaderboard.length,
      sub: "Tuned with GridSearchCV",
      color: "from-amber-500 to-orange-600",
    },
  ];

  return (
    <div className="animate-fade-in space-y-8">
      {/* ── KPI Cards ───────────────────────────────────────────────────── */}
      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
        {kpis.map((kpi, i) => (
          <div key={i} className="glass-card glass-card-hover p-5">
            <p className="text-xs font-medium uppercase tracking-wider text-slate-500">
              {kpi.label}
            </p>
            <p className="mt-2 text-2xl font-bold text-white">{kpi.value}</p>
            <p className={`mt-1 text-xs font-medium bg-gradient-to-r ${kpi.color} bg-clip-text text-transparent`}>
              {kpi.sub}
            </p>
          </div>
        ))}
      </div>

      {/* ── Model Leaderboard ───────────────────────────────────────────── */}
      <div className="glass-card p-6">
        <h2 className="mb-5 text-lg font-bold text-white">
          🏆 Model Leaderboard
        </h2>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-slate-700/50 text-left text-xs uppercase tracking-wider text-slate-500">
                <th className="pb-3 pr-4">Rank</th>
                <th className="pb-3 pr-4">Model</th>
                <th className="pb-3 pr-4">Best Params</th>
                <th className="pb-3 pr-4 text-right">CV AUC-ROC</th>
                <th className="pb-3 text-right">Test AUC-ROC</th>
              </tr>
            </thead>
            <tbody>
              {leaderboard.map((model, idx) => (
                <tr
                  key={idx}
                  className={`border-b border-slate-800/40 transition-colors hover:bg-slate-800/30 ${
                    idx === 0 ? "bg-cyan-950/20" : ""
                  }`}
                >
                  <td className="py-4 pr-4">
                    <span
                      className="inline-flex h-7 w-7 items-center justify-center rounded-full text-xs font-bold"
                      style={{
                        background: medalColors[idx]
                          ? `${medalColors[idx]}22`
                          : "#1e293b",
                        color: medalColors[idx] || "#94a3b8",
                      }}
                    >
                      {idx + 1}
                    </span>
                  </td>
                  <td className="py-4 pr-4 font-semibold text-white">
                    {model.Model}
                    {idx === 0 && (
                      <span className="ml-2 rounded-full bg-cyan-500/10 px-2 py-0.5 text-[10px] font-medium text-cyan-400">
                        CHAMPION
                      </span>
                    )}
                  </td>
                  <td className="py-4 pr-4">
                    <div className="flex flex-wrap gap-1">
                      {Object.entries(model["Best Params"]).map(([k, v]) => (
                        <span
                          key={k}
                          className="rounded bg-slate-800 px-1.5 py-0.5 text-[10px] text-slate-400"
                        >
                          {k}={String(v)}
                        </span>
                      ))}
                    </div>
                  </td>
                  <td className="py-4 pr-4 text-right font-mono text-slate-300">
                    {model["Best AUC-ROC (CV)"].toFixed(4)}
                  </td>
                  <td className="py-4 text-right font-mono font-semibold text-white">
                    {model["Test AUC-ROC"].toFixed(4)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* ── Feature Importance Chart ────────────────────────────────────── */}
      <div className="glass-card p-6">
        <h2 className="mb-5 text-lg font-bold text-white">
          📈 Feature Importance (Gradient Boosting)
        </h2>
        <ResponsiveContainer width="100%" height={400}>
          <BarChart
            data={features}
            layout="vertical"
            margin={{ top: 5, right: 30, left: 150, bottom: 5 }}
          >
            <XAxis type="number" domain={[0, "auto"]} tick={{ fill: "#94a3b8", fontSize: 12 }} />
            <YAxis
              type="category"
              dataKey="Feature"
              width={140}
              tick={{ fill: "#cbd5e1", fontSize: 12 }}
            />
            <Tooltip content={<CustomTooltip />} cursor={{ fill: "rgba(6,182,212,0.05)" }} />
            <Bar dataKey="Importance" radius={[0, 6, 6, 0]} barSize={22}>
              {features.map((_, i) => (
                <Cell key={i} fill={CHART_COLORS[i % CHART_COLORS.length]} />
              ))}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>

      {/* ── Placeholder for future charts ───────────────────────────────── */}
      <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
        {["Confusion Matrix", "ROC Curve", "Precision-Recall Curve", "Class Distribution"].map(
          (title) => (
            <div key={title} className="glass-card flex h-48 flex-col items-center justify-center p-6 text-center">
              <div className="mb-3 text-3xl opacity-30">📉</div>
              <p className="text-sm font-medium text-slate-500">{title}</p>
              <p className="mt-1 text-xs text-slate-600">Coming Soon</p>
            </div>
          )
        )}
      </div>
    </div>
  );
}
