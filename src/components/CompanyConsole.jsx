import { useState } from "react";
import {
  Building2,
  HeartHandshake,
  KeyRound,
  Copy,
  Check,
  Code2,
  RefreshCw,
  Activity,
  Fuel,
  ShieldCheck,
  DollarSign,
  AlertTriangle,
  ShieldAlert,
  Sun,
  Moon,
  Truck,
  Sparkles,
  Table as TableIcon,
} from "lucide-react";
import { INITIAL_ROADS } from "../data/karachiRoads.js";

function generateMockApiKey(isCivicMode) {
  const prefix = isCivicMode ? "riq_live_saylani_" : "riq_live_";
  const chars =
    "abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789";
  let token = "";
  for (let i = 0; i < 24; i++) {
    token += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return `${prefix}${token}`;
}

/**
 * CompanyConsole component
 * Enterprise B2B Fleet & Humanitarian Civic Console for RastaIQ.
 * Supports toggling between Commercial Fleet Mode and Saylani Welfare Civic Mode,
 * generating mock API keys, viewing ROI metrics, and monitoring live road risk.
 */
export default function CompanyConsole({
  roads = INITIAL_ROADS,
  onApiKeyChange,
}) {
  const [orgMode, setOrgMode] = useState("commercial"); // "commercial" | "saylani"
  const [apiKey, setApiKey] = useState("riq_live_kHI9x82mNqP4vL7sR1wT3zY6");
  const [copied, setCopied] = useState(false);
  const [snippetTab, setSnippetTab] = useState("fetch"); // "fetch" | "curl"
  const [copiedSnippet, setCopiedSnippet] = useState(false);

  const isCivic = orgMode === "saylani";

  const handleModeSwitch = (mode) => {
    setOrgMode(mode);
    const nextKey = generateMockApiKey(mode === "saylani");
    setApiKey(nextKey);
    setCopied(false);
    if (onApiKeyChange) onApiKeyChange(nextKey);
  };

  const handleRegenerateKey = () => {
    const nextKey = generateMockApiKey(isCivic);
    setApiKey(nextKey);
    setCopied(false);
    if (onApiKeyChange) onApiKeyChange(nextKey);
  };

  const handleCopyKey = async () => {
    try {
      await navigator.clipboard.writeText(apiKey);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  const fetchSnippet = `const response = await fetch("https://rastaiq.pk/v1/score?corridor=univ-rd-nipa-ned", {
  method: "GET",
  headers: {
    "Authorization": "Bearer ${apiKey}",
    "Accept": "application/json"
  }
});

const data = await response.json();
console.log(data.corridor.safetyScore, data.dispatchRecommendation);`;

  const curlSnippet = `curl -X GET "https://rastaiq.pk/v1/score?corridor=univ-rd-nipa-ned" \\
  -H "Authorization: Bearer ${apiKey}" \\
  -H "Accept: application/json"`;

  const responseSchema = `{
  "status": 200,
  "tier": "${isCivic ? "civic_subsidized_free" : "commercial_fleet"}",
  "corridor": {
    "id": "univ-rd-nipa-ned",
    "name": "University Road (NIPA to NED)",
    "safetyScore": 65,
    "frictionScore": 75,
    "streetLighting": "operational",
    "status": "Moderate Traffic",
    "hazard": "Road construction & scattered potholes near NED gate"
  },
  "dispatchRecommendation": {
    "action": "CAUTION",
    "summary": "Moderate Caution: High Friction"
  }
}`;

  const handleCopySnippet = async (text) => {
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      // Clipboard fallback ignored
    }
    setCopiedSnippet(true);
    setTimeout(() => setCopiedSnippet(false), 2000);
  };

  // Dynamic metrics based on organization mode
  const metrics = isCivic
    ? [
        {
          label: "API Calls Today",
          value: "48,920",
          sub: "Ambulance & Roti Bank dispatch",
          icon: Activity,
          accent: "text-emerald-700",
          bg: "bg-emerald-50 border-emerald-200",
        },
        {
          label: "Estimated Fuel Saved",
          value: "1,420 L",
          sub: "Optimized humanitarian routes",
          icon: Fuel,
          accent: "text-amber-700",
          bg: "bg-amber-50 border-amber-200",
        },
        {
          label: "Snatching Risk Reduction",
          value: "41%",
          sub: "Avoided unlit high-risk zones",
          icon: ShieldCheck,
          accent: "text-emerald-700",
          bg: "bg-emerald-50 border-emerald-200",
        },
        {
          label: "Monthly Savings vs. Google Maps",
          value: "$4,850",
          sub: "$0 OSM base • Subsidized Civic Tier",
          icon: DollarSign,
          accent: "text-blue-700",
          bg: "bg-blue-50 border-blue-200",
        },
      ]
    : [
        {
          label: "API Calls Today",
          value: "124,380",
          sub: "TCS / Foodpanda / Krave Mart",
          icon: Activity,
          accent: "text-emerald-700",
          bg: "bg-emerald-50 border-emerald-200",
        },
        {
          label: "Estimated Fuel Saved",
          value: "3,860 L",
          sub: "Low-friction corridor routing",
          icon: Fuel,
          accent: "text-amber-700",
          bg: "bg-amber-50 border-amber-200",
        },
        {
          label: "Snatching Risk Reduction",
          value: "38%",
          sub: "Real-time hazard rerouting",
          icon: ShieldCheck,
          accent: "text-emerald-700",
          bg: "bg-emerald-50 border-emerald-200",
        },
        {
          label: "Monthly Savings vs. Google Maps",
          value: "$8,420",
          sub: "$0 OSM base • Zero per-tile fee",
          icon: DollarSign,
          accent: "text-blue-700",
          bg: "bg-blue-50 border-blue-200",
        },
      ];

  const getScoreColor = (score, invert = false) => {
    const effective = invert ? 100 - score : score;
    if (effective >= 70) return "text-emerald-700";
    if (effective >= 45) return "text-amber-700";
    return "text-rose-700";
  };

  const getBarColor = (score, invert = false) => {
    const effective = invert ? 100 - score : score;
    if (effective >= 70) return "bg-emerald-600";
    if (effective >= 45) return "bg-amber-500";
    return "bg-rose-600";
  };

  return (
    <div className="h-full w-full bg-slate-50 text-slate-900 p-4 md:p-6 overflow-y-auto font-sans">
      <div className="max-w-6xl mx-auto space-y-6">
        {/* Header & Organization Mode Toggle */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 p-5 bg-white rounded-2xl border border-slate-200 shadow-sm">
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2.5">
              <div
                className={`p-2 rounded-xl border shadow-2xs ${
                  isCivic
                    ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                    : "bg-blue-50 text-blue-700 border-blue-200"
                }`}
              >
                {isCivic ? (
                  <HeartHandshake className="w-5 h-5" />
                ) : (
                  <Building2 className="w-5 h-5" />
                )}
              </div>
              <h1 className="text-xl md:text-2xl font-bold tracking-tight text-slate-900">
                {isCivic
                  ? "Saylani Welfare Civic Console"
                  : "Commercial Fleet Console"}
              </h1>
              {isCivic && (
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-emerald-50 text-emerald-800 border border-emerald-200 shadow-2xs">
                  <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
                  100% Subsidized Civic Tier
                </span>
              )}
            </div>
            <p className="text-xs md:text-sm text-slate-500">
              {isCivic
                ? "Zero-cost humanitarian tier powering Saylani ambulances & Roti Bank distribution trucks across Karachi."
                : "Enterprise API telemetry & risk routing for commercial fleets (TCS, Foodpanda, Krave Mart)."}
            </p>
          </div>

          {/* Toggle Switch */}
          <div className="inline-flex p-1 bg-slate-100 rounded-xl border border-slate-200 self-start md:self-auto shadow-2xs">
            <button
              type="button"
              onClick={() => handleModeSwitch("commercial")}
              className={`flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                !isCivic
                  ? "bg-white text-slate-900 shadow-xs"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              <Truck className="w-4 h-4 text-blue-600" />
              Commercial Fleet
            </button>
            <button
              type="button"
              onClick={() => handleModeSwitch("saylani")}
              className={`flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                isCivic
                  ? "bg-white text-slate-900 shadow-xs"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              <HeartHandshake className="w-4 h-4 text-emerald-600" />
              Saylani Civic Mode
            </button>
          </div>
        </div>

        {/* Live Metrics Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {metrics.map((metric) => {
            const Icon = metric.icon;
            return (
              <div
                key={metric.label}
                className="p-4 bg-white rounded-2xl border border-slate-200 shadow-2xs hover:shadow-md transition-all"
              >
                <div className="flex items-center justify-between mb-3">
                  <span className="text-xs font-semibold text-slate-500">
                    {metric.label}
                  </span>
                  <div className={`p-2 rounded-lg border ${metric.bg}`}>
                    <Icon className={`w-4 h-4 ${metric.accent}`} />
                  </div>
                </div>
                <div className="text-2xl font-black text-slate-900 tracking-tight">
                  {metric.value}
                </div>
                <p className="text-[11px] text-slate-500 mt-1">{metric.sub}</p>
              </div>
            );
          })}
        </div>

        {/* API Key Generator Card */}
        <div className="p-5 bg-white rounded-2xl border border-slate-200 shadow-sm space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <KeyRound className="w-5 h-5 text-blue-600" />
              <h2 className="text-base font-bold text-slate-900">
                API Key Management
              </h2>
            </div>
            <span className="text-[11px] font-mono px-2.5 py-1 rounded-md bg-slate-100 border border-slate-200 text-slate-600 shadow-2xs">
              Endpoint: GET /v1/score
            </span>
          </div>

          <p className="text-xs text-slate-600">
            Use this key in the{" "}
            <strong className="text-slate-800">Partner Simulator</strong> or
            external dispatch servers to query real-time Gemini-refined Karachi
            road scores.
          </p>

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
            <div className="flex-1 flex items-center justify-between px-3.5 py-2.5 bg-slate-50 rounded-xl border border-slate-200 font-mono text-xs md:text-sm text-blue-700 overflow-x-auto shadow-2xs">
              <span className="select-all whitespace-nowrap">{apiKey}</span>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleCopyKey}
                className="flex-1 sm:flex-initial inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold transition-all shadow-sm cursor-pointer"
              >
                {copied ? (
                  <Check className="w-4 h-4" />
                ) : (
                  <Copy className="w-4 h-4" />
                )}
                {copied ? "Copied!" : "Copy Key"}
              </button>

              <button
                type="button"
                onClick={handleRegenerateKey}
                className="flex-1 sm:flex-initial inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl bg-white hover:bg-slate-50 border border-slate-200 text-slate-700 text-xs font-semibold transition-all shadow-2xs cursor-pointer"
              >
                <RefreshCw className="w-4 h-4 text-slate-500" />
                Regenerate
              </button>
            </div>
          </div>
        </div>

        {/* Developer Integration Guide */}
        <div className="p-5 bg-white rounded-2xl border border-slate-200 shadow-sm space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-200 pb-3">
            <div className="flex items-center gap-2">
              <Code2 className="w-5 h-5 text-blue-600" />
              <div>
                <h2 className="text-base font-bold text-slate-900">
                  Developer Integration Guide
                </h2>
                <p className="text-xs text-slate-500">
                  Plug RastaIQ road safety & transit friction scores directly
                  into your dispatch or fleet app.
                </p>
              </div>
            </div>

            <div className="inline-flex p-1 bg-slate-100 rounded-lg border border-slate-200 self-start sm:self-auto shadow-2xs">
              <button
                type="button"
                onClick={() => setSnippetTab("fetch")}
                className={`px-3 py-1 rounded-md text-xs font-semibold transition-all cursor-pointer ${
                  snippetTab === "fetch"
                    ? "bg-white text-slate-900 shadow-xs"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                fetch()
              </button>
              <button
                type="button"
                onClick={() => setSnippetTab("curl")}
                className={`px-3 py-1 rounded-md text-xs font-semibold transition-all cursor-pointer ${
                  snippetTab === "curl"
                    ? "bg-white text-slate-900 shadow-xs"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                cURL
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {/* Code Snippet */}
            <div className="bg-slate-900 text-slate-100 rounded-xl border border-slate-800 overflow-hidden shadow-sm">
              <div className="px-3.5 py-2.5 border-b border-slate-800 flex items-center justify-between bg-slate-950/80">
                <span className="text-[11px] font-mono text-slate-400">
                  GET https://rastaiq.pk
                </span>
                <button
                  type="button"
                  onClick={() =>
                    handleCopySnippet(
                      snippetTab === "fetch" ? fetchSnippet : curlSnippet,
                    )
                  }
                  className="inline-flex items-center gap-1 text-[11px] font-semibold px-2 py-0.5 rounded bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 transition-colors cursor-pointer"
                >
                  {copiedSnippet ? (
                    <Check className="w-3 h-3 text-emerald-400" />
                  ) : (
                    <Copy className="w-3 h-3" />
                  )}
                  {copiedSnippet ? "Copied" : "Copy"}
                </button>
              </div>
              <pre className="p-4 text-[11px] md:text-xs font-mono text-emerald-300 overflow-x-auto leading-relaxed">
                {snippetTab === "fetch" ? fetchSnippet : curlSnippet}
              </pre>
            </div>

            {/* JSON Response Schema */}
            <div className="bg-slate-900 text-slate-100 rounded-xl border border-slate-800 overflow-hidden shadow-sm">
              <div className="px-3.5 py-2.5 border-b border-slate-800 flex items-center justify-between bg-slate-950/80">
                <span className="text-[11px] font-mono text-slate-400">
                  JSON Response Schema (200 OK)
                </span>
                <span className="text-[10px] font-semibold px-2 py-0.5 rounded bg-emerald-950 text-emerald-300 border border-emerald-800">
                  application/json
                </span>
              </div>
              <pre className="p-4 text-[11px] md:text-xs font-mono text-cyan-300 overflow-x-auto leading-relaxed">
                {responseSchema}
              </pre>
            </div>
          </div>
        </div>

        {/* Live Road Risk Table */}
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
          <div className="p-5 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <TableIcon className="w-5 h-5 text-blue-600" />
              <h2 className="text-base font-bold text-slate-900">
                Live Road Risk Table
              </h2>
            </div>
            <span className="inline-flex items-center gap-1.5 text-xs text-blue-700 bg-blue-50 border border-blue-200 px-3 py-1 rounded-full shadow-2xs font-semibold">
              <Sparkles className="w-3.5 h-3.5 text-blue-600" />
              Gemini-Refined Scores ({roads.length} corridors)
            </span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50 text-[11px] uppercase tracking-wider text-slate-500 border-b border-slate-200">
                  <th className="py-3 px-4 font-semibold">Corridor</th>
                  <th className="py-3 px-4 font-semibold">Safety Score</th>
                  <th className="py-3 px-4 font-semibold">Friction Score</th>
                  <th className="py-3 px-4 font-semibold">Lighting</th>
                  <th className="py-3 px-4 font-semibold">Status</th>
                  <th className="py-3 px-4 font-semibold">Active Hazard</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 text-xs">
                {roads.map((road) => {
                  const isProbation = road.status === "Probation";
                  return (
                    <tr
                      key={road.id}
                      className="hover:bg-slate-50/80 transition-colors"
                    >
                      <td className="py-3.5 px-4">
                        <div className="font-bold text-slate-900">
                          {road.name}
                        </div>
                        <div className="text-[11px] text-slate-500">
                          {road.area}
                        </div>
                      </td>

                      <td className="py-3.5 px-4">
                        <div className="flex items-center gap-2">
                          <span
                            className={`font-black w-8 ${getScoreColor(road.safetyScore)}`}
                          >
                            {road.safetyScore}
                          </span>
                          <div className="w-16 h-1.5 bg-slate-100 rounded-full overflow-hidden border border-slate-200">
                            <div
                              className={`h-full rounded-full ${getBarColor(road.safetyScore)}`}
                              style={{
                                width: `${Math.max(0, Math.min(100, road.safetyScore))}%`,
                              }}
                            />
                          </div>
                        </div>
                      </td>

                      <td className="py-3.5 px-4">
                        <div className="flex items-center gap-2">
                          <span
                            className={`font-black w-8 ${getScoreColor(road.frictionScore, true)}`}
                          >
                            {road.frictionScore}
                          </span>
                          <div className="w-16 h-1.5 bg-slate-100 rounded-full overflow-hidden border border-slate-200">
                            <div
                              className={`h-full rounded-full ${getBarColor(road.frictionScore, true)}`}
                              style={{
                                width: `${Math.max(0, Math.min(100, road.frictionScore))}%`,
                              }}
                            />
                          </div>
                        </div>
                      </td>

                      <td className="py-3.5 px-4">
                        {road.lit ? (
                          <span className="inline-flex items-center gap-1 text-emerald-700 font-semibold">
                            <Sun className="w-3.5 h-3.5 text-amber-500" /> Lit
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 text-rose-700 font-semibold">
                            <Moon className="w-3.5 h-3.5 text-slate-400" /> Dark
                          </span>
                        )}
                      </td>

                      <td className="py-3.5 px-4">
                        <span
                          className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold whitespace-nowrap shadow-2xs ${
                            isProbation
                              ? "bg-purple-50 text-purple-800 border border-purple-200"
                              : road.safetyScore >= 70
                                ? "bg-emerald-50 text-emerald-800 border border-emerald-200"
                                : road.safetyScore >= 45
                                  ? "bg-amber-50 text-amber-800 border border-amber-200"
                                  : "bg-rose-50 text-rose-800 border border-rose-200"
                          }`}
                        >
                          {isProbation ? (
                            <ShieldAlert className="w-3 h-3 text-purple-600" />
                          ) : road.safetyScore >= 70 ? (
                            <ShieldCheck className="w-3 h-3 text-emerald-600" />
                          ) : (
                            <AlertTriangle className="w-3 h-3 text-amber-600" />
                          )}
                          {road.status}
                        </span>
                      </td>

                      <td className="py-3.5 px-4 text-slate-600 max-w-xs">
                        {road.hazard || "No major hazards"}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
      </div>
    </div>
  );
}
