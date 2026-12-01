
import React, { useState } from "react";
import { useAuth } from "../context/AuthContext";
import { useNavigate } from "react-router";
import {
  User,
  Phone,
  ArrowRight,
  Activity,
  ShieldCheck,
  LockKeyhole,
  IdCard,
  UserPlus,
  LogIn,
  CheckCircle,
} from "lucide-react";
import appIcon from "../../imports/app_icon.png";

type AuthMode = "login" | "register";

const BACKEND_API = "http://localhost:5000";

export function Login() {
  const [mode, setMode] = useState<AuthMode>("login");

  // LOGIN FIELDS
  const [loginUserId, setLoginUserId] = useState("");
  const [loginPhone, setLoginPhone] = useState("");

  // REGISTRATION FIELDS
  const [registerName, setRegisterName] = useState("");
  const [userId, setUserId] = useState("");
  const [registerPhone, setRegisterPhone] = useState("");
  const [password, setPassword] = useState("");

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const { login } = useAuth();
  const navigate = useNavigate();

  // ============================================
  // APPROVED RESCUER LOGIN
  // ============================================

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();

    setError("");
    setSuccess("");

    const cleanUserId = loginUserId.trim().toUpperCase();
    const cleanPhone = loginPhone.trim();

    if (!cleanUserId || !cleanPhone) {
      setError("Please enter your User ID and registered phone number.");
      return;
    }

    if (!/^[a-zA-Z0-9_]{4,20}$/.test(cleanUserId)) {
      setError("Enter a valid User ID.");
      return;
    }

    if (!/^[0-9]{10}$/.test(cleanPhone)) {
      setError("Enter a valid 10-digit phone number.");
      return;
    }

    try {
      setLoading(true);

      const response = await fetch(`${BACKEND_API}/rescuer/login`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          userId: cleanUserId,
          phone: cleanPhone,
        }),
      });

      const data = await response.json();

      if (!response.ok || !data.success || !data.rescuer) {
        throw new Error(data.message || "Login failed.");
      }

      // Save authenticated rescuer details in existing AuthContext
      login(data.rescuer.name, data.rescuer.phone);

      setSuccess("Login successful! Opening dashboard...");

      navigate("/");
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to connect to the server."
      );
    } finally {
      setLoading(false);
    }
  };

  // ============================================
  // NEW RESCUER REGISTRATION REQUEST
  // ============================================

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();

    setError("");
    setSuccess("");

    const cleanName = registerName.trim();
    const cleanUserId = userId.trim().toUpperCase();
    const cleanPhone = registerPhone.trim();

    if (!cleanName || !cleanUserId || !cleanPhone || !password) {
      setError("Please fill in all fields.");
      return;
    }

    if (!/^[a-zA-Z0-9_]{4,20}$/.test(cleanUserId)) {
      setError(
        "User ID must be 4-20 characters. Use letters, numbers or underscore."
      );
      return;
    }

    if (!/^[0-9]{10}$/.test(cleanPhone)) {
      setError("Enter a valid 10-digit phone number.");
      return;
    }

    if (password.length < 8) {
      setError("Password must contain at least 8 characters.");
      return;
    }

    try {
      setLoading(true);

      const response = await fetch(
        `${BACKEND_API}/rescuer/register-request`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            name: cleanName,
            userId: cleanUserId,
            phone: cleanPhone,
            password,
          }),
        }
      );

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(
          data.message || "Unable to send registration request."
        );
      }

      setSuccess(
        "Registration request sent successfully! Wait for Admin approval."
      );

      setRegisterName("");
      setUserId("");
      setRegisterPhone("");
      setPassword("");
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to connect to the server."
      );
    } finally {
      setLoading(false);
    }
  };

  // ============================================
  // SWITCH AUTH MODE
  // ============================================

  const changeMode = (newMode: AuthMode) => {
    setMode(newMode);
    setError("");
    setSuccess("");
  };

  return (
    <main className="relative flex min-h-[100svh] w-full items-center justify-center overflow-hidden bg-[#060B18] px-4 py-4 font-sans text-white">

      {/* BACKGROUND GLOW */}
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_50%_45%,rgba(20,60,140,0.20),transparent_65%)]" />

      {/* GRID BACKGROUND */}
      <div
        className="pointer-events-none absolute inset-0 opacity-[0.08]"
        style={{
          backgroundImage:
            "linear-gradient(rgba(96,165,250,0.16) 1px,transparent 1px),linear-gradient(90deg,rgba(96,165,250,0.16) 1px,transparent 1px)",
          backgroundSize: "48px 48px",
        }}
      />

      {/* RADAR RINGS */}
      <div className="pointer-events-none absolute left-1/2 top-1/2 h-[850px] w-[850px] -translate-x-1/2 -translate-y-1/2 rounded-full border border-blue-500/[0.08]" />

      <div className="pointer-events-none absolute left-1/2 top-1/2 h-[680px] w-[680px] -translate-x-1/2 -translate-y-1/2 rounded-full border border-blue-500/[0.09]" />

      <div className="pointer-events-none absolute left-1/2 top-1/2 h-[510px] w-[510px] -translate-x-1/2 -translate-y-1/2 rounded-full border border-dashed border-orange-500/[0.10]" />

      {/* RADAR POINTS */}
      <div className="pointer-events-none absolute left-[32%] top-[16%] h-2.5 w-2.5 rounded-full bg-orange-400/50 shadow-[0_0_15px_#fb923c]" />

      <div className="pointer-events-none absolute left-[70%] top-[72%] h-2.5 w-2.5 rounded-full bg-blue-400/60 shadow-[0_0_15px_#3b82f6]" />

      {/* MAIN CARD */}
      <section className="relative z-10 my-auto w-full max-w-[420px]">
        <div className="overflow-hidden rounded-[25px] border border-slate-700/60 bg-[#0A1121]/95 shadow-[0_25px_100px_rgba(0,0,0,0.65)]">

          {/* HEADER */}
          <header className="border-b border-slate-700/40 px-7 pb-5 pt-5 text-center">
            <div className="mx-auto mb-3 flex h-[80px] w-[80px] items-center justify-center rounded-[21px] border border-orange-400/20 bg-[#101A2E] shadow-[0_0_35px_rgba(37,99,235,0.24)]">
              <img
                src={appIcon}
                alt="ARS Rescue Logo"
                className="h-[68px] w-[68px] rounded-2xl object-contain"
              />
            </div>

            <div className="mb-3 inline-flex items-center gap-2 rounded-full border border-orange-500/20 bg-orange-500/10 px-3.5 py-1.5">
              <span className="h-1.5 w-1.5 rounded-full bg-orange-400 shadow-[0_0_10px_#fb923c]" />
              <span className="text-[10px] font-bold tracking-[0.13em] text-orange-400">
                FIELD PERSONNEL AUTHENTICATION
              </span>
            </div>

            <h1 className="text-[27px] font-black tracking-tight text-white">
              ARS <span className="text-blue-400">FIELD OPS</span>
            </h1>

            <p className="mt-1 text-[10px] font-bold tracking-[0.20em] text-slate-400">
              RESCUE PERSONNEL ACCESS
            </p>

            <div className="mt-4 inline-flex items-center gap-2 rounded-full border border-slate-700/60 bg-[#111A2B] px-4 py-2">
              <span className="h-2 w-2 rounded-full bg-blue-500 shadow-[0_0_12px_#3b82f6]" />
              <span className="text-[10px] font-bold tracking-wider text-slate-300">
                ARS NETWORK READY
              </span>
            </div>
          </header>

          {/* LOGIN / REGISTRATION TABS */}
          <div className="grid grid-cols-2 gap-2 px-7 pt-5">
            <button
              type="button"
              onClick={() => changeMode("login")}
              className={`flex h-[42px] items-center justify-center gap-2 rounded-xl border text-[11px] font-bold tracking-wide transition-all ${
                mode === "login"
                  ? "border-blue-500 bg-blue-600/15 text-blue-400"
                  : "border-slate-700/70 bg-[#070D1B] text-slate-400 hover:border-slate-500"
              }`}
            >
              <LogIn size={15} />
              EXISTING USER
            </button>

            <button
              type="button"
              onClick={() => changeMode("register")}
              className={`flex h-[42px] items-center justify-center gap-2 rounded-xl border text-[11px] font-bold tracking-wide transition-all ${
                mode === "register"
                  ? "border-orange-500 bg-orange-500/10 text-orange-400"
                  : "border-slate-700/70 bg-[#070D1B] text-slate-400 hover:border-slate-500"
              }`}
            >
              <UserPlus size={15} />
              NEW USER
            </button>
          </div>

          {/* ================================== */}
          {/* EXISTING USER LOGIN */}
          {/* ================================== */}

          {mode === "login" && (
            <form
              onSubmit={handleLogin}
              className="space-y-5 px-7 py-6"
            >
              <div className="text-center">
                <h2 className="text-[17px] font-bold text-white">
                  Rescuer Login
                </h2>
                <p className="mt-1 text-[11px] text-slate-400">
                  Login using your registered User ID and phone number
                </p>
              </div>

              {/* USER ID */}
              <div>
                <label
                  htmlFor="login-userid"
                  className="mb-2 flex items-center gap-2 text-[10px] font-bold tracking-wider text-slate-400"
                >
                  <IdCard size={13} className="text-blue-400" />
                  REGISTERED USER ID
                </label>

                <div className="relative">
                  <IdCard
                    size={19}
                    className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-500"
                  />

                  <input
                    id="login-userid"
                    type="text"
                    required
                    minLength={4}
                    maxLength={20}
                    autoComplete="username"
                    value={loginUserId}
                    onChange={(e) => setLoginUserId(e.target.value)}
                    placeholder="Enter your registered User ID"
                    className="h-[47px] w-full rounded-[13px] border border-slate-700/80 bg-[#050B19] pl-11 pr-4 text-[13px] text-white outline-none transition-all placeholder:text-slate-600 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/15"
                  />
                </div>
              </div>

              {/* PHONE NUMBER */}
              <div>
                <label
                  htmlFor="login-phone"
                  className="mb-2 flex items-center gap-2 text-[10px] font-bold tracking-wider text-slate-400"
                >
                  <Phone size={13} className="text-blue-400" />
                  REGISTERED PHONE NUMBER
                </label>

                <div className="relative">
                  <Phone
                    size={19}
                    className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-500"
                  />

                  <input
                    id="login-phone"
                    type="tel"
                    required
                    maxLength={10}
                    pattern="[0-9]{10}"
                    autoComplete="tel"
                    value={loginPhone}
                    onChange={(e) =>
                      setLoginPhone(
                        e.target.value.replace(/\D/g, "").slice(0, 10)
                      )
                    }
                    placeholder="10-digit registered phone number"
                    className="h-[47px] w-full rounded-[13px] border border-slate-700/80 bg-[#050B19] pl-11 pr-4 text-[13px] text-white outline-none transition-all placeholder:text-slate-600 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/15"
                  />
                </div>
              </div>

              {/* LOGIN ERROR */}
              {error && (
                <div className="rounded-xl border border-red-500/30 bg-red-500/10 px-3 py-3 text-[11px] text-red-400">
                  {error}
                </div>
              )}

              {/* LOGIN SUCCESS */}
              {success && (
                <div className="flex items-start gap-2 rounded-xl border border-green-500/30 bg-green-500/10 px-3 py-3 text-[11px] text-green-400">
                  <CheckCircle size={16} className="mt-0.5 shrink-0" />
                  <span>{success}</span>
                </div>
              )}

              <button
                type="submit"
                disabled={loading}
                className="group flex h-[49px] w-full items-center justify-center gap-3 rounded-[13px] bg-gradient-to-r from-blue-700 via-blue-600 to-blue-500 text-[13px] font-extrabold tracking-wide text-white shadow-[0_8px_28px_rgba(37,99,235,0.30)] transition-all duration-200 hover:-translate-y-0.5 hover:shadow-[0_12px_35px_rgba(37,99,235,0.42)] disabled:cursor-not-allowed disabled:opacity-60"
              >
                {loading ? "VERIFYING ACCOUNT..." : "START RESCUE DUTY"}

                {!loading && (
                  <ArrowRight
                    size={18}
                    className="transition-transform group-hover:translate-x-1"
                  />
                )}
              </button>

              <p className="text-center text-[10px] text-slate-500">
                Only Admin-approved rescue personnel can access the dashboard.
              </p>
            </form>
          )}

          {/* ================================== */}
          {/* NEW USER REGISTRATION */}
          {/* ================================== */}

          {mode === "register" && (
            <form
              onSubmit={handleRegister}
              className="space-y-4 px-7 py-6"
            >
              <div className="text-center">
                <h2 className="text-[17px] font-bold text-white">
                  Create Rescuer Account
                </h2>

                <p className="mt-1 text-[11px] text-slate-400">
                  Register and request Admin approval
                </p>
              </div>

              {/* RESCUER NAME */}
              <div>
                <label
                  htmlFor="register-name"
                  className="mb-2 flex items-center gap-2 text-[10px] font-bold tracking-wider text-slate-400"
                >
                  <User size={13} className="text-blue-400" />
                  RESCUER NAME
                </label>

                <div className="relative">
                  <User
                    size={18}
                    className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-500"
                  />

                  <input
                    id="register-name"
                    type="text"
                    required
                    autoComplete="name"
                    value={registerName}
                    onChange={(e) => setRegisterName(e.target.value)}
                    placeholder="Enter your full name"
                    className="h-[45px] w-full rounded-[13px] border border-slate-700/80 bg-[#050B19] pl-11 pr-4 text-[13px] text-white outline-none transition-all placeholder:text-slate-600 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/15"
                  />
                </div>
              </div>

              {/* USER ID */}
              <div>
                <label
                  htmlFor="register-userid"
                  className="mb-2 flex items-center gap-2 text-[10px] font-bold tracking-wider text-slate-400"
                >
                  <IdCard size={13} className="text-blue-400" />
                  CREATE USER ID
                </label>

                <div className="relative">
                  <IdCard
                    size={18}
                    className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-500"
                  />

                  <input
                    id="register-userid"
                    type="text"
                    required
                    minLength={4}
                    maxLength={20}
                    autoComplete="username"
                    value={userId}
                    onChange={(e) => setUserId(e.target.value)}
                    placeholder="e.g. RESCUER001"
                    className="h-[45px] w-full rounded-[13px] border border-slate-700/80 bg-[#050B19] pl-11 pr-4 text-[13px] text-white outline-none transition-all placeholder:text-slate-600 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/15"
                  />
                </div>
              </div>

              {/* PHONE NUMBER */}
              <div>
                <label
                  htmlFor="register-phone"
                  className="mb-2 flex items-center gap-2 text-[10px] font-bold tracking-wider text-slate-400"
                >
                  <Phone size={13} className="text-blue-400" />
                  PHONE NUMBER
                </label>

                <div className="relative">
                  <Phone
                    size={18}
                    className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-500"
                  />

                  <input
                    id="register-phone"
                    type="tel"
                    required
                    maxLength={10}
                    pattern="[0-9]{10}"
                    autoComplete="tel"
                    value={registerPhone}
                    onChange={(e) =>
                      setRegisterPhone(
                        e.target.value.replace(/\D/g, "").slice(0, 10)
                      )
                    }
                    placeholder="10-digit phone number"
                    className="h-[45px] w-full rounded-[13px] border border-slate-700/80 bg-[#050B19] pl-11 pr-4 text-[13px] text-white outline-none transition-all placeholder:text-slate-600 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/15"
                  />
                </div>
              </div>

              {/* PASSWORD */}
              <div>
                <label
                  htmlFor="register-password"
                  className="mb-2 flex items-center gap-2 text-[10px] font-bold tracking-wider text-slate-400"
                >
                  <LockKeyhole size={13} className="text-blue-400" />
                  CREATE PASSWORD
                </label>

                <div className="relative">
                  <LockKeyhole
                    size={18}
                    className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-500"
                  />

                  <input
                    id="register-password"
                    type="password"
                    required
                    minLength={8}
                    autoComplete="new-password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Minimum 8 characters"
                    className="h-[45px] w-full rounded-[13px] border border-slate-700/80 bg-[#050B19] pl-11 pr-4 text-[13px] text-white outline-none transition-all placeholder:text-slate-600 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/15"
                  />
                </div>
              </div>

              {/* REGISTRATION ERROR */}
              {error && (
                <div className="rounded-xl border border-red-500/30 bg-red-500/10 px-3 py-3 text-[11px] text-red-400">
                  {error}
                </div>
              )}

              {/* REGISTRATION SUCCESS */}
              {success && (
                <div className="flex items-start gap-2 rounded-xl border border-green-500/30 bg-green-500/10 px-3 py-3 text-[11px] text-green-400">
                  <CheckCircle size={16} className="mt-0.5 shrink-0" />
                  <span>{success}</span>
                </div>
              )}

              {/* SEND REQUEST */}
              <button
                type="submit"
                disabled={loading}
                className="group flex h-[49px] w-full items-center justify-center gap-3 rounded-[13px] bg-gradient-to-r from-blue-700 via-blue-600 to-blue-500 text-[13px] font-extrabold tracking-wide text-white shadow-[0_8px_28px_rgba(37,99,235,0.30)] transition-all duration-200 hover:-translate-y-0.5 hover:shadow-[0_12px_35px_rgba(37,99,235,0.42)] disabled:cursor-not-allowed disabled:opacity-60"
              >
                <UserPlus size={17} />

                {loading ? "SENDING REQUEST..." : "SEND REQUEST TO ADMIN"}

                {!loading && (
                  <ArrowRight
                    size={18}
                    className="transition-transform group-hover:translate-x-1"
                  />
                )}
              </button>

              <p className="text-center text-[10px] leading-relaxed text-slate-500">
                Your account will be activated only after Admin approval.
              </p>
            </form>
          )}

          {/* FOOTER */}
          <footer className="flex items-center justify-between border-t border-slate-700/40 bg-[#070D1B] px-6 py-4">
            <div className="flex items-center gap-2">
              <ShieldCheck size={14} className="text-slate-500" />
              <span className="text-[10px] text-slate-400">
                ARS Response Network
              </span>
            </div>

            <div className="flex items-center gap-2">
              <Activity size={14} className="text-slate-500" />
              <span className="text-[10px] text-slate-400">
                v2.5.0
              </span>
            </div>
          </footer>
        </div>

        {/* PLATFORM LABEL */}
        <div className="mx-auto mt-5 flex w-fit items-center gap-3 rounded-full border border-slate-700/50 bg-[#10192A]/80 px-5 py-2.5">
          <span className="h-1.5 w-1.5 rounded-full bg-orange-400 shadow-[0_0_10px_#fb923c]" />

          <span className="text-[10px] font-bold tracking-[0.15em] text-slate-500">
            EMERGENCY RESPONSE PLATFORM
          </span>

          <span className="h-1.5 w-1.5 rounded-full bg-orange-400 shadow-[0_0_10px_#fb923c]" />
        </div>
      </section>
    </main>
  );
}
