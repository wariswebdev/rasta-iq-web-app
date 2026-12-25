import { useEffect, useState } from "react";
import {
  User,
  Building2,
  LogOut,
  RefreshCw,
  Bike,
  LayoutDashboard,
  Settings,
  X,
} from "lucide-react";
import { supabase, isSupabaseConfigured } from "./lib/supabase.js";
import AuthScreen from "./components/AuthScreen.jsx";
import CitizenMapView from "./components/CitizenMapView.jsx";
import CompanyConsole from "./components/CompanyConsole.jsx";
import PartnerSimulator from "./components/PartnerSimulator.jsx";
import { INITIAL_ROADS } from "./data/karachiRoads.js";
import logoFavicon from "./assets/logo-favicon.jpg";

export default function App() {
  const [session, setSession] = useState(null);
  const [demoUser, setDemoUser] = useState(null);
  const [authLoading, setAuthLoading] = useState(isSupabaseConfigured);
  const [roads] = useState(INITIAL_ROADS);
  const [apiKey, setApiKey] = useState("riq_live_kHI9x82mNqP4vL7sR1wT3zY6");
  const [orgView, setOrgView] = useState("console"); // "console" | "simulator"
  const [showSettingsModal, setShowSettingsModal] = useState(false);

  useEffect(() => {
    if (!isSupabaseConfigured || !supabase) {
      return;
    }

    let isMounted = true;

    supabase.auth.getSession().then(({ data }) => {
      if (isMounted) {
        setSession(data?.session ?? null);
        setAuthLoading(false);
      }
    });

    const { data: authListener } = supabase.auth.onAuthStateChange(
      (_event, nextSession) => {
        if (isMounted) {
          setSession(nextSession ?? null);
          if (nextSession) {
            setDemoUser(null);
          }
          setAuthLoading(false);
        }
      },
    );

    return () => {
      isMounted = false;
      authListener?.subscription?.unsubscribe();
    };
  }, []);

  const handleAuthSuccess = ({ user, session: nextSession, isDemo }) => {
    if (isDemo) {
      setDemoUser(user);
      setSession(null);
    } else {
      setDemoUser(null);
      setSession(nextSession ?? (user ? { user } : null));
    }
    setOrgView("console");
  };

  const handleSignOut = async () => {
    if (demoUser) {
      setDemoUser(null);
    }
    if (isSupabaseConfigured && supabase && session) {
      await supabase.auth.signOut();
    }
    setSession(null);
  };

  if (authLoading) {
    return (
      <div className="h-screen w-screen bg-slate-50 text-slate-700 flex flex-col items-center justify-center gap-3 font-sans">
        <RefreshCw className="w-5 h-5 text-blue-600 animate-spin" />
        <p className="text-xs font-medium tracking-wide">
          Checking RastaIQ session...
        </p>
      </div>
    );
  }

  const activeUser = session?.user ?? demoUser;

  if (!activeUser) {
    return <AuthScreen onAuthSuccess={handleAuthSuccess} />;
  }

  const accountType = activeUser.user_metadata?.account_type ?? "individual";
  const orgName = activeUser.user_metadata?.org_name;
  const userEmail = activeUser.email ?? "user@rastaiq.pk";
  const isOrganization = accountType === "organization";

  return (
    <div className="h-screen w-screen flex flex-col bg-slate-50 text-slate-900 overflow-hidden font-sans">
      {/* Persistent Role-Aware Top Bar - B2B SaaS Light Mode */}
      <header className="shrink-0 h-14 px-4 bg-white border-b border-slate-200/80 shadow-[0_1px_2px_0_rgba(15,23,42,0.03)] flex items-center justify-between gap-3 z-50">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="p-1 rounded-lg bg-white border border-slate-200 shrink-0 shadow-2xs">
            <img
              src={logoFavicon}
              alt="RastaIQ"
              className="w-6 h-6 object-contain"
            />
          </div>
          <span className="font-bold text-sm text-slate-900 tracking-tight">
            RastaIQ
          </span>

          {isOrganization ? (
            <span className="hidden sm:inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-amber-50 text-amber-800 border border-amber-200/80 truncate shadow-2xs">
              <Building2 className="w-3 h-3 shrink-0 text-amber-600" />
              {orgName ? orgName : "Enterprise / Fleet"}
            </span>
          ) : (
            <span className="hidden sm:inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-50 text-emerald-800 border border-emerald-200/80 shadow-2xs">
              <User className="w-3 h-3 shrink-0 text-emerald-600" />
              Individual Rider
            </span>
          )}

          {demoUser && (
            <span className="hidden md:inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider bg-purple-50 text-purple-700 border border-purple-200">
              Demo Mode
            </span>
          )}
        </div>

        <div className="flex items-center gap-2.5 min-w-0">
          {isOrganization && (
            <div className="hidden sm:inline-flex p-0.5 bg-slate-100 rounded-lg border border-slate-200 shadow-2xs">
              <button
                type="button"
                onClick={() => setOrgView("console")}
                className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-[11px] font-semibold transition-all cursor-pointer ${
                  orgView === "console"
                    ? "bg-white text-slate-900 shadow-xs"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                <LayoutDashboard className="w-3 h-3 text-blue-600" />
                Console & API Guide
              </button>
              <button
                type="button"
                onClick={() => setOrgView("simulator")}
                className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-[11px] font-semibold transition-all cursor-pointer ${
                  orgView === "simulator"
                    ? "bg-white text-slate-900 shadow-xs"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                <Bike className="w-3 h-3 text-amber-600" />
                Partner Simulator
              </button>
            </div>
          )}

          <span className="hidden md:inline text-xs font-medium text-slate-600 truncate max-w-50">
            {userEmail}
          </span>

          {/* Settings / Modal Trigger Button */}
          <button
            type="button"
            onClick={() => setShowSettingsModal(true)}
            aria-label="Open settings modal"
            className="inline-flex items-center justify-center p-2 rounded-lg bg-white hover:bg-slate-50 border border-slate-200 text-slate-700 shadow-2xs transition-all cursor-pointer"
          >
            <Settings className="w-4 h-4 text-slate-600" />
          </button>
        </div>
      </header>

      {/* Main Role-Based View */}
      <main className="flex-1 min-h-0 overflow-hidden">
        {isOrganization ? (
          orgView === "console" ? (
            <CompanyConsole roads={roads} onApiKeyChange={setApiKey} />
          ) : (
            <div className="h-full overflow-y-auto">
              <PartnerSimulator roads={roads} defaultApiKey={apiKey} />
            </div>
          )
        ) : (
          <CitizenMapView roads={roads} />
        )}
      </main>

      {/* Settings & Account Control Modal */}
      {showSettingsModal && (
        <div
          className="fixed inset-0 z-2000 flex items-center justify-center bg-slate-900/40 backdrop-blur-xs p-4"
          onClick={() => setShowSettingsModal(false)}
        >
          <div
            className="w-full max-w-md bg-white border border-slate-200 rounded-2xl shadow-2xl overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between bg-slate-50/50">
              <div className="flex items-center gap-2">
                <div className="p-1.5 rounded-lg bg-blue-50 text-blue-600 border border-blue-200">
                  <Settings className="w-4 h-4" />
                </div>
                <h3 className="text-sm font-bold text-slate-900">
                  Account & Workspace Settings
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setShowSettingsModal(false)}
                className="p-1.5 rounded-lg hover:bg-slate-200/70 text-slate-500 hover:text-slate-800 transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-5 space-y-5">
              {/* Profile details */}
              <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 space-y-2">
                <div className="flex items-center justify-between text-xs">
                  <span className="text-slate-500">Account Type</span>
                  <span className="font-bold text-slate-800 uppercase tracking-wider text-[10px] px-2 py-0.5 rounded bg-white border border-slate-200">
                    {accountType}
                  </span>
                </div>
                <div className="flex items-center justify-between text-xs">
                  <span className="text-slate-500">Email Address</span>
                  <span className="font-semibold text-slate-800 truncate max-w-55">
                    {userEmail}
                  </span>
                </div>
                {orgName && (
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-slate-500">Organization</span>
                    <span className="font-semibold text-amber-700">
                      {orgName}
                    </span>
                  </div>
                )}
                {demoUser && (
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-slate-500">Session Status</span>
                    <span className="font-semibold text-purple-700">
                      Demo Judge Mode
                    </span>
                  </div>
                )}
              </div>

              {/* Quick Mode Switching for Organizations */}
              {isOrganization && (
                <div className="space-y-2">
                  <span className="text-xs font-semibold text-slate-700 block">
                    Switch Organization Workspace View
                  </span>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setOrgView("console");
                        setShowSettingsModal(false);
                      }}
                      className={`p-2.5 rounded-xl border text-xs font-semibold flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
                        orgView === "console"
                          ? "bg-blue-50 border-blue-300 text-blue-800 shadow-2xs"
                          : "bg-white border-slate-200 text-slate-700 hover:bg-slate-50"
                      }`}
                    >
                      <LayoutDashboard className="w-3.5 h-3.5 text-blue-600" />
                      Console & API
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setOrgView("simulator");
                        setShowSettingsModal(false);
                      }}
                      className={`p-2.5 rounded-xl border text-xs font-semibold flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
                        orgView === "simulator"
                          ? "bg-amber-50 border-amber-300 text-amber-900 shadow-2xs"
                          : "bg-white border-slate-200 text-slate-700 hover:bg-slate-50"
                      }`}
                    >
                      <Bike className="w-3.5 h-3.5 text-amber-600" />
                      Partner Simulator
                    </button>
                  </div>
                </div>
              )}

              {/* Sign Out Action */}
              <div className="pt-2 border-t border-slate-200">
                <button
                  type="button"
                  onClick={() => {
                    setShowSettingsModal(false);
                    handleSignOut();
                  }}
                  className="w-full py-2.5 px-4 rounded-xl bg-rose-50 hover:bg-rose-100 border border-rose-200 text-rose-700 text-xs font-bold flex items-center justify-center gap-2 transition-all cursor-pointer shadow-2xs"
                >
                  <LogOut className="w-4 h-4 text-rose-600" />
                  <span>Sign Out of RastaIQ</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
