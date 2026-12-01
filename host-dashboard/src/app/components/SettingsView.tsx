
import { FC, useState } from "react";
import {
  Settings,
  Server,
  RefreshCw,
  Bell,
  ShieldCheck,
  Info,
  LogOut,
  LockKeyhole,
} from "lucide-react";

interface SettingsViewProps {
  backendStatus: "CONNECTED" | "DISCONNECTED";
  onLogout: () => void;
}

export const SettingsView: FC<SettingsViewProps> = ({
  backendStatus,
  onLogout,
}) => {
  const [autoRefresh, setAutoRefresh] = useState(true);
  const [notifications, setNotifications] = useState(true);
  const [refreshInterval, setRefreshInterval] = useState("5");

  const mapsConfigured = Boolean(
    import.meta.env.VITE_GOOGLE_MAPS_API_KEY?.trim()
  );

  // LOGOUT FUNCTION
  const handleLogout = () => {
    const confirmed = window.confirm(
      "Are you sure you want to logout from ARS Command Center?"
    );

    if (confirmed) {
      onLogout();
    }
  };

  return (
    <div className="flex-1 overflow-y-auto bg-[#060913] p-6">
      <div className="max-w-4xl mx-auto">

        {/* HEADER */}
        <div className="mb-6">
          <h2 className="text-2xl font-bold text-white flex items-center gap-3">
            <Settings className="text-blue-500" />
            System Settings
          </h2>

          <p className="text-sm text-slate-400 mt-2">
            Monitor and configure ARS Command Center
          </p>
        </div>

        {/* SYSTEM INFORMATION */}
        <div className="bg-[#0A0F1C] border border-slate-800 rounded-2xl p-5 mb-5">
          <h3 className="text-white font-bold flex items-center gap-2 mb-5">
            <Server className="text-blue-400" />
            System Information
          </h3>

          <div className="flex justify-between items-center py-3 border-b border-slate-800">
            <span className="text-sm text-slate-400">
              Application
            </span>

            <span className="text-sm text-white font-semibold">
              ARS Command Center
            </span>
          </div>

          <div className="flex justify-between items-center py-3 border-b border-slate-800">
            <span className="text-sm text-slate-400">
              Backend
            </span>

            <span
              className={`text-xs font-bold px-3 py-1.5 rounded-lg ${
                backendStatus === "CONNECTED"
                  ? "bg-green-500/10 text-green-400"
                  : "bg-red-500/10 text-red-400"
              }`}
            >
              {backendStatus}
            </span>
          </div>

          <div className="flex justify-between items-center py-3">
            <span className="text-sm text-slate-400">
              Google Maps API Key
            </span>

            <span
              className={`text-xs font-bold ${
                mapsConfigured
                  ? "text-green-400"
                  : "text-orange-400"
              }`}
            >
              {mapsConfigured
                ? "CONFIGURED"
                : "NOT CONFIGURED"}
            </span>
          </div>
        </div>

        {/* DASHBOARD PREFERENCES */}
        <div className="bg-[#0A0F1C] border border-slate-800 rounded-2xl p-5 mb-5">
          <h3 className="text-white font-bold flex items-center gap-2 mb-5">
            <RefreshCw className="text-blue-400" />
            Dashboard Preferences
          </h3>

          <div className="flex justify-between items-center py-3 border-b border-slate-800">
            <div>
              <p className="text-sm text-white font-semibold">
                Auto Refresh
              </p>

              <p className="text-xs text-slate-500 mt-1">
                Automatically refresh dashboard data
              </p>
            </div>

            <button
              onClick={() => setAutoRefresh(!autoRefresh)}
              role="switch"
              aria-checked={autoRefresh}
              className={`w-12 h-6 rounded-full p-1 transition-colors ${
                autoRefresh
                  ? "bg-blue-600"
                  : "bg-slate-700"
              }`}
            >
              <span
                className={`block w-4 h-4 bg-white rounded-full transition-transform ${
                  autoRefresh
                    ? "translate-x-6"
                    : "translate-x-0"
                }`}
              />
            </button>
          </div>

          <div className="flex justify-between items-center py-4">
            <div>
              <p className="text-sm text-white font-semibold">
                Refresh Interval
              </p>

              <p className="text-xs text-slate-500 mt-1">
                Preferred refresh interval
              </p>
            </div>

            <select
              value={refreshInterval}
              onChange={(e) =>
                setRefreshInterval(e.target.value)
              }
              disabled={!autoRefresh}
              className="bg-slate-900 border border-slate-700 rounded-lg text-white text-sm p-2 disabled:opacity-40"
            >
              <option value="5">5 seconds</option>
              <option value="10">10 seconds</option>
              <option value="15">15 seconds</option>
              <option value="30">30 seconds</option>
            </select>
          </div>
        </div>

        {/* NOTIFICATION PREFERENCES */}
        <div className="bg-[#0A0F1C] border border-slate-800 rounded-2xl p-5 mb-5">
          <h3 className="text-white font-bold flex items-center gap-2 mb-5">
            <Bell className="text-orange-400" />
            Notification Preferences
          </h3>

          <div className="flex justify-between items-center">
            <div>
              <p className="text-sm text-white font-semibold">
                Emergency Notifications
              </p>

              <p className="text-xs text-slate-500 mt-1">
                Notification preference for new emergency alerts
              </p>
            </div>

            <button
              onClick={() =>
                setNotifications(!notifications)
              }
              role="switch"
              aria-checked={notifications}
              className={`w-12 h-6 rounded-full p-1 transition-colors ${
                notifications
                  ? "bg-blue-600"
                  : "bg-slate-700"
              }`}
            >
              <span
                className={`block w-4 h-4 bg-white rounded-full transition-transform ${
                  notifications
                    ? "translate-x-6"
                    : "translate-x-0"
                }`}
              />
            </button>
          </div>
        </div>

        {/* SYSTEM PROTECTION */}
        <div className="bg-blue-500/5 border border-blue-500/20 rounded-2xl p-5 mb-5">
          <div className="flex items-start gap-3">
            <ShieldCheck className="text-blue-400 shrink-0" />

            <div>
              <h3 className="text-white font-semibold">
                System Protection
              </h3>

              <p className="text-xs text-slate-400 mt-1">
                ARS Command Center monitoring preferences and system status.
              </p>
            </div>
          </div>
        </div>

        {/* ACCOUNT & SECURITY */}
        <div className="bg-[#0A0F1C] border border-slate-800 rounded-2xl p-5 mb-5">
          <h3 className="text-white font-bold flex items-center gap-2 mb-5">
            <LockKeyhole className="text-blue-400" />
            Account & Security
          </h3>

          <div className="flex justify-between items-center gap-4">
            <div>
              <p className="text-sm text-white font-semibold">
                Admin Logout
              </p>

              <p className="text-xs text-slate-500 mt-1">
                Securely sign out from ARS Command Center
              </p>
            </div>

            <button
              onClick={handleLogout}
              className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-red-500/10 border border-red-500/30 text-red-400 hover:bg-red-500 hover:text-white transition-all duration-200 font-semibold text-sm"
            >
              <LogOut size={17} />
              Logout
            </button>
          </div>
        </div>

        {/* FOOTER */}
        <p className="text-xs text-slate-500 flex items-center gap-2 mt-5">
          <Info size={14} />
          Preferences are currently stored in this page's state only.
        </p>

      </div>
    </div>
  );
};
