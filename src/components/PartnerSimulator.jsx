import React, { useState, useEffect } from "react";
import {
  Bike,
  KeyRound,
  MapPin,
  Send,
  AlertTriangle,
  ShieldCheck,
  ShieldAlert,
  Terminal,
  RefreshCw,
  CheckCircle2,
  Navigation,
  Copy,
  Check,
} from "lucide-react";
import { INITIAL_ROADS } from "../data/karachiRoads.js";

/**
 * PartnerSimulator component
 * Mock external delivery rider dispatch interface ("QuickDrop Karachi — Partner Integration Demo").
 * Pulls live scores from the roads prop so hazards reported on the Citizen Map immediately reflect here.
 */
export default function PartnerSimulator({
  roads = INITIAL_ROADS,
  defaultApiKey = "riq_live_kHI9x82mNqP4vL7sR1wT3zY6",
}) {
  const [apiKey, setApiKey] = useState(defaultApiKey);
  const [selectedRoadId, setSelectedRoadId] = useState(roads[0]?.id || "");
  const [isLoading, setIsLoading] = useState(false);
  const [responsePayload, setResponsePayload] = useState(null);
  const [alertInfo, setAlertInfo] = useState(null);
  const [copiedJson, setCopiedJson] = useState(false);

  // Sync apiKey if parent passes a newly generated key from CompanyConsole
  useEffect(() => {
    if (defaultApiKey) {
      setApiKey(defaultApiKey);
    }
  }, [defaultApiKey]);

  // Keep selectedRoadId valid if roads change
  useEffect(() => {
    if (!roads.some((r) => r.id === selectedRoadId) && roads.length > 0) {
      setSelectedRoadId(roads[0].id);
    }
  }, [roads, selectedRoadId]);

  const buildSmartAlert = (road) => {
    if (!road) return null;

    const reasons = [];
    if (road.frictionScore >= 70) reasons.push("High Friction");
    if (!road.lit) reasons.push("Low Lighting");
    if (road.safetyScore < 45) reasons.push("Critical Hazard Risk");
    if (road.status === "Probation")
      reasons.push("Unverified Probation Report");

    if (road.status === "Probation") {
      return {
        level: "probation",
        title: "Caution: Report Under Probation",
        message:
          "Low-trust report pending verification. Proceed with caution; global safety score protected.",
      };
    }

    if (
      road.safetyScore < 45 ||
      road.frictionScore >= 75 ||
      (!road.lit && road.safetyScore < 70)
    ) {
      return {
        level: "danger",
        title: `Reroute Recommended: ${reasons.length > 0 ? reasons.join(" / ") : "Elevated Risk"}`,
        message: `Avoid ${road.name} if possible. Active hazard: ${road.hazard || "Check local conditions"}.`,
      };
    }

    if (road.safetyScore < 70 || road.frictionScore >= 50 || !road.lit) {
      return {
        level: "warning",
        title: `Moderate Caution: ${reasons.length > 0 ? reasons.join(" / ") : "Traffic Slowdown"}`,
        message: `Rider advised to maintain reduced speed on ${road.name}. ${road.hazard || ""}`,
      };
    }

    return {
      level: "safe",
      title: "Route Clear: Safe for Dispatch",
      message: `${road.name} shows strong safety (${road.safetyScore}/100) and manageable transit friction (${road.frictionScore}/100).`,
    };
  };

  const handleFetchScore = () => {
    setIsLoading(true);
    setCopiedJson(false);

    // Simulate network latency while reading live road state from props
    setTimeout(() => {
      const road = roads.find((r) => r.id === selectedRoadId) || roads[0];
      const smartAlert = buildSmartAlert(road);
      const isSaylaniKey = apiKey.includes("saylani");

      const payload = {
        status: 200,
        endpoint: `GET /v1/score?corridor=${encodeURIComponent(road?.id || "")}`,
        authenticated: apiKey.trim().startsWith("riq_live_"),
        tier: isSaylaniKey ? "civic_subsidized_free" : "commercial_fleet",
        timestamp: new Date().toISOString(),
        corridor: road
          ? {
              id: road.id,
              name: road.name,
              area: road.area,
              safetyScore: road.safetyScore,
              frictionScore: road.frictionScore,
              streetLighting: road.lit ? "operational" : "dark_or_offline",
              status: road.status,
              hazard: road.hazard,
              verifiedReports: road.verifiedReports,
              ai_reasoning:
                road.ai_reasoning || "Baseline corridor telemetry active.",
            }
          : null,
        dispatchRecommendation: smartAlert
          ? {
              action:
                smartAlert.level === "danger"
                  ? "REROUTE"
                  : smartAlert.level === "warning" ||
                      smartAlert.level === "probation"
                    ? "CAUTION"
                    : "PROCEED",
              summary: smartAlert.title,
            }
          : null,
      };

      setResponsePayload(payload);
      setAlertInfo(smartAlert);
      setIsLoading(false);
    }, 350);
  };

  const handleCopyJson = async () => {
    if (!responsePayload) return;
    try {
      await navigator.clipboard.writeText(
        JSON.stringify(responsePayload, null, 2),
      );
      setCopiedJson(true);
      setTimeout(() => setCopiedJson(false), 2000);
    } catch {
      setCopiedJson(true);
      setTimeout(() => setCopiedJson(false), 2000);
    }
  };

  const selectedRoad = roads.find((r) => r.id === selectedRoadId) || roads[0];

  return (
    <div className="min-h-screen w-full bg-slate-50 text-slate-900 p-4 md:p-6 overflow-y-auto font-sans">
      <div className="max-w-4xl mx-auto space-y-6">
        {/* Header */}
        <div className="p-5 bg-white rounded-2xl border border-slate-200 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="p-3 rounded-xl bg-amber-50 text-amber-700 border border-amber-200 shadow-2xs">
              <Bike className="w-6 h-6" />
            </div>
            <div>
              <h1 className="text-lg md:text-xl font-bold text-slate-900 tracking-tight">
                QuickDrop Karachi — Partner Integration Demo
              </h1>
              <p className="text-xs md:text-sm text-slate-500">
                External delivery rider dispatch simulator consuming the live
                RastaIQ scoring API.
              </p>
            </div>
          </div>

          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-800 border border-emerald-200 shadow-2xs self-start sm:self-auto">
            <span className="w-2 h-2 rounded-full bg-emerald-600 animate-pulse" />
            Live Sync Enabled
          </span>
        </div>

        {/* Request Configuration Card */}
        <div className="p-5 bg-white rounded-2xl border border-slate-200 shadow-sm space-y-4">
          <div className="flex items-center gap-2 border-b border-slate-200 pb-3">
            <Navigation className="w-4 h-4 text-blue-600" />
            <h2 className="text-sm font-bold uppercase tracking-wider text-slate-700">
              Dispatch Route Query
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* API Key Input */}
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-slate-700 flex items-center gap-1.5">
                <KeyRound className="w-3.5 h-3.5 text-blue-600" />
                RastaIQ API Key
              </label>
              <input
                type="text"
                value={apiKey}
                onChange={(e) => setApiKey(e.target.value)}
                placeholder="Paste riq_live_... key from Company Console"
                className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-xs font-mono text-blue-700 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600 transition-all shadow-2xs"
              />
            </div>

            {/* Corridor Dropdown */}
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-slate-700 flex items-center gap-1.5">
                <MapPin className="w-3.5 h-3.5 text-amber-600" />
                Karachi Corridor
              </label>
              <select
                value={selectedRoadId}
                onChange={(e) => setSelectedRoadId(e.target.value)}
                className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600 transition-all shadow-2xs cursor-pointer"
              >
                {roads.map((road) => (
                  <option key={road.id} value={road.id}>
                    {road.name} — {road.status} (Safety {road.safetyScore})
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Fetch Button */}
          <button
            type="button"
            onClick={handleFetchScore}
            disabled={isLoading || !selectedRoad}
            className="w-full py-3 px-4 bg-blue-600 hover:bg-blue-500 disabled:bg-slate-200 disabled:text-slate-400 text-white font-bold text-xs md:text-sm rounded-xl shadow-sm shadow-blue-600/20 flex items-center justify-center gap-2 transition-all cursor-pointer"
          >
            {isLoading ? (
              <>
                <RefreshCw className="w-4 h-4 animate-spin" />
                <span>Querying RastaIQ API...</span>
              </>
            ) : (
              <>
                <Send className="w-4 h-4" />
                <span>Fetch RastaIQ Route Score (GET /v1/score)</span>
              </>
            )}
          </button>
        </div>

        {/* Smart Rider Alert Banner */}
        {alertInfo && (
          <div
            className={`p-4 rounded-2xl border flex items-start gap-3 shadow-sm ${
              alertInfo.level === "danger"
                ? "bg-rose-50 border-rose-200 text-rose-900"
                : alertInfo.level === "probation"
                  ? "bg-purple-50 border-purple-200 text-purple-900"
                  : alertInfo.level === "warning"
                    ? "bg-amber-50 border-amber-200 text-amber-900"
                    : "bg-emerald-50 border-emerald-200 text-emerald-900"
            }`}
          >
            <div className="shrink-0 mt-0.5">
              {alertInfo.level === "danger" ? (
                <AlertTriangle className="w-5 h-5 text-rose-600" />
              ) : alertInfo.level === "probation" ? (
                <ShieldAlert className="w-5 h-5 text-purple-600" />
              ) : alertInfo.level === "warning" ? (
                <AlertTriangle className="w-5 h-5 text-amber-600" />
              ) : (
                <ShieldCheck className="w-5 h-5 text-emerald-600" />
              )}
            </div>
            <div>
              <h3 className="text-sm font-bold">{alertInfo.title}</h3>
              <p className="text-xs opacity-90 mt-1">{alertInfo.message}</p>
            </div>
          </div>
        )}

        {/* Live JSON Response Viewer */}
        <div className="bg-slate-900 text-slate-100 rounded-2xl border border-slate-800 overflow-hidden shadow-sm">
          <div className="px-5 py-3.5 border-b border-slate-800 flex items-center justify-between bg-slate-950/80">
            <div className="flex items-center gap-2">
              <Terminal className="w-4 h-4 text-blue-400" />
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-300">
                API Response Payload
              </h3>
            </div>

            {responsePayload && (
              <div className="flex items-center gap-2">
                <span className="inline-flex items-center gap-1 text-[11px] font-mono text-emerald-300 bg-emerald-950 border border-emerald-800 px-2 py-0.5 rounded">
                  <CheckCircle2 className="w-3 h-3 text-emerald-400" /> 200 OK
                </span>
                <button
                  type="button"
                  onClick={handleCopyJson}
                  className="inline-flex items-center gap-1 text-[11px] font-semibold px-2.5 py-1 rounded bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 transition-colors cursor-pointer"
                >
                  {copiedJson ? (
                    <Check className="w-3 h-3 text-emerald-400" />
                  ) : (
                    <Copy className="w-3 h-3" />
                  )}
                  {copiedJson ? "Copied" : "Copy JSON"}
                </button>
              </div>
            )}
          </div>

          <div className="p-4 bg-slate-950">
            {responsePayload ? (
              <pre className="text-xs font-mono text-emerald-300 overflow-x-auto leading-relaxed">
                {JSON.stringify(responsePayload, null, 2)}
              </pre>
            ) : (
              <div className="py-10 text-center text-xs text-slate-500">
                Select a corridor and click{" "}
                <strong className="text-slate-300">
                  Fetch RastaIQ Route Score (GET /v1/score)
                </strong>{" "}
                to inspect live road intelligence.
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
