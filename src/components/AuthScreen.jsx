import { useState } from "react";
import {
  User,
  Building2,
  Mail,
  Lock,
  Eye,
  EyeOff,
  ArrowRight,
  KeyRound,
  AlertCircle,
  CheckCircle2,
  RefreshCw,
  Sparkles,
  ChevronDown,
  ChevronUp,
} from "lucide-react";
import { supabase, isSupabaseConfigured } from "../lib/supabase.js";
import logoFull from "../assets/logo-full.jpg";

/**
 * AuthScreen component
 * Dark-slate authentication screen for RastaIQ supporting Sign In, Sign Up with
 * Individual vs. Organization role selection, 6-digit Email OTP verification,
 * and a subtle Quick Demo Bypass (Judge Mode) for live presentations.
 */
export default function AuthScreen({ onAuthSuccess }) {
  const [mode, setMode] = useState("signin"); // "signin" | "signup"
  const [step, setStep] = useState("credentials"); // "credentials" | "otp"

  const [accountType, setAccountType] = useState("individual"); // "individual" | "organization"
  const [orgName, setOrgName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [otpCode, setOtpCode] = useState("");

  const [isLoading, setIsLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const [infoMsg, setInfoMsg] = useState("");
  const [showJudgeMode, setShowJudgeMode] = useState(false);

  const resetMessages = () => {
    setErrorMsg("");
    setInfoMsg("");
  };

  const handleModeSwitch = (nextMode) => {
    setMode(nextMode);
    setStep("credentials");
    resetMessages();
  };

  const handleSubmitCredentials = async (e) => {
    e.preventDefault();
    resetMessages();

    if (!isSupabaseConfigured || !supabase) {
      setErrorMsg(
        "Supabase credentials are not configured (.env missing). Use Judge Mode below to preview the app.",
      );
      setShowJudgeMode(true);
      return;
    }

    setIsLoading(true);

    try {
      if (mode === "signin") {
        const { data, error } = await supabase.auth.signInWithPassword({
          email: email.trim(),
          password,
        });

        if (error) throw error;

        if (onAuthSuccess) {
          onAuthSuccess({
            user: data.user,
            session: data.session,
            isDemo: false,
          });
        }
      } else {
        const { data, error } = await supabase.auth.signUp({
          email: email.trim(),
          password,
          options: {
            data: {
              account_type: accountType,
              org_name:
                accountType === "organization" ? orgName.trim() || null : null,
            },
          },
        });

        if (error) throw error;

        // If Supabase returns a session immediately, email confirmation is disabled
        if (data.session && data.user) {
          if (onAuthSuccess) {
            onAuthSuccess({
              user: data.user,
              session: data.session,
              isDemo: false,
            });
          }
        } else {
          // Email / 6-digit OTP confirmation required
          setStep("otp");
          setInfoMsg(
            `We sent a 6-digit verification code to ${email.trim()}. Enter it below to activate your account.`,
          );
        }
      }
    } catch (err) {
      setErrorMsg(err?.message || "Authentication failed. Please try again.");
    } finally {
      setIsLoading(false);
    }
  };

  const handleVerifyOtp = async (e) => {
    e.preventDefault();
    resetMessages();

    const cleanedToken = otpCode.replace(/\D/g, "").slice(0, 6);
    if (cleanedToken.length !== 6) {
      setErrorMsg("Please enter a valid 6-digit verification code.");
      return;
    }

    if (!isSupabaseConfigured || !supabase) {
      setErrorMsg("Supabase is not configured. Use Judge Mode below.");
      return;
    }

    setIsLoading(true);

    try {
      const { data, error } = await supabase.auth.verifyOtp({
        email: email.trim(),
        token: cleanedToken,
        type: "signup",
      });

      if (error) throw error;

      if (onAuthSuccess) {
        onAuthSuccess({
          user: data.user,
          session: data.session,
          isDemo: false,
        });
      }
    } catch (err) {
      setErrorMsg(err?.message || "Invalid or expired OTP code.");
    } finally {
      setIsLoading(false);
    }
  };

  const handleResendOtp = async () => {
    resetMessages();
    if (!isSupabaseConfigured || !supabase) return;

    setIsLoading(true);
    try {
      const { error } = await supabase.auth.resend({
        type: "signup",
        email: email.trim(),
      });
      if (error) throw error;
      setInfoMsg(
        "A new 6-digit verification code has been sent to your email.",
      );
    } catch (err) {
      setErrorMsg(err?.message || "Could not resend verification code.");
    } finally {
      setIsLoading(false);
    }
  };

  const handleDemoBypass = (role) => {
    const isOrg = role === "organization";
    const demoUser = {
      id: isOrg ? "demo-org-001" : "demo-citizen-001",
      email: isOrg ? "fleet@rastaiq.demo" : "rider@rastaiq.demo",
      user_metadata: {
        account_type: role,
        org_name: isOrg ? "Saylani Welfare / Demo Fleet" : null,
        full_name: isOrg ? "Demo Fleet Admin" : "Demo Karachi Rider",
      },
    };

    if (onAuthSuccess) {
      onAuthSuccess({
        user: demoUser,
        session: null,
        isDemo: true,
      });
    }
  };

  return (
    <div className="min-h-screen w-full bg-slate-50 text-slate-900 flex items-center justify-center p-4 overflow-y-auto font-sans relative">
      {/* Subtle background glow */}
      <div className="pointer-events-none fixed inset-0 overflow-hidden">
        <div className="absolute -top-40 left-1/2 -translate-x-1/2 w-160 h-160 rounded-full bg-blue-500/5 blur-3xl" />
      </div>

      <div className="relative w-full max-w-md space-y-5">
        {/* Brand Header */}
        <div className="text-center space-y-2">
          <div className="inline-flex items-center justify-center p-2 rounded-2xl bg-white border border-slate-200 shadow-sm">
            <img
              src={logoFull}
              alt="RastaIQ Logo"
              className="h-10 object-contain"
            />
          </div>
          <div>
            <p className="text-xs text-slate-500 mt-1">
              Karachi Road Safety, Transit Friction & Hazard Intelligence
            </p>
          </div>
        </div>

        {/* Main Auth Card */}
        <div className="bg-white border border-slate-200/80 rounded-2xl shadow-xl overflow-hidden">
          {/* Mode Toggle Tabs */}
          {step === "credentials" && (
            <div className="grid grid-cols-2 p-1.5 bg-slate-100/80 border-b border-slate-200/80">
              <button
                type="button"
                onClick={() => handleModeSwitch("signin")}
                className={`py-2 rounded-xl text-xs font-semibold transition-all ${
                  mode === "signin"
                    ? "bg-white text-slate-900 shadow-xs"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                Sign In
              </button>
              <button
                type="button"
                onClick={() => handleModeSwitch("signup")}
                className={`py-2 rounded-xl text-xs font-semibold transition-all ${
                  mode === "signup"
                    ? "bg-white text-slate-900 shadow-xs"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                Sign Up
              </button>
            </div>
          )}

          <div className="p-6 space-y-4">
            {/* Error Banner */}
            {errorMsg && (
              <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs flex items-start gap-2.5">
                <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
                <span>{errorMsg}</span>
              </div>
            )}

            {/* Info Banner */}
            {infoMsg && (
              <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs flex items-start gap-2.5">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                <span>{infoMsg}</span>
              </div>
            )}

            {/* STEP 1: CREDENTIALS */}
            {step === "credentials" ? (
              <form onSubmit={handleSubmitCredentials} className="space-y-4">
                {/* Role Selector (Sign Up only) */}
                {mode === "signup" && (
                  <div className="space-y-2">
                    <label className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                      Select Account Role
                    </label>
                    <div className="grid grid-cols-1 gap-2">
                      <button
                        type="button"
                        onClick={() => setAccountType("individual")}
                        className={`p-3 rounded-xl border text-left transition-all flex items-start gap-3 ${
                          accountType === "individual"
                            ? "bg-emerald-50/80 border-emerald-300 text-slate-900 shadow-2xs"
                            : "bg-slate-50 border-slate-200 text-slate-600 hover:border-slate-300 hover:text-slate-900"
                        }`}
                      >
                        <div
                          className={`p-2 rounded-lg shrink-0 ${
                            accountType === "individual"
                              ? "bg-emerald-100 text-emerald-700"
                              : "bg-slate-200 text-slate-600"
                          }`}
                        >
                          <User className="w-4 h-4" />
                        </div>
                        <div className="min-w-0">
                          <div className="text-xs font-bold">
                            Individual Commuter / Rider
                          </div>
                          <div className="text-[11px] text-slate-500 mt-0.5">
                            Live hazard maps, AI reporting & offline corridor
                            caching
                          </div>
                        </div>
                      </button>

                      <button
                        type="button"
                        onClick={() => setAccountType("organization")}
                        className={`p-3 rounded-xl border text-left transition-all flex items-start gap-3 ${
                          accountType === "organization"
                            ? "bg-amber-50/80 border-amber-300 text-slate-900 shadow-2xs"
                            : "bg-slate-50 border-slate-200 text-slate-600 hover:border-slate-300 hover:text-slate-900"
                        }`}
                      >
                        <div
                          className={`p-2 rounded-lg shrink-0 ${
                            accountType === "organization"
                              ? "bg-amber-100 text-amber-700"
                              : "bg-slate-200 text-slate-600"
                          }`}
                        >
                          <Building2 className="w-4 h-4" />
                        </div>
                        <div className="min-w-0">
                          <div className="text-xs font-bold">
                            Organization / Fleet / Welfare
                          </div>
                          <div className="text-[11px] text-slate-500 mt-0.5">
                            API console, risk analytics & subsidized civic tier
                            access
                          </div>
                        </div>
                      </button>
                    </div>

                    {/* Optional Organization Name Field */}
                    {accountType === "organization" && (
                      <div className="pt-1 space-y-1.5">
                        <label
                          htmlFor="org-name"
                          className="text-xs font-medium text-slate-700 flex items-center gap-1.5"
                        >
                          <Building2 className="w-3.5 h-3.5 text-amber-600" />
                          Organization Name{" "}
                          <span className="text-slate-400 font-normal">
                            (optional)
                          </span>
                        </label>
                        <input
                          id="org-name"
                          type="text"
                          value={orgName}
                          onChange={(e) => setOrgName(e.target.value)}
                          placeholder="e.g., TCS, Foodpanda, or Saylani Welfare"
                          className="w-full px-3.5 py-2.5 bg-white border border-slate-300 rounded-xl text-xs text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600 transition-all shadow-2xs"
                        />
                      </div>
                    )}
                  </div>
                )}

                {/* Email */}
                <div className="space-y-1.5">
                  <label
                    htmlFor="auth-email"
                    className="text-xs font-medium text-slate-700"
                  >
                    Email Address
                  </label>
                  <div className="relative">
                    <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      id="auth-email"
                      type="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="you@example.com"
                      className="w-full pl-10 pr-3.5 py-2.5 bg-white border border-slate-300 rounded-xl text-xs text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600 transition-all shadow-2xs"
                    />
                  </div>
                </div>

                {/* Password */}
                <div className="space-y-1.5">
                  <label
                    htmlFor="auth-password"
                    className="text-xs font-medium text-slate-700"
                  >
                    Password
                  </label>
                  <div className="relative">
                    <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      id="auth-password"
                      type={showPassword ? "text" : "password"}
                      required
                      minLength={6}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="Minimum 6 characters"
                      className="w-full pl-10 pr-10 py-2.5 bg-white border border-slate-300 rounded-xl text-xs text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600 transition-all shadow-2xs"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((prev) => !prev)}
                      aria-label={
                        showPassword ? "Hide password" : "Show password"
                      }
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 transition-colors"
                    >
                      {showPassword ? (
                        <EyeOff className="w-4 h-4" />
                      ) : (
                        <Eye className="w-4 h-4" />
                      )}
                    </button>
                  </div>
                </div>

                {/* Submit Button */}
                <button
                  type="submit"
                  disabled={isLoading}
                  className="w-full py-2.5 px-4 rounded-xl bg-blue-600 hover:bg-blue-500 disabled:bg-slate-200 disabled:text-slate-400 text-white text-xs font-bold shadow-sm shadow-blue-600/20 flex items-center justify-center gap-2 transition-all cursor-pointer"
                >
                  {isLoading ? (
                    <>
                      <RefreshCw className="w-4 h-4 animate-spin" />
                      <span>
                        {mode === "signin"
                          ? "Signing in..."
                          : "Creating account..."}
                      </span>
                    </>
                  ) : (
                    <>
                      <span>
                        {mode === "signin"
                          ? "Sign In to RastaIQ"
                          : "Create Account"}
                      </span>
                      <ArrowRight className="w-4 h-4" />
                    </>
                  )}
                </button>
              </form>
            ) : (
              /* STEP 2: 6-DIGIT EMAIL OTP VERIFICATION */
              <form onSubmit={handleVerifyOtp} className="space-y-4">
                <div className="text-center space-y-1">
                  <div className="inline-flex items-center justify-center w-10 h-10 rounded-xl bg-blue-50 text-blue-600 border border-blue-200 mb-1">
                    <KeyRound className="w-5 h-5" />
                  </div>
                  <h2 className="text-base font-bold text-slate-900">
                    Verify Your Email
                  </h2>
                  <p className="text-xs text-slate-500">
                    Enter the 6-digit code sent to{" "}
                    <strong className="text-slate-800">{email}</strong>
                  </p>
                </div>

                <input
                  type="text"
                  inputMode="numeric"
                  maxLength={6}
                  required
                  value={otpCode}
                  onChange={(e) =>
                    setOtpCode(e.target.value.replace(/\D/g, "").slice(0, 6))
                  }
                  placeholder="000000"
                  className="w-full py-3 px-4 bg-white border border-slate-300 rounded-xl text-center text-lg font-mono tracking-[0.5em] text-blue-600 placeholder-slate-300 focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600 transition-all shadow-2xs"
                />

                <button
                  type="submit"
                  disabled={isLoading || otpCode.length !== 6}
                  className="w-full py-2.5 px-4 rounded-xl bg-blue-600 hover:bg-blue-500 disabled:bg-slate-200 disabled:text-slate-400 text-white text-xs font-bold flex items-center justify-center gap-2 transition-all cursor-pointer shadow-sm"
                >
                  {isLoading ? (
                    <>
                      <RefreshCw className="w-4 h-4 animate-spin" />
                      <span>Verifying...</span>
                    </>
                  ) : (
                    <>
                      <CheckCircle2 className="w-4 h-4" />
                      <span>Verify & Continue</span>
                    </>
                  )}
                </button>

                <div className="flex items-center justify-between text-[11px] pt-1">
                  <button
                    type="button"
                    onClick={() => {
                      setStep("credentials");
                      resetMessages();
                    }}
                    className="text-slate-600 hover:text-slate-900 transition-colors"
                  >
                    &larr; Back to Sign Up
                  </button>
                  <button
                    type="button"
                    onClick={handleResendOtp}
                    disabled={isLoading}
                    className="text-blue-600 hover:text-blue-700 font-semibold transition-colors"
                  >
                    Resend Code
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>

        {/* Subtle Quick Demo Bypass (Judge Mode) */}
        <div className="pt-1">
          <button
            type="button"
            onClick={() => setShowJudgeMode((prev) => !prev)}
            className="w-full flex items-center justify-center gap-1.5 text-[11px] text-slate-500 hover:text-slate-800 transition-colors py-1 font-medium"
          >
            <Sparkles className="w-3 h-3 text-blue-600" />
            <span>Quick Demo Bypass (Judge Mode)</span>
            {showJudgeMode ? (
              <ChevronUp className="w-3 h-3" />
            ) : (
              <ChevronDown className="w-3 h-3" />
            )}
          </button>

          {showJudgeMode && (
            <div className="mt-2 p-3 rounded-xl bg-white border border-slate-200 shadow-md grid grid-cols-1 sm:grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => handleDemoBypass("individual")}
                className="py-2 px-3 rounded-lg bg-slate-50 hover:bg-slate-100 border border-slate-200 text-xs font-semibold text-slate-800 flex items-center justify-center gap-1.5 transition-all shadow-2xs"
              >
                <User className="w-3.5 h-3.5 text-emerald-600" />
                Demo Citizen
              </button>
              <button
                type="button"
                onClick={() => handleDemoBypass("organization")}
                className="py-2 px-3 rounded-lg bg-slate-50 hover:bg-slate-100 border border-slate-200 text-xs font-semibold text-slate-800 flex items-center justify-center gap-1.5 transition-all shadow-2xs"
              >
                <Building2 className="w-3.5 h-3.5 text-amber-600" />
                Demo Organization
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
