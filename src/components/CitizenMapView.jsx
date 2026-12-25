import React, { useState, useEffect } from "react";
import {
  MapContainer,
  TileLayer,
  Polyline,
  CircleMarker,
  Popup,
  Tooltip,
  useMap,
} from "react-leaflet";
import "leaflet/dist/leaflet.css";
import {
  ShieldAlert,
  ShieldCheck,
  AlertTriangle,
  Sun,
  Moon,
  MapPin,
  Sparkles,
  Send,
  RefreshCw,
  Database,
  CheckCircle2,
  AlertCircle,
  ArrowRight,
  Download,
  Radio,
  Sliders,
  Award,
} from "lucide-react";

import { INITIAL_ROADS } from "../data/karachiRoads.js";
import { analyzeRoadReportWithGemini } from "../services/geminiEngine.js";
import logoFavicon from "../assets/logo-favicon.jpg";

// Helper component to auto-pan the map view to a selected road center
function MapFlyTo({ center }) {
  const map = useMap();
  useEffect(() => {
    if (center && Array.isArray(center) && center.length === 2) {
      map.flyTo(center, 13, { duration: 1.2 });
    }
  }, [center, map]);
  return null;
}

/**
 * CitizenMapView component
 * Modern dark-themed dashboard combining interactive Leaflet OpenStreetMap of Karachi
 * with live Gemini AI hazard reporting, Anti-Poisoning simulator, and Offline caching.
 */
export default function CitizenMapView({ roads: propsRoads, onRoadSelect }) {
  const [roadsList, setRoadsList] = useState(propsRoads || INITIAL_ROADS);
  const [selectedRoad, setSelectedRoad] = useState(roadsList[0] || null);
  const [reportText, setReportText] = useState("");
  const [userTrustScore, setUserTrustScore] = useState(94); // Default: Verified Rider (94/100)
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [isOfflineCached, setIsOfflineCached] = useState(false);
  const [cacheSize, setCacheSize] = useState("1.4 MB");
  const [toastMessage, setToastMessage] = useState(null);

  // Sync external props update if passed
  // Sync external props update if passed
  useEffect(() => {
    if (propsRoads && propsRoads.length > 0) {
      setRoadsList(propsRoads);
    }
  }, [propsRoads]);

  // Check initial offline cache status
  useEffect(() => {
    const cachedData = localStorage.getItem("rastaiq_offline_corridor");
    if (cachedData) {
      setIsOfflineCached(true);
      const sizeKb = (new Blob([cachedData]).size / 1024).toFixed(1);
      setCacheSize(`${sizeKb} KB`);
    }
  }, []);

  // Handle clicking a road segment
  const handleRoadClick = (road) => {
    setSelectedRoad(road);
    if (onRoadSelect) {
      onRoadSelect(road);
    }
  };

  // Quick fill demo report pills
  const handleQuickFill = (text) => {
    setReportText(text);
  };

  // Submit report to Gemini AI
  const handleAnalyzeReport = async (e) => {
    if (e) e.preventDefault();
    if (!reportText.trim()) return;

    setIsAnalyzing(true);
    setToastMessage(null);

    try {
      const result = await analyzeRoadReportWithGemini(
        reportText,
        userTrustScore,
        roadsList,
      );
      // setLastAnalysis(result); // Removing unused state

      // Find matched road and update map state
      const targetId =
        result.matched_road_id || (roadsList[0] ? roadsList[0].id : null);

      const updatedRoads = roadsList.map((road) => {
        if (road.id === targetId) {
          if (!result.verified) {
            // Anti-poisoning safeguard activated: Low trust user report placed in Probation
            return {
              ...road,
              status: "Probation",
              hazard: `[Probation - Unverified Report] ${result.hazard_summary}`,
              ai_reasoning: result.ai_reasoning,
              verifiedReports: road.verifiedReports,
            };
          } else {
            // High trust verified report applied directly
            return {
              ...road,
              safetyScore: result.safetyScore,
              frictionScore: result.frictionScore,
              status: result.status,
              hazard: result.hazard_summary,
              ai_reasoning: result.ai_reasoning,
              verifiedReports: (road.verifiedReports || 0) + 1,
            };
          }
        }
        return road;
      });

      setRoadsList(updatedRoads);

      const matched = updatedRoads.find((r) => r.id === targetId);
      if (matched) {
        setSelectedRoad(matched);
      }

      if (!result.verified) {
        setToastMessage({
          type: "warning",
          title: "Anti-Poisoning Triggered (Probation)",
          text: `Trust Score (${userTrustScore}/100) is below 50. Report flagged as Probation to prevent score poisoning.`,
        });
      } else {
        setToastMessage({
          type: "success",
          title: "Report Applied Live",
          text: `Corridor "${matched?.name || "Target Road"}" updated with Safety Score ${result.safetyScore} and status "${result.status}".`,
        });
      }

      setReportText("");
    } catch (err) {
      console.error("Report processing error:", err);
      setToastMessage({
        type: "error",
        title: "Processing Failed",
        text: "Could not process report. Please try again.",
      });
    } finally {
      setIsAnalyzing(false);
    }
  };

  // Offline caching action
  const handleCacheCorridor = () => {
    const payload = {
      corridor: "Naya Nazimabad – University Road",
      roads: roadsList,
      savedAt: new Date().toISOString(),
    };
    const jsonStr = JSON.stringify(payload);
    localStorage.setItem("rastaiq_offline_corridor", jsonStr);
    setIsOfflineCached(true);
    const sizeKb = (new Blob([jsonStr]).size / 1024).toFixed(1);
    setCacheSize(`${sizeKb} KB (1.4 MB tiles preset)`);

    setToastMessage({
      type: "success",
      title: "Corridor Cached",
      text: "Naya Nazimabad–University Rd corridor saved for offline navigation.",
    });
  };

  // Helper to color code polyline based on safety score and probation status
  const getRoadColor = (road) => {
    if (road.status === "Probation") return "#a855f7"; // Purple for Probation
    if (road.safetyScore >= 70) return "#10b981"; // Green
    if (road.safetyScore >= 45) return "#f59e0b"; // Amber
    return "#ef4444"; // Red
  };

  // Calculate midpoint coordinate for placing interactive map markers
  const getRoadMidpoint = (coords) => {
    if (!coords || coords.length === 0) return [24.918, 67.0971];
    const midIdx = Math.floor(coords.length / 2);
    return coords[midIdx];
  };

  return (
    <div className="flex flex-col lg:flex-row h-full w-full bg-slate-50 text-slate-900 font-sans overflow-hidden">
      {/* ---------------- MAIN LEFT PANEL: INTERACTIVE MAP ---------------- */}
      <div className="relative flex-1 h-[60vh] lg:h-full w-full bg-slate-100 flex flex-col">
        {/* Top Floating Dashboard Bar */}
        <div className="absolute top-4 left-4 right-4 z-1000 flex flex-wrap items-center justify-between gap-2 p-3 bg-white/95 backdrop-blur-md rounded-xl border border-slate-200/80 shadow-md">
          <div className="flex items-center gap-3">
            <div className="p-1 bg-white rounded-lg border border-slate-200 shadow-2xs shrink-0">
              <img
                src={logoFavicon}
                alt="RastaIQ"
                className="w-7 h-7 object-contain"
              />
            </div>
            <div>
              <h1 className="font-bold text-sm md:text-base text-slate-900 tracking-tight flex items-center gap-2">
                RastaIQ{" "}
                <span className="text-xs px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-800 border border-emerald-200 font-medium shadow-2xs">
                  Karachi Live
                </span>
              </h1>
              <p className="text-xs text-slate-500 hidden sm:block">
                Real-time Mobility, Transit Friction & Hazard Intelligence
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 text-xs">
            <span className="flex items-center gap-1 px-2.5 py-1 rounded-md bg-slate-100 text-slate-700 border border-slate-200 shadow-2xs">
              <Radio className="w-3.5 h-3.5 text-blue-600 animate-pulse" />
              {roadsList.length} Corridors Active
            </span>
            {isOfflineCached && (
              <span className="flex items-center gap-1 px-2.5 py-1 rounded-md bg-emerald-50 text-emerald-800 border border-emerald-200 font-semibold shadow-2xs">
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                Cached Offline ({cacheSize})
              </span>
            )}
          </div>
        </div>

        {/* Leaflet OpenStreetMap Container */}
        <div className="w-full h-full relative z-0">
          <MapContainer
            center={[24.918, 67.0971]}
            zoom={12}
            scrollWheelZoom={true}
            className="w-full h-full dark-map-container"
            style={{ height: "100%", width: "100%", background: "#f8fafc" }}
          >
            <TileLayer
              attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
              url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
            />

            {selectedRoad && (
              <MapFlyTo center={getRoadMidpoint(selectedRoad.coords)} />
            )}

            {/* Render Road Segments as Polylines */}
            {roadsList.map((road) => {
              const isSelected = selectedRoad?.id === road.id;
              const polyColor = getRoadColor(road);
              const isProbation = road.status === "Probation";

              return (
                <React.Fragment key={road.id}>
                  <Polyline
                    positions={road.coords}
                    pathOptions={{
                      color: polyColor,
                      weight: isSelected ? 11 : 7,
                      opacity: isSelected ? 1.0 : 0.85,
                      dashArray: isProbation ? "8, 8" : null,
                    }}
                    eventHandlers={{
                      click: () => handleRoadClick(road),
                    }}
                  >
                    <Tooltip sticky direction="top" opacity={0.95}>
                      <div className="text-xs font-sans p-1">
                        <div className="font-bold text-slate-900">
                          {road.name}
                        </div>
                        <div className="text-slate-600">
                          Safety: {road.safetyScore}/100 | Friction:{" "}
                          {road.frictionScore}/100
                        </div>
                        <div className="text-slate-500 italic">
                          {road.status}
                        </div>
                      </div>
                    </Tooltip>
                  </Polyline>

                  {/* Midpoint CircleMarker for easy touch interaction */}
                  <CircleMarker
                    center={getRoadMidpoint(road.coords)}
                    radius={isSelected ? 9 : 6}
                    pathOptions={{
                      color: "#ffffff",
                      fillColor: polyColor,
                      fillOpacity: 1,
                      weight: isSelected ? 3 : 2,
                    }}
                    eventHandlers={{
                      click: () => handleRoadClick(road),
                    }}
                  >
                    <Popup>
                      <div className="text-xs font-sans">
                        <h4 className="font-bold text-gray-900">{road.name}</h4>
                        <p className="text-gray-600">{road.area}</p>
                        <p className="mt-1 font-semibold text-emerald-700">
                          Safety Score: {road.safetyScore}/100
                        </p>
                      </div>
                    </Popup>
                  </CircleMarker>
                </React.Fragment>
              );
            })}
          </MapContainer>
        </div>

        {/* Floating Selected Road Info Card (Overlay on Bottom Left) */}
        {selectedRoad && (
          <div className="absolute bottom-4 left-4 right-4 lg:right-auto lg:max-w-md z-1000 p-4 bg-white/95 backdrop-blur-md rounded-xl border border-slate-200 shadow-xl transition-all">
            <div className="flex items-start justify-between gap-2 border-b border-slate-200 pb-3 mb-3">
              <div>
                <span className="text-[10px] font-semibold tracking-wider text-blue-600 uppercase bg-blue-50 border border-blue-200 px-2 py-0.5 rounded-full shadow-2xs">
                  Selected Corridor
                </span>
                <h2 className="font-bold text-base md:text-lg text-slate-900 mt-1">
                  {selectedRoad.name}
                </h2>
                <p className="text-xs text-slate-500 flex items-center gap-1">
                  <MapPin className="w-3.5 h-3.5 text-slate-400" />{" "}
                  {selectedRoad.area}
                </p>
              </div>

              <div
                className={`px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 ${
                  selectedRoad.status === "Probation"
                    ? "bg-purple-50 text-purple-800 border border-purple-200"
                    : selectedRoad.safetyScore >= 70
                      ? "bg-emerald-50 text-emerald-800 border border-emerald-200"
                      : selectedRoad.safetyScore >= 45
                        ? "bg-amber-50 text-amber-800 border border-amber-200"
                        : "bg-rose-50 text-rose-800 border border-rose-200"
                }`}
              >
                {selectedRoad.status === "Probation" ? (
                  <ShieldAlert className="w-4 h-4 text-purple-600" />
                ) : selectedRoad.safetyScore >= 70 ? (
                  <ShieldCheck className="w-4 h-4 text-emerald-600" />
                ) : (
                  <AlertTriangle className="w-4 h-4 text-amber-600" />
                )}
                {selectedRoad.status}
              </div>
            </div>

            {/* Scores & Lighting Row */}
            <div className="grid grid-cols-3 gap-2 mb-3">
              {/* Safety Score Meter */}
              <div className="p-2.5 rounded-lg bg-slate-50 border border-slate-200 text-center shadow-2xs">
                <span className="text-[10px] text-slate-500 uppercase font-semibold">
                  Safety Score
                </span>
                <div
                  className={`text-lg font-black mt-0.5 ${
                    selectedRoad.safetyScore >= 70
                      ? "text-emerald-600"
                      : selectedRoad.safetyScore >= 45
                        ? "text-amber-600"
                        : "text-rose-600"
                  }`}
                >
                  {selectedRoad.safetyScore}
                  <span className="text-xs text-slate-400 font-normal">
                    /100
                  </span>
                </div>
              </div>

              {/* Transit Friction Meter */}
              <div className="p-2.5 rounded-lg bg-slate-50 border border-slate-200 text-center shadow-2xs">
                <span className="text-[10px] text-slate-500 uppercase font-semibold">
                  Friction Score
                </span>
                <div
                  className={`text-lg font-black mt-0.5 ${
                    selectedRoad.frictionScore >= 70
                      ? "text-rose-600"
                      : selectedRoad.frictionScore >= 45
                        ? "text-amber-600"
                        : "text-emerald-600"
                  }`}
                >
                  {selectedRoad.frictionScore}
                  <span className="text-xs text-slate-400 font-normal">
                    /100
                  </span>
                </div>
              </div>

              {/* Street Lighting Status */}
              <div className="p-2.5 rounded-lg bg-slate-50 border border-slate-200 text-center flex flex-col items-center justify-center shadow-2xs">
                <span className="text-[10px] text-slate-500 uppercase font-semibold">
                  Street Lighting
                </span>
                <div className="flex items-center gap-1 mt-1 text-xs font-semibold">
                  {selectedRoad.lit ? (
                    <span className="text-emerald-700 flex items-center gap-1">
                      <Sun className="w-3.5 h-3.5 text-amber-500" /> Fully Lit
                    </span>
                  ) : (
                    <span className="text-rose-600 flex items-center gap-1">
                      <Moon className="w-3.5 h-3.5 text-slate-400" /> Dark / No
                      Lights
                    </span>
                  )}
                </div>
              </div>
            </div>

            {/* Current Hazard & Gemini Reasoning */}
            <div className="space-y-2 text-xs">
              <div className="p-2.5 rounded-lg bg-slate-50 border border-slate-200">
                <span className="text-[10px] font-semibold text-slate-500 uppercase flex items-center gap-1 mb-0.5">
                  <AlertTriangle className="w-3 h-3 text-amber-600" /> Active
                  Hazard Report
                </span>
                <p className="text-slate-800">
                  {selectedRoad.hazard || "No reported hazards currently."}
                </p>
              </div>

              {selectedRoad.ai_reasoning && (
                <div className="p-2.5 rounded-lg bg-blue-50/70 border border-blue-200">
                  <span className="text-[10px] font-semibold text-blue-700 uppercase flex items-center gap-1 mb-0.5">
                    <Sparkles className="w-3 h-3 text-blue-600" /> Gemini AI
                    Reasoning
                  </span>
                  <p className="text-blue-900 italic">
                    {selectedRoad.ai_reasoning}
                  </p>
                </div>
              )}
            </div>
          </div>
        )}
      </div>

      {/* ---------------- RIGHT SIDEBAR: CITIZEN & RIDER TOOLS ---------------- */}
      <div className="w-full lg:w-100 h-full bg-white border-t lg:border-t-0 lg:border-l border-slate-200 flex flex-col overflow-y-auto shadow-sm">
        {/* Sidebar Header */}
        <div className="p-4 border-b border-slate-200 bg-white/90 backdrop-blur-md">
          <div className="flex items-center gap-2">
            <Sparkles className="w-5 h-5 text-blue-600" />
            <h2 className="font-bold text-base text-slate-900">
              Citizen & Rider AI Tools
            </h2>
          </div>
          <p className="text-xs text-slate-500 mt-0.5">
            Report hazards, test anti-poisoning safeguards, or cache maps
          </p>
        </div>

        <div className="p-4 space-y-5 flex-1">
          {/* Toast / Status Alert Banner */}
          {toastMessage && (
            <div
              className={`p-3 rounded-xl border text-xs flex items-start gap-2.5 shadow-2xs ${
                toastMessage.type === "warning"
                  ? "bg-purple-50 border-purple-200 text-purple-900"
                  : toastMessage.type === "error"
                    ? "bg-rose-50 border-rose-200 text-rose-900"
                    : "bg-emerald-50 border-emerald-200 text-emerald-900"
              }`}
            >
              {toastMessage.type === "warning" ? (
                <ShieldAlert className="w-4 h-4 text-purple-600 shrink-0 mt-0.5" />
              ) : toastMessage.type === "error" ? (
                <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
              ) : (
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
              )}
              <div>
                <div className="font-bold">{toastMessage.title}</div>
                <div className="text-slate-700 mt-0.5">{toastMessage.text}</div>
              </div>
            </div>
          )}

          {/* TOOL 1: ANTI-POISONING SIMULATOR TOGGLE */}
          <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-3 shadow-2xs">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Sliders className="w-4 h-4 text-blue-600" />
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-700">
                  Anti-Poisoning Simulator
                </h3>
              </div>
              <span
                className={`text-xs px-2.5 py-0.5 rounded-full font-bold ${
                  userTrustScore >= 50
                    ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                    : "bg-purple-50 text-purple-700 border border-purple-200"
                }`}
              >
                {userTrustScore >= 50
                  ? "Verified Rider"
                  : "Unverified / Probation"}
              </span>
            </div>

            <p className="text-xs text-slate-600 leading-relaxed">
              Switch trust scores to demonstrate how low-trust or spam reports
              are safely funneled into{" "}
              <strong className="text-purple-700">Probation</strong> instead of
              poisoning global safety metrics.
            </p>

            <div className="grid grid-cols-2 gap-2 pt-1">
              <button
                type="button"
                onClick={() => setUserTrustScore(94)}
                className={`p-2.5 rounded-lg border text-xs font-semibold flex flex-col items-center justify-center gap-1 transition-all cursor-pointer ${
                  userTrustScore === 94
                    ? "bg-emerald-50 border-emerald-300 text-emerald-900 shadow-xs"
                    : "bg-white border-slate-200 text-slate-600 hover:text-slate-900 hover:border-slate-300"
                }`}
              >
                <div className="flex items-center gap-1">
                  <Award className="w-4 h-4 text-emerald-600" />
                  <span>94 / 100</span>
                </div>
                <span className="text-[10px] text-slate-500 font-normal">
                  Verified Citizen Rider
                </span>
              </button>

              <button
                type="button"
                onClick={() => setUserTrustScore(25)}
                className={`p-2.5 rounded-lg border text-xs font-semibold flex flex-col items-center justify-center gap-1 transition-all cursor-pointer ${
                  userTrustScore === 25
                    ? "bg-purple-50 border-purple-300 text-purple-900 shadow-xs"
                    : "bg-white border-slate-200 text-slate-600 hover:text-slate-900 hover:border-slate-300"
                }`}
              >
                <div className="flex items-center gap-1">
                  <ShieldAlert className="w-4 h-4 text-purple-600" />
                  <span>25 / 100</span>
                </div>
                <span className="text-[10px] text-slate-500 font-normal">
                  New / Unverified Account
                </span>
              </button>
            </div>
          </div>

          {/* TOOL 2: LIVE GEMINI HAZARD REPORTER */}
          <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-3 shadow-2xs">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-blue-600" />
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-700">
                  Gemini Hazard Reporter
                </h3>
              </div>
              <span className="text-[10px] px-2 py-0.5 rounded bg-slate-200 text-slate-700 font-mono">
                gemini-2.5-flash
              </span>
            </div>

            <p className="text-xs text-slate-600">
              Type traffic, lighting, or hazard reports in{" "}
              <strong>English, Urdu, or Roman Urdu</strong>:
            </p>

            {/* Quick Fill Demo Pills */}
            <div className="space-y-1.5">
              <span className="text-[10px] font-semibold uppercase text-slate-400 tracking-wider">
                Quick Fill Demo Scenarios:
              </span>
              <div className="flex flex-col gap-1.5">
                <button
                  type="button"
                  onClick={() =>
                    handleQuickFill("NIPA par barish ka paani khara hai")
                  }
                  className="text-left text-xs p-2 rounded-lg bg-white hover:bg-slate-100 border border-slate-200 text-emerald-800 transition-all flex items-center justify-between group shadow-2xs cursor-pointer"
                >
                  <span>"NIPA par barish ka paani khara hai"</span>
                  <ArrowRight className="w-3 h-3 text-slate-400 group-hover:text-emerald-600 transition-colors" />
                </button>
                <button
                  type="button"
                  onClick={() =>
                    handleQuickFill(
                      "Isphahani road par street lights band hain",
                    )
                  }
                  className="text-left text-xs p-2 rounded-lg bg-white hover:bg-slate-100 border border-slate-200 text-amber-800 transition-all flex items-center justify-between group shadow-2xs cursor-pointer"
                >
                  <span>"Isphahani road par street lights band hain"</span>
                  <ArrowRight className="w-3 h-3 text-slate-400 group-hover:text-amber-600 transition-colors" />
                </button>
              </div>
            </div>

            {/* Form */}
            <form onSubmit={handleAnalyzeReport} className="space-y-3 pt-1">
              <textarea
                value={reportText}
                onChange={(e) => setReportText(e.target.value)}
                placeholder="Write your report (e.g. Saddar Capri cinema ke pass bohot shadeed rush jam hai...)"
                rows={3}
                className="w-full p-3 bg-white border border-slate-300 rounded-lg text-xs text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600 transition-all shadow-2xs resize-none"
              />

              <button
                type="submit"
                disabled={isAnalyzing || !reportText.trim()}
                className="w-full py-2.5 px-4 bg-blue-600 hover:bg-blue-500 disabled:bg-slate-200 disabled:text-slate-400 text-white font-bold text-xs rounded-lg shadow-sm shadow-blue-600/20 flex items-center justify-center gap-2 transition-all cursor-pointer"
              >
                {isAnalyzing ? (
                  <>
                    <RefreshCw className="w-4 h-4 animate-spin text-white" />
                    <span>Gemini AI Analyzing Report...</span>
                  </>
                ) : (
                  <>
                    <Send className="w-4 h-4" />
                    <span>Submit & Analyze Report Live</span>
                  </>
                )}
              </button>
            </form>
          </div>

          {/* TOOL 3: OFFLINE CORRIDOR CACHE BUTTON */}
          <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-3 shadow-2xs">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Database className="w-4 h-4 text-blue-600" />
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-700">
                  Offline Navigation Cache
                </h3>
              </div>
              {isOfflineCached ? (
                <span className="text-[10px] px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 font-semibold">
                  Cached ({cacheSize})
                </span>
              ) : (
                <span className="text-[10px] px-2 py-0.5 rounded bg-slate-200 text-slate-600">
                  Not Cached
                </span>
              )}
            </div>

            <p className="text-xs text-slate-600">
              Save key Karachi corridors to local device storage to maintain
              routing intelligence during cellular outages or low connectivity.
            </p>

            <button
              type="button"
              onClick={handleCacheCorridor}
              className="w-full py-2.5 px-4 bg-white hover:bg-slate-100 border border-slate-300 text-slate-700 hover:text-slate-900 text-xs font-semibold rounded-lg flex items-center justify-center gap-2 transition-all shadow-2xs cursor-pointer"
            >
              <Download className="w-4 h-4 text-blue-600" />
              <span>Cache Naya Nazimabad–University Rd Corridor</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
