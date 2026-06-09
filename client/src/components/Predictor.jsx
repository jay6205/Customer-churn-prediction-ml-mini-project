import { useState } from "react";
import axios from "axios";
import {
  BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Cell,
} from "recharts";

const API = "http://localhost:5000/api";

/* ── Select / Toggle helpers ────────────────────────────────────────────── */
const Select = ({ label, name, value, onChange, options }) => (
  <div>
    <label className="mb-1 block text-xs font-medium text-slate-400">{label}</label>
    <select
      name={name}
      value={value}
      onChange={onChange}
      className="w-full rounded-lg border border-slate-700 bg-slate-800 px-3 py-2.5 text-sm text-white outline-none transition focus:border-cyan-500 focus:ring-1 focus:ring-cyan-500/30"
    >
      {options.map((o) => (
        <option key={o} value={o}>{o}</option>
      ))}
    </select>
  </div>
);

const NumberInput = ({ label, name, value, onChange, min, max, step }) => (
  <div>
    <label className="mb-1 block text-xs font-medium text-slate-400">{label}</label>
    <input
      type="number"
      name={name}
      value={value}
      onChange={onChange}
      min={min}
      max={max}
      step={step || 1}
      className="w-full rounded-lg border border-slate-700 bg-slate-800 px-3 py-2.5 text-sm text-white outline-none transition focus:border-cyan-500 focus:ring-1 focus:ring-cyan-500/30"
    />
  </div>
);

/* ── Probability gauge (SVG ring) ───────────────────────────────────────── */
const ProbGauge = ({ probability }) => {
  const pct = probability * 100;
  const radius = 54;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - probability * circumference;
  const color = pct > 70 ? "#f43f5e" : pct > 40 ? "#f59e0b" : "#10b981";
  const bg = pct > 70 ? "rgba(244,63,94,0.1)" : pct > 40 ? "rgba(245,158,11,0.1)" : "rgba(16,185,129,0.1)";

  return (
    <div className="flex flex-col items-center">
      <div className="relative h-36 w-36">
        <svg className="h-full w-full -rotate-90" viewBox="0 0 128 128">
          <circle cx="64" cy="64" r={radius} strokeWidth="8" fill="none" className="stroke-slate-800" />
          <circle
            cx="64" cy="64" r={radius} strokeWidth="8" fill="none"
            stroke={color}
            strokeLinecap="round"
            strokeDasharray={circumference}
            strokeDashoffset={offset}
            className="gauge-ring"
          />
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <span className="text-3xl font-bold" style={{ color }}>{pct.toFixed(1)}%</span>
          <span className="text-[10px] text-slate-500">churn risk</span>
        </div>
      </div>
      <div className="mt-3 rounded-full px-4 py-1 text-xs font-semibold" style={{ background: bg, color }}>
        {pct > 70 ? "HIGH RISK" : pct > 40 ? "MEDIUM RISK" : "LOW RISK"}
      </div>
    </div>
  );
};

/* ── Default form state ─────────────────────────────────────────────────── */
const INITIAL = {
  gender: "Male",
  SeniorCitizen: 0,
  Partner: "No",
  Dependents: "No",
  tenure: 12,
  PhoneService: "Yes",
  MultipleLines: "No",
  InternetService: "Fiber optic",
  OnlineSecurity: "No",
  OnlineBackup: "No",
  DeviceProtection: "No",
  TechSupport: "No",
  StreamingTV: "No",
  StreamingMovies: "No",
  Contract: "Month-to-month",
  PaperlessBilling: "Yes",
  PaymentMethod: "Electronic check",
  MonthlyCharges: 70.35,
  TotalCharges: 844.2,
};

/* ── Internet-dependent services ────────────────────────────────────────── */
const INTERNET_SERVICES = [
  "OnlineSecurity", "OnlineBackup", "DeviceProtection",
  "TechSupport", "StreamingTV", "StreamingMovies",
];

const MODEL_COLORS = {
  "Gradient Boosting (Champion)": "#06b6d4",
  "LightGBM": "#8b5cf6",
  "XGBoost": "#10b981",
  "Random Forest": "#3b82f6",
  "Logistic Regression": "#f59e0b",
  "SVM": "#ec4899",
};

/* ════════════════════════════════════════════════════════════════════════ */
export default function Predictor() {
  const [form, setForm] = useState(INITIAL);
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const set = (e) => {
    const { name, value } = e.target;
    setForm((prev) => {
      const next = { ...prev, [name]: value };
      // When InternetService = "No", force all internet services to "No internet service"
      if (name === "InternetService" && value === "No") {
        INTERNET_SERVICES.forEach((s) => (next[s] = "No internet service"));
      }
      // When PhoneService = "No", force MultipleLines
      if (name === "PhoneService" && value === "No") {
        next.MultipleLines = "No phone service";
      }
      return next;
    });
  };

  const setNum = (e) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: parseFloat(value) || 0 }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    setResult(null);
    try {
      const payload = { ...form, SeniorCitizen: parseInt(form.SeniorCitizen) };
      const { data } = await axios.post(`${API}/predict`, payload);
      setResult(data);
    } catch (err) {
      setError(err.response?.data?.details || err.message);
    } finally {
      setLoading(false);
    }
  };

  /* ── Derived chart data from result ───────────────────────────────────── */
  const comparisonData = result
    ? Object.entries(result.all_models).map(([name, m]) => ({
        name: name.replace(" (Champion)", "\n(Champion)"),
        fullName: name,
        probability: +(m.churn_probability * 100).toFixed(1),
        time_ms: m.inference_time_ms,
      }))
    : [];

  /* ── Get internet service options based on current selection ──────────── */
  const internetOpts =
    form.InternetService === "No"
      ? ["No internet service"]
      : ["No", "Yes"];

  const multiLineOpts =
    form.PhoneService === "No"
      ? ["No phone service"]
      : ["No", "Yes"];

  const CustomTooltip = ({ active, payload }) => {
    if (!active || !payload?.length) return null;
    const d = payload[0].payload;
    return (
      <div className="glass-card px-4 py-3 text-sm shadow-xl">
        <p className="font-semibold text-white">{d.fullName}</p>
        <p className="text-cyan-400">{d.probability}% churn probability</p>
        <p className="text-slate-400">{d.time_ms}ms inference</p>
      </div>
    );
  };

  return (
    <div className="animate-fade-in">
      <div className="grid grid-cols-1 gap-8 lg:grid-cols-5">
        {/* ── LEFT: Form ───────────────────────────────────────────────── */}
        <form onSubmit={handleSubmit} className="lg:col-span-2 space-y-6">
          {/* Personal Info */}
          <div className="glass-card p-5">
            <h3 className="mb-4 text-sm font-bold uppercase tracking-wider text-slate-400">
              👤 Personal Info
            </h3>
            <div className="grid grid-cols-2 gap-4">
              <Select label="Gender" name="gender" value={form.gender} onChange={set} options={["Male", "Female"]} />
              <Select label="Senior Citizen" name="SeniorCitizen" value={form.SeniorCitizen} onChange={(e) => setForm((p) => ({ ...p, SeniorCitizen: parseInt(e.target.value) }))} options={[0, 1]} />
              <Select label="Partner" name="Partner" value={form.Partner} onChange={set} options={["Yes", "No"]} />
              <Select label="Dependents" name="Dependents" value={form.Dependents} onChange={set} options={["Yes", "No"]} />
            </div>
          </div>

          {/* Account Info */}
          <div className="glass-card p-5">
            <h3 className="mb-4 text-sm font-bold uppercase tracking-wider text-slate-400">
              📋 Account Info
            </h3>
            <div className="grid grid-cols-2 gap-4">
              <NumberInput label="Tenure (months)" name="tenure" value={form.tenure} onChange={setNum} min={0} max={72} />
              <Select label="Contract" name="Contract" value={form.Contract} onChange={set} options={["Month-to-month", "One year", "Two year"]} />
              <Select label="Paperless Billing" name="PaperlessBilling" value={form.PaperlessBilling} onChange={set} options={["Yes", "No"]} />
              <Select label="Payment Method" name="PaymentMethod" value={form.PaymentMethod} onChange={set} options={["Bank transfer (automatic)", "Credit card (automatic)", "Electronic check", "Mailed check"]} />
            </div>
          </div>

          {/* Services */}
          <div className="glass-card p-5">
            <h3 className="mb-4 text-sm font-bold uppercase tracking-wider text-slate-400">
              📡 Services
            </h3>
            <div className="grid grid-cols-2 gap-4">
              <Select label="Phone Service" name="PhoneService" value={form.PhoneService} onChange={set} options={["Yes", "No"]} />
              <Select label="Multiple Lines" name="MultipleLines" value={form.MultipleLines} onChange={set} options={multiLineOpts} />
              <Select label="Internet Service" name="InternetService" value={form.InternetService} onChange={set} options={["DSL", "Fiber optic", "No"]} />
              <div className="col-span-2 border-t border-slate-700/50 pt-3">
                <p className="mb-3 text-[10px] uppercase tracking-wider text-slate-600">Internet Add-ons</p>
                <div className="grid grid-cols-2 gap-3">
                  {INTERNET_SERVICES.map((svc) => (
                    <Select key={svc} label={svc.replace(/([A-Z])/g, " $1").trim()} name={svc} value={form[svc]} onChange={set} options={internetOpts} />
                  ))}
                </div>
              </div>
            </div>
          </div>

          {/* Billing */}
          <div className="glass-card p-5">
            <h3 className="mb-4 text-sm font-bold uppercase tracking-wider text-slate-400">
              💰 Billing
            </h3>
            <div className="grid grid-cols-2 gap-4">
              <NumberInput label="Monthly Charges ($)" name="MonthlyCharges" value={form.MonthlyCharges} onChange={setNum} min={0} step={0.01} />
              <NumberInput label="Total Charges ($)" name="TotalCharges" value={form.TotalCharges} onChange={setNum} min={0} step={0.01} />
            </div>
          </div>

          {/* Submit */}
          <button
            type="submit"
            disabled={loading}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-cyan-600 to-blue-600 px-6 py-3.5 text-sm font-semibold text-white shadow-lg shadow-cyan-600/20 transition-all hover:shadow-cyan-600/40 hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {loading ? (
              <>
                <div className="h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent" />
                Running All Models...
              </>
            ) : (
              "🔮 Predict Churn"
            )}
          </button>
        </form>

        {/* ── RIGHT: Results ───────────────────────────────────────────── */}
        <div className="lg:col-span-3 space-y-6">
          {!result && !loading && !error && (
            <div className="glass-card flex h-full min-h-[400px] flex-col items-center justify-center p-8 text-center">
              <div className="mb-4 text-6xl opacity-20">🔮</div>
              <p className="text-lg font-medium text-slate-500">
                Fill in customer data and hit predict
              </p>
              <p className="mt-2 text-sm text-slate-600">
                All {Object.keys(MODEL_COLORS).length} models will run simultaneously for comparison
              </p>
            </div>
          )}

          {error && (
            <div className="glass-card border-red-500/30 p-6">
              <p className="font-semibold text-red-400">❌ Prediction Failed</p>
              <p className="mt-2 text-sm text-slate-400">{error}</p>
            </div>
          )}

          {result && (
            <>
              {/* Champion Result */}
              <div className="glass-card p-6">
                <div className="flex items-center gap-2 mb-5">
                  <h3 className="text-sm font-bold uppercase tracking-wider text-slate-400">
                    🏆 Champion Model Prediction
                  </h3>
                  <span className="rounded-full bg-cyan-500/10 px-2 py-0.5 text-[10px] font-medium text-cyan-400">
                    {result.champion.model}
                  </span>
                </div>
                <div className="flex flex-col items-center gap-6 sm:flex-row sm:justify-around">
                  <ProbGauge probability={result.champion.churn_probability} />
                  <div className="space-y-3 text-center sm:text-left">
                    <div>
                      <p className="text-xs text-slate-500">Verdict</p>
                      <p className={`text-2xl font-bold ${result.champion.prediction === 1 ? "text-rose-400" : "text-emerald-400"}`}>
                        {result.champion.label}
                      </p>
                    </div>
                    <div>
                      <p className="text-xs text-slate-500">Inference Time</p>
                      <p className="text-lg font-semibold text-white">{result.champion.inference_time_ms}ms</p>
                    </div>
                    <div>
                      <p className="text-xs text-slate-500">No-Churn Probability</p>
                      <p className="text-lg font-semibold text-emerald-400">
                        {(result.champion.no_churn_probability * 100).toFixed(1)}%
                      </p>
                    </div>
                  </div>
                </div>
              </div>

              {/* Multi-Model Comparison Chart */}
              <div className="glass-card p-6">
                <h3 className="mb-5 text-sm font-bold uppercase tracking-wider text-slate-400">
                  📊 Multi-Model Comparison
                </h3>
                <ResponsiveContainer width="100%" height={220}>
                  <BarChart data={comparisonData} margin={{ top: 10, right: 20, left: 0, bottom: 5 }}>
                    <XAxis dataKey="name" tick={{ fill: "#cbd5e1", fontSize: 11 }} interval={0} />
                    <YAxis domain={[0, 100]} tick={{ fill: "#94a3b8", fontSize: 12 }} unit="%" />
                    <Tooltip content={<CustomTooltip />} cursor={{ fill: "rgba(6,182,212,0.05)" }} />
                    <Bar dataKey="probability" radius={[8, 8, 0, 0]} barSize={48}>
                      {comparisonData.map((d, i) => (
                        <Cell key={i} fill={MODEL_COLORS[d.fullName] || "#6366f1"} />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>

              {/* Consensus + Timing */}
              <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
                {/* Consensus */}
                <div className="glass-card p-5">
                  <h3 className="mb-4 text-sm font-bold uppercase tracking-wider text-slate-400">
                    🤝 Model Consensus
                  </h3>
                  <p className={`text-2xl font-bold ${result.consensus.verdict.includes("Unlikely") ? "text-emerald-400" : "text-rose-400"}`}>
                    {result.consensus.verdict}
                  </p>
                  <div className="mt-3 flex items-center gap-3">
                    <div className="flex-1 rounded-full bg-slate-800 h-2.5">
                      <div
                        className="h-2.5 rounded-full bg-gradient-to-r from-cyan-500 to-blue-500 transition-all duration-700"
                        style={{ width: `${result.consensus.agreement_percentage}%` }}
                      />
                    </div>
                    <span className="text-sm font-semibold text-white">
                      {result.consensus.agreement_percentage}%
                    </span>
                  </div>
                  <p className="mt-2 text-xs text-slate-500">
                    {result.consensus.churn_count}/{result.consensus.total_models} models predict churn
                  </p>
                </div>

                {/* Inference Timing */}
                <div className="glass-card p-5">
                  <h3 className="mb-4 text-sm font-bold uppercase tracking-wider text-slate-400">
                    ⚡ Inference Speed
                  </h3>
                  <div className="space-y-3">
                    {Object.entries(result.all_models)
                      .sort((a, b) => a[1].inference_time_ms - b[1].inference_time_ms)
                      .map(([name, m]) => (
                        <div key={name} className="flex items-center justify-between">
                          <div className="flex items-center gap-2">
                            <div className="h-2.5 w-2.5 rounded-full" style={{ background: MODEL_COLORS[name] || "#6366f1" }} />
                            <span className="text-xs text-slate-300">{name.replace(" (Champion)", "")}</span>
                          </div>
                          <span className="font-mono text-xs text-slate-400">{m.inference_time_ms}ms</span>
                        </div>
                      ))}
                  </div>
                </div>
              </div>

              {/* Per-Model Details */}
              <div className="glass-card p-6">
                <h3 className="mb-5 text-sm font-bold uppercase tracking-wider text-slate-400">
                  📋 Detailed Model Results
                </h3>
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  {Object.entries(result.all_models).map(([name, m]) => (
                    <div
                      key={name}
                      className="rounded-xl border border-slate-700/50 bg-slate-800/30 p-4 transition-colors hover:border-slate-600/50"
                    >
                      <div className="mb-2 flex items-center justify-between">
                        <span className="text-sm font-semibold text-white">{name}</span>
                        <span className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${m.prediction === 1 ? "bg-rose-500/10 text-rose-400" : "bg-emerald-500/10 text-emerald-400"}`}>
                          {m.label}
                        </span>
                      </div>
                      <div className="flex items-end justify-between">
                        <div>
                          <p className="text-[10px] text-slate-500">Churn Prob</p>
                          <p className="text-lg font-bold text-white">{(m.churn_probability * 100).toFixed(1)}%</p>
                        </div>
                        <p className="text-[10px] text-slate-600">{m.inference_time_ms}ms</p>
                      </div>
                      {/* mini bar */}
                      <div className="mt-2 h-1.5 rounded-full bg-slate-700">
                        <div
                          className="h-1.5 rounded-full transition-all duration-500"
                          style={{
                            width: `${m.churn_probability * 100}%`,
                            background: MODEL_COLORS[name] || "#6366f1",
                          }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
