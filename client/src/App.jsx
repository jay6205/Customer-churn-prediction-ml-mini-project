import { useState } from "react";
import Dashboard from "./components/Dashboard";
import Predictor from "./components/Predictor";

const TABS = [
  { id: "dashboard", label: "Dashboard", icon: "📊" },
  { id: "predictor", label: "Predictor", icon: "🔮" },
];

function App() {
  const [activeTab, setActiveTab] = useState("dashboard");

  return (
    <div className="min-h-screen">
      {/* ── Header ──────────────────────────────────────────────────────── */}
      <header className="sticky top-0 z-50 border-b border-slate-800/60 bg-slate-950/80 backdrop-blur-xl">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-6 py-4">
          {/* Logo */}
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-cyan-500 to-blue-600 shadow-lg shadow-cyan-500/20">
              <span className="text-lg font-bold text-white">C</span>
            </div>
            <div>
              <h1 className="text-xl font-bold tracking-tight text-white">
                Churn<span className="gradient-text">Guard</span>
              </h1>
              <p className="text-[11px] tracking-wide text-slate-500">
                ML-Powered Customer Churn Prediction
              </p>
            </div>
          </div>

          {/* Tab navigation */}
          <nav className="flex gap-1 rounded-xl bg-slate-800/60 p-1">
            {TABS.map((tab) => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`flex items-center gap-2 rounded-lg px-5 py-2.5 text-sm font-medium transition-all duration-200 ${
                  activeTab === tab.id
                    ? "bg-gradient-to-r from-cyan-600 to-blue-600 text-white shadow-lg shadow-cyan-600/25"
                    : "text-slate-400 hover:bg-slate-700/50 hover:text-slate-200"
                }`}
              >
                <span>{tab.icon}</span>
                {tab.label}
              </button>
            ))}
          </nav>
        </div>
      </header>

      {/* ── Main Content ────────────────────────────────────────────────── */}
      <main className="mx-auto max-w-7xl px-6 py-8">
        {activeTab === "dashboard" ? <Dashboard /> : <Predictor />}
      </main>

      {/* ── Footer ──────────────────────────────────────────────────────── */}
      <footer className="border-t border-slate-800/40 py-6 text-center text-xs text-slate-600">
        ChurnGuard &mdash; Customer Churn Prediction Dashboard
      </footer>
    </div>
  );
}

export default App;
