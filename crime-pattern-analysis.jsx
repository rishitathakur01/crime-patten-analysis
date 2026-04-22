import { useState, useRef, useEffect } from "react";

const CRIME_TYPES = ["Theft", "Assault", "Fraud", "Vandalism", "Burglary", "Cybercrime", "Drug Offense", "Robbery"];
const LOCATIONS = ["Downtown", "North District", "South District", "East Side", "West End", "Central Park Area", "Harbor Zone", "University District"];

const SAMPLE_CRIMES = [
  { id: 1, type: "Theft", location: "Downtown", date: "2024-03-15", time: "02:30", description: "Shoplifting from convenience store, suspect wore dark hoodie", severity: "Low" },
  { id: 2, type: "Assault", location: "North District", date: "2024-03-16", time: "23:45", description: "Physical altercation outside nightclub, multiple suspects involved", severity: "High" },
  { id: 3, type: "Fraud", location: "Central Park Area", date: "2024-03-17", time: "14:00", description: "Credit card skimming device found at ATM machine", severity: "Medium" },
  { id: 4, type: "Burglary", location: "East Side", date: "2024-03-18", time: "03:15", description: "Residential break-in, jewelry and electronics stolen", severity: "High" },
  { id: 5, type: "Theft", location: "Downtown", date: "2024-03-19", time: "01:00", description: "Vehicle break-in, bags stolen from unlocked car", severity: "Low" },
  { id: 6, type: "Cybercrime", location: "University District", date: "2024-03-20", time: "11:30", description: "Phishing campaign targeting student email accounts", severity: "Medium" },
];

function GlitchText({ text }) {
  return (
    <span className="glitch-text" style={{ position: "relative", display: "inline-block" }}>
      {text}
    </span>
  );
}

function SeverityBadge({ severity }) {
  const colors = {
    Low: { bg: "rgba(34,197,94,0.15)", border: "rgba(34,197,94,0.5)", text: "#4ade80" },
    Medium: { bg: "rgba(234,179,8,0.15)", border: "rgba(234,179,8,0.5)", text: "#facc15" },
    High: { bg: "rgba(239,68,68,0.15)", border: "rgba(239,68,68,0.5)", text: "#f87171" },
  };
  const c = colors[severity] || colors.Low;
  return (
    <span style={{
      background: c.bg, border: `1px solid ${c.border}`, color: c.text,
      padding: "2px 10px", borderRadius: "4px", fontSize: "11px", fontFamily: "monospace",
      fontWeight: 700, letterSpacing: "1px", textTransform: "uppercase"
    }}>
      {severity}
    </span>
  );
}

function CrimeCard({ crime, onClick, selected }) {
  return (
    <div onClick={() => onClick(crime)} style={{
      background: selected ? "rgba(255,60,60,0.08)" : "rgba(255,255,255,0.02)",
      border: selected ? "1px solid rgba(255,60,60,0.5)" : "1px solid rgba(255,255,255,0.07)",
      borderRadius: "8px", padding: "14px 16px", cursor: "pointer", marginBottom: "8px",
      transition: "all 0.2s", position: "relative", overflow: "hidden"
    }}>
      {selected && <div style={{ position: "absolute", left: 0, top: 0, bottom: 0, width: "3px", background: "#ff3c3c" }} />}
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: "8px" }}>
        <div>
          <div style={{ display: "flex", gap: "8px", alignItems: "center", marginBottom: "4px" }}>
            <span style={{ color: "#ff3c3c", fontFamily: "monospace", fontWeight: 700, fontSize: "13px" }}>#{String(crime.id).padStart(4, "0")}</span>
            <span style={{ color: "#e2e8f0", fontFamily: "'DM Sans', sans-serif", fontWeight: 600, fontSize: "13px" }}>{crime.type}</span>
            <SeverityBadge severity={crime.severity} />
          </div>
          <div style={{ color: "#94a3b8", fontSize: "12px", fontFamily: "monospace" }}>
            📍 {crime.location} &nbsp;·&nbsp; 🕐 {crime.date} {crime.time}
          </div>
          <div style={{ color: "#64748b", fontSize: "12px", marginTop: "6px", lineHeight: "1.5", fontFamily: "'DM Sans', sans-serif" }}>
            {crime.description}
          </div>
        </div>
      </div>
    </div>
  );
}

function AnalysisPanel({ crimes, mode }) {
  const [result, setResult] = useState("");
  const [loading, setLoading] = useState(false);
  const [query, setQuery] = useState("");
  const [submitted, setSubmitted] = useState(false);

  const defaultQueries = {
    patterns: "Analyze these crime records and identify key patterns, hotspots, time-based trends, and correlations between crime types and locations.",
    predict: "Based on these crime records, predict potential high-risk scenarios and provide a risk assessment for the coming weeks.",
    report: "Generate a formal intelligence report summarizing findings, risk levels by district, and actionable recommendations for law enforcement.",
    query: ""
  };

  useEffect(() => {
    setResult("");
    setSubmitted(false);
    if (mode !== "query") setQuery(defaultQueries[mode] || "");
  }, [mode, crimes.length]);

  async function runAnalysis() {
    const q = mode === "query" ? query : defaultQueries[mode];
    if (!q.trim()) return;
    setLoading(true);
    setResult("");
    setSubmitted(true);

    const crimeText = crimes.map(c =>
      `[#${String(c.id).padStart(4,"0")}] Type: ${c.type} | Location: ${c.location} | Date: ${c.date} ${c.time} | Severity: ${c.severity} | Description: ${c.description}`
    ).join("\n");

    const systemPrompt = `You are SENTINEL — an elite AI crime intelligence analyst for law enforcement. You analyze crime data with precision, identifying patterns, predicting threats, and generating actionable intelligence. Your responses are structured, authoritative, and use clear sections. Use • bullets, bold key terms with **, and always include a THREAT LEVEL assessment (LOW/MEDIUM/HIGH/CRITICAL). Be specific and data-driven.`;

    const userPrompt = `CRIME DATABASE (${crimes.length} records):\n\n${crimeText}\n\n---\nINTELLIGENCE REQUEST: ${q}`;

    try {
      const response = await fetch("https://api.anthropic.com/v1/messages", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          model: "claude-sonnet-4-20250514",
          max_tokens: 1000,
          system: systemPrompt,
          messages: [{ role: "user", content: userPrompt }]
        })
      });
      const data = await response.json();
      const text = data.content?.map(b => b.text || "").join("\n") || "No response received.";
      setResult(text);
    } catch (e) {
      setResult("⚠️ Connection error. Please try again.");
    }
    setLoading(false);
  }

  const labels = { patterns: "Detect Patterns", predict: "Predict Risks", report: "Generate Report", query: "Custom Query" };

  return (
    <div style={{ height: "100%", display: "flex", flexDirection: "column", gap: "14px" }}>
      <div style={{ display: "flex", gap: "8px", alignItems: "center" }}>
        <div style={{
          background: "rgba(255,60,60,0.1)", border: "1px solid rgba(255,60,60,0.3)",
          color: "#ff3c3c", padding: "6px 14px", borderRadius: "6px",
          fontFamily: "monospace", fontSize: "12px", fontWeight: 700, letterSpacing: "1px"
        }}>
          ● {labels[mode]?.toUpperCase()}
        </div>
        <div style={{ color: "#475569", fontSize: "12px", fontFamily: "monospace" }}>
          {crimes.length} records loaded
        </div>
      </div>

      {mode === "query" && (
        <textarea
          value={query}
          onChange={e => setQuery(e.target.value)}
          placeholder="Ask SENTINEL anything about the crime data..."
          style={{
            background: "rgba(255,255,255,0.03)", border: "1px solid rgba(255,255,255,0.1)",
            borderRadius: "8px", padding: "12px", color: "#e2e8f0",
            fontFamily: "'DM Sans', sans-serif", fontSize: "13px", resize: "vertical",
            minHeight: "80px", outline: "none", lineHeight: "1.5"
          }}
        />
      )}

      <button
        onClick={runAnalysis}
        disabled={loading || (mode === "query" && !query.trim())}
        style={{
          background: loading ? "rgba(255,60,60,0.1)" : "linear-gradient(135deg, #ff3c3c, #c0392b)",
          border: "none", borderRadius: "8px", padding: "12px",
          color: "#fff", fontFamily: "monospace", fontWeight: 700,
          fontSize: "13px", letterSpacing: "2px", cursor: loading ? "not-allowed" : "pointer",
          opacity: loading ? 0.7 : 1, transition: "all 0.2s"
        }}
      >
        {loading ? "ANALYZING..." : "▶ RUN SENTINEL ANALYSIS"}
      </button>

      {loading && (
        <div style={{ textAlign: "center", padding: "40px 0" }}>
          <div style={{ color: "#ff3c3c", fontFamily: "monospace", fontSize: "12px", letterSpacing: "3px", marginBottom: "16px" }}>
            PROCESSING INTELLIGENCE...
          </div>
          <div style={{ display: "flex", gap: "6px", justifyContent: "center" }}>
            {[0,1,2,3,4].map(i => (
              <div key={i} style={{
                width: "4px", height: "24px", background: "#ff3c3c", borderRadius: "2px",
                animation: `bar ${0.8 + i * 0.1}s ease-in-out infinite alternate`,
                animationDelay: `${i * 0.1}s`, opacity: 0.6
              }} />
            ))}
          </div>
        </div>
      )}

      {result && !loading && (
        <div style={{
          flex: 1, background: "rgba(0,0,0,0.3)", border: "1px solid rgba(255,60,60,0.2)",
          borderRadius: "8px", padding: "16px", overflowY: "auto",
          fontFamily: "'DM Sans', sans-serif", fontSize: "13px", color: "#cbd5e1",
          lineHeight: "1.7", whiteSpace: "pre-wrap"
        }}>
          {result.split("\n").map((line, i) => {
            if (line.startsWith("**") && line.endsWith("**")) {
              return <div key={i} style={{ color: "#ff3c3c", fontWeight: 700, marginTop: "10px", fontFamily: "monospace", letterSpacing: "1px", fontSize: "12px" }}>{line.replace(/\*\*/g, "")}</div>;
            }
            if (line.includes("**")) {
              return <div key={i}>{line.split(/\*\*(.*?)\*\*/).map((part, j) =>
                j % 2 === 1 ? <strong key={j} style={{ color: "#fbbf24" }}>{part}</strong> : part
              )}</div>;
            }
            if (line.startsWith("•")) {
              return <div key={i} style={{ paddingLeft: "12px", color: "#94a3b8", marginTop: "4px" }}>{line}</div>;
            }
            if (line.includes("CRITICAL") || line.includes("HIGH")) {
              return <div key={i} style={{ color: "#f87171" }}>{line}</div>;
            }
            return <div key={i}>{line}</div>;
          })}
        </div>
      )}
    </div>
  );
}

function AddCrimeModal({ onAdd, onClose }) {
  const [form, setForm] = useState({ type: "Theft", location: "Downtown", date: "", time: "", description: "", severity: "Medium" });
  const set = (k, v) => setForm(f => ({ ...f, [k]: v }));
  const labelStyle = { color: "#64748b", fontSize: "11px", fontFamily: "monospace", letterSpacing: "1px", textTransform: "uppercase", marginBottom: "4px", display: "block" };
  const inputStyle = { background: "rgba(255,255,255,0.04)", border: "1px solid rgba(255,255,255,0.1)", borderRadius: "6px", padding: "9px 12px", color: "#e2e8f0", fontFamily: "'DM Sans', sans-serif", fontSize: "13px", width: "100%", outline: "none", boxSizing: "border-box" };

  return (
    <div style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.8)", display: "flex", alignItems: "center", justifyContent: "center", zIndex: 1000, backdropFilter: "blur(4px)" }}>
      <div style={{ background: "#0d1117", border: "1px solid rgba(255,60,60,0.3)", borderRadius: "12px", padding: "28px", width: "480px", maxWidth: "90vw" }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "20px" }}>
          <span style={{ color: "#ff3c3c", fontFamily: "monospace", fontWeight: 700, letterSpacing: "2px", fontSize: "14px" }}>+ LOG NEW INCIDENT</span>
          <button onClick={onClose} style={{ background: "none", border: "none", color: "#475569", fontSize: "18px", cursor: "pointer" }}>✕</button>
        </div>
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "14px" }}>
          <div>
            <label style={labelStyle}>Crime Type</label>
            <select value={form.type} onChange={e => set("type", e.target.value)} style={{ ...inputStyle, cursor: "pointer" }}>
              {CRIME_TYPES.map(t => <option key={t}>{t}</option>)}
            </select>
          </div>
          <div>
            <label style={labelStyle}>Location</label>
            <select value={form.location} onChange={e => set("location", e.target.value)} style={{ ...inputStyle, cursor: "pointer" }}>
              {LOCATIONS.map(l => <option key={l}>{l}</option>)}
            </select>
          </div>
          <div>
            <label style={labelStyle}>Date</label>
            <input type="date" value={form.date} onChange={e => set("date", e.target.value)} style={inputStyle} />
          </div>
          <div>
            <label style={labelStyle}>Time</label>
            <input type="time" value={form.time} onChange={e => set("time", e.target.value)} style={inputStyle} />
          </div>
          <div>
            <label style={labelStyle}>Severity</label>
            <select value={form.severity} onChange={e => set("severity", e.target.value)} style={{ ...inputStyle, cursor: "pointer" }}>
              {["Low", "Medium", "High"].map(s => <option key={s}>{s}</option>)}
            </select>
          </div>
        </div>
        <div style={{ marginTop: "14px" }}>
          <label style={labelStyle}>Description</label>
          <textarea value={form.description} onChange={e => set("description", e.target.value)} rows={3}
            placeholder="Describe the incident..."
            style={{ ...inputStyle, resize: "vertical", lineHeight: "1.5" }} />
        </div>
        <button onClick={() => { if (form.date && form.description) { onAdd(form); onClose(); } }} style={{
          marginTop: "16px", width: "100%", background: "linear-gradient(135deg, #ff3c3c, #c0392b)",
          border: "none", borderRadius: "8px", padding: "12px", color: "#fff",
          fontFamily: "monospace", fontWeight: 700, fontSize: "13px", letterSpacing: "2px", cursor: "pointer"
        }}>
          ▶ LOG INCIDENT
        </button>
      </div>
    </div>
  );
}

export default function App() {
  const [crimes, setCrimes] = useState(SAMPLE_CRIMES);
  const [selectedCrime, setSelectedCrime] = useState(null);
  const [analysisMode, setAnalysisMode] = useState("patterns");
  const [showAdd, setShowAdd] = useState(false);
  const [filterType, setFilterType] = useState("All");
  const [nextId, setNextId] = useState(7);

  const filtered = filterType === "All" ? crimes : crimes.filter(c => c.type === filterType);
  const highCount = crimes.filter(c => c.severity === "High").length;
  const uniqueLocations = [...new Set(crimes.map(c => c.location))].length;

  const addCrime = (form) => {
    const newCrime = { ...form, id: nextId };
    setCrimes(prev => [...prev, newCrime]);
    setNextId(n => n + 1);
  };

  const modes = [
    { key: "patterns", label: "Patterns", icon: "⬡" },
    { key: "predict", label: "Predict", icon: "◈" },
    { key: "report", label: "Report", icon: "▦" },
    { key: "query", label: "Query", icon: "◎" },
  ];

  return (
    <div style={{ minHeight: "100vh", background: "#080c10", color: "#e2e8f0", fontFamily: "'DM Sans', sans-serif" }}>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=DM+Sans:wght@400;500;600&family=Space+Mono:wght@400;700&display=swap');
        * { box-sizing: border-box; margin: 0; padding: 0; }
        ::-webkit-scrollbar { width: 4px; }
        ::-webkit-scrollbar-track { background: rgba(255,255,255,0.02); }
        ::-webkit-scrollbar-thumb { background: rgba(255,60,60,0.3); border-radius: 2px; }
        @keyframes bar { from { transform: scaleY(0.3); } to { transform: scaleY(1); } }
        @keyframes pulse-dot { 0%,100% { opacity: 1; } 50% { opacity: 0.3; } }
        @keyframes scanline { 0% { transform: translateY(-100%); } 100% { transform: translateY(100vh); } }
        select option { background: #0d1117; }
      `}</style>

      {/* Scanline effect */}
      <div style={{ position: "fixed", inset: 0, pointerEvents: "none", zIndex: 0, overflow: "hidden" }}>
        <div style={{ position: "absolute", left: 0, right: 0, height: "2px", background: "linear-gradient(transparent, rgba(255,60,60,0.03), transparent)", animation: "scanline 8s linear infinite" }} />
        <div style={{ position: "absolute", inset: 0, backgroundImage: "repeating-linear-gradient(0deg, transparent, transparent 2px, rgba(0,0,0,0.03) 2px, rgba(0,0,0,0.03) 4px)" }} />
      </div>

      <div style={{ position: "relative", zIndex: 1 }}>
        {/* Header */}
        <header style={{ borderBottom: "1px solid rgba(255,255,255,0.06)", padding: "16px 28px", display: "flex", alignItems: "center", justifyContent: "space-between", background: "rgba(0,0,0,0.4)", backdropFilter: "blur(8px)" }}>
          <div style={{ display: "flex", alignItems: "center", gap: "16px" }}>
            <div style={{ width: "36px", height: "36px", borderRadius: "8px", background: "linear-gradient(135deg, #ff3c3c, #7f1d1d)", display: "flex", alignItems: "center", justifyContent: "center", fontSize: "16px" }}>⬡</div>
            <div>
              <div style={{ fontFamily: "'Space Mono', monospace", fontWeight: 700, fontSize: "15px", letterSpacing: "3px", color: "#fff" }}>SENTINEL</div>
              <div style={{ fontSize: "10px", color: "#475569", fontFamily: "monospace", letterSpacing: "2px" }}>AI CRIME INTELLIGENCE SYSTEM</div>
            </div>
          </div>
          <div style={{ display: "flex", gap: "24px", alignItems: "center" }}>
            {[
              { label: "Total Incidents", value: crimes.length },
              { label: "High Severity", value: highCount, accent: true },
              { label: "Locations", value: uniqueLocations },
            ].map(s => (
              <div key={s.label} style={{ textAlign: "right" }}>
                <div style={{ fontFamily: "monospace", fontSize: "20px", fontWeight: 700, color: s.accent ? "#ff3c3c" : "#e2e8f0" }}>{s.value}</div>
                <div style={{ fontSize: "10px", color: "#475569", fontFamily: "monospace", letterSpacing: "1px" }}>{s.label.toUpperCase()}</div>
              </div>
            ))}
            <div style={{ display: "flex", alignItems: "center", gap: "6px" }}>
              <div style={{ width: "6px", height: "6px", borderRadius: "50%", background: "#22c55e", animation: "pulse-dot 2s ease-in-out infinite" }} />
              <span style={{ color: "#22c55e", fontFamily: "monospace", fontSize: "11px", letterSpacing: "1px" }}>LIVE</span>
            </div>
          </div>
        </header>

        <div style={{ display: "grid", gridTemplateColumns: "340px 1fr", height: "calc(100vh - 73px)" }}>
          {/* Left panel */}
          <div style={{ borderRight: "1px solid rgba(255,255,255,0.06)", display: "flex", flexDirection: "column", overflow: "hidden" }}>
            <div style={{ padding: "16px", borderBottom: "1px solid rgba(255,255,255,0.05)" }}>
              <div style={{ display: "flex", gap: "8px", marginBottom: "12px" }}>
                <select value={filterType} onChange={e => setFilterType(e.target.value)} style={{
                  flex: 1, background: "rgba(255,255,255,0.04)", border: "1px solid rgba(255,255,255,0.08)",
                  borderRadius: "6px", padding: "7px 10px", color: "#94a3b8",
                  fontFamily: "monospace", fontSize: "11px", letterSpacing: "1px", outline: "none", cursor: "pointer"
                }}>
                  <option value="All">ALL TYPES</option>
                  {CRIME_TYPES.map(t => <option key={t}>{t}</option>)}
                </select>
                <button onClick={() => setShowAdd(true)} style={{
                  background: "rgba(255,60,60,0.1)", border: "1px solid rgba(255,60,60,0.3)",
                  borderRadius: "6px", padding: "7px 12px", color: "#ff3c3c",
                  fontFamily: "monospace", fontSize: "11px", cursor: "pointer", letterSpacing: "1px", fontWeight: 700
                }}>+ LOG</button>
              </div>
              <div style={{ color: "#475569", fontSize: "11px", fontFamily: "monospace", letterSpacing: "1px" }}>
                {filtered.length} INCIDENTS ON RECORD
              </div>
            </div>
            <div style={{ flex: 1, overflowY: "auto", padding: "12px" }}>
              {filtered.map(c => (
                <CrimeCard key={c.id} crime={c} onClick={setSelectedCrime} selected={selectedCrime?.id === c.id} />
              ))}
            </div>
          </div>

          {/* Right panel */}
          <div style={{ display: "flex", flexDirection: "column", overflow: "hidden" }}>
            {/* Mode tabs */}
            <div style={{ display: "flex", gap: "0", borderBottom: "1px solid rgba(255,255,255,0.06)" }}>
              {modes.map(m => (
                <button key={m.key} onClick={() => setAnalysisMode(m.key)} style={{
                  flex: 1, padding: "14px", background: analysisMode === m.key ? "rgba(255,60,60,0.08)" : "transparent",
                  border: "none", borderBottom: analysisMode === m.key ? "2px solid #ff3c3c" : "2px solid transparent",
                  color: analysisMode === m.key ? "#ff3c3c" : "#475569",
                  fontFamily: "monospace", fontSize: "12px", letterSpacing: "2px", cursor: "pointer",
                  transition: "all 0.2s", fontWeight: analysisMode === m.key ? 700 : 400
                }}>
                  {m.icon} {m.label.toUpperCase()}
                </button>
              ))}
            </div>
            <div style={{ flex: 1, overflowY: "auto", padding: "20px" }}>
              <AnalysisPanel crimes={filtered} mode={analysisMode} />
            </div>
          </div>
        </div>
      </div>

      {showAdd && <AddCrimeModal onAdd={addCrime} onClose={() => setShowAdd(false)} />}
    </div>
  );
}
