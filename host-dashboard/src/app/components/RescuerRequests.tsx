
import { FC, useEffect, useState, useRef } from "react";
import {
  Users,
  Clock,
  CheckCircle,
  XCircle,
  RefreshCw,
  ShieldCheck,
} from "lucide-react";

const BACKEND_API = "http://localhost:5000";

interface RescuerRequest {
  _id: string;
  name: string;
  userId: string;
  phone: string;
  status: "PENDING" | "ACCEPTED" | "DECLINED";
  requestedAt: string;
}

export const RescuerRequests: FC = () => {
  const [requests, setRequests] = useState<RescuerRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [processingId, setProcessingId] = useState<string | null>(null);
  const [filter, setFilter] = useState("PENDING");
  const [error, setError] = useState("");

  const isMounted = useRef(true);

  // ============================================
  // FETCH RESCUER REQUESTS
  // ============================================

  const fetchRequests = async (showLoader = false) => {
    const controller = new AbortController();

    const timeoutId = window.setTimeout(() => {
      controller.abort();
    }, 8000);

    try {
      if (showLoader) {
        setLoading(true);
      }

      setError("");

      const response = await fetch(
        `${BACKEND_API}/admin/rescuer-requests`,
        {
          method: "GET",
          headers: {
            Accept: "application/json",
          },
          signal: controller.signal,
        }
      );

      const responseText = await response.text();

      let result: any;

      try {
        result = JSON.parse(responseText);
      } catch {
        throw new Error(
          `Backend returned an invalid response. HTTP ${response.status}`
        );
      }

      if (!response.ok) {
        throw new Error(
          result.message || `Server error: ${response.status}`
        );
      }

      if (!result.success || !Array.isArray(result.requests)) {
        throw new Error(
          result.message || "Invalid response from backend"
        );
      }

      if (!isMounted.current) return;

      setRequests(result.requests);

    } catch (err) {
      if (!isMounted.current) return;

      console.error("Rescuer requests fetch error:", err);

      if (err instanceof Error && err.name === "AbortError") {
        setError(
          "Backend request timed out. Check whether the backend and MongoDB are running."
        );
      } else {
        setError(
          err instanceof Error
            ? err.message
            : "Unable to connect to backend"
        );
      }
    } finally {
      window.clearTimeout(timeoutId);

      if (isMounted.current) {
        setLoading(false);
        setRefreshing(false);
      }
    }
  };

  // ============================================
  // AUTO REFRESH
  // ============================================

  useEffect(() => {
    isMounted.current = true;

    fetchRequests(true);

    const interval = window.setInterval(() => {
      fetchRequests(false);
    }, 10000);

    return () => {
      isMounted.current = false;
      window.clearInterval(interval);
    };
  }, []);

  // ============================================
  // ACCEPT / DECLINE REQUEST
  // ============================================

  const handleDecision = async (
    requestId: string,
    decision: "accept" | "decline"
  ) => {
    const action = decision === "accept" ? "approve" : "decline";

    const confirmed = window.confirm(
      `Are you sure you want to ${action} this rescuer?`
    );

    if (!confirmed) return;

    try {
      setProcessingId(requestId);

      const response = await fetch(
        `${BACKEND_API}/admin/rescuer-requests/${requestId}/${decision}`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Accept: "application/json",
          },
        }
      );

      const result = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(
          result.message || "Unable to process request"
        );
      }

      window.alert(
        result.message || `Rescuer ${action}d successfully!`
      );

      await fetchRequests(false);

    } catch (err) {
      console.error("Request decision error:", err);

      window.alert(
        err instanceof Error
          ? err.message
          : "Unable to process request"
      );
    } finally {
      if (isMounted.current) {
        setProcessingId(null);
      }
    }
  };

  // ============================================
  // COUNTS
  // ============================================

  const pendingCount = requests.filter(
    (request) => request.status === "PENDING"
  ).length;

  const acceptedCount = requests.filter(
    (request) => request.status === "ACCEPTED"
  ).length;

  const declinedCount = requests.filter(
    (request) => request.status === "DECLINED"
  ).length;

  const filteredRequests =
    filter === "ALL"
      ? requests
      : requests.filter(
          (request) => request.status === filter
        );

  // ============================================
  // DATE FORMAT
  // ============================================

  const formatDate = (date: string) => {
    if (!date) return "Date unavailable";

    const parsedDate = new Date(date);

    if (Number.isNaN(parsedDate.getTime())) {
      return "Date unavailable";
    }

    return parsedDate.toLocaleString("en-IN", {
      dateStyle: "medium",
      timeStyle: "short",
    });
  };

  // ============================================
  // MAIN UI
  // ============================================

  return (
    <div className="flex-1 overflow-y-auto bg-[#060913] p-6 md:p-8">
      <div className="max-w-7xl mx-auto space-y-7">

        {/* PAGE HEADER */}
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2">
              <ShieldCheck className="w-6 h-6 text-blue-400" />

              <h1 className="text-2xl font-bold text-white">
                Rescuer Requests
              </h1>
            </div>

            <p className="text-sm text-slate-400 mt-2">
              Review and manage new rescuer registration applications
            </p>
          </div>

          <button
            disabled={refreshing || loading}
            onClick={() => {
              setRefreshing(true);
              fetchRequests(true);
            }}
            className="flex items-center gap-2 px-4 py-2.5 rounded-lg bg-blue-600/10 border border-blue-500/30 text-blue-400 hover:bg-blue-600/20 transition disabled:opacity-50"
          >
            <RefreshCw
              className={`w-4 h-4 ${
                refreshing || loading ? "animate-spin" : ""
              }`}
            />
            Refresh
          </button>
        </div>

        {/* SUMMARY CARDS */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">

          <div className="rounded-xl border border-yellow-500/20 bg-[#0A0F1C] p-5">
            <div className="flex items-center justify-between">
              <p className="text-sm text-slate-400">
                Pending Requests
              </p>
              <Clock className="w-5 h-5 text-yellow-400" />
            </div>

            <p className="text-3xl font-bold text-yellow-400 mt-3">
              {pendingCount}
            </p>
          </div>

          <div className="rounded-xl border border-green-500/20 bg-[#0A0F1C] p-5">
            <div className="flex items-center justify-between">
              <p className="text-sm text-slate-400">
                Approved
              </p>
              <CheckCircle className="w-5 h-5 text-green-400" />
            </div>

            <p className="text-3xl font-bold text-green-400 mt-3">
              {acceptedCount}
            </p>
          </div>

          <div className="rounded-xl border border-red-500/20 bg-[#0A0F1C] p-5">
            <div className="flex items-center justify-between">
              <p className="text-sm text-slate-400">
                Declined
              </p>
              <XCircle className="w-5 h-5 text-red-400" />
            </div>

            <p className="text-3xl font-bold text-red-400 mt-3">
              {declinedCount}
            </p>
          </div>

        </div>

        {/* FILTERS */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-bold text-white">
              Registration Applications
            </h2>

            <p className="text-xs text-slate-500 mt-1">
              {filteredRequests.length} request(s) displayed
            </p>
          </div>

          <div className="flex flex-wrap gap-2">
            {["PENDING", "ACCEPTED", "DECLINED", "ALL"].map(
              (item) => (
                <button
                  key={item}
                  onClick={() => setFilter(item)}
                  className={`px-3 py-2 rounded-lg text-xs font-bold transition ${
                    filter === item
                      ? "bg-blue-600 text-white"
                      : "bg-slate-900 border border-slate-700 text-slate-400 hover:text-white"
                  }`}
                >
                  {item}
                </button>
              )
            )}
          </div>
        </div>

        {/* REQUEST LIST */}
        {loading ? (
          <div className="flex justify-center items-center py-20 text-slate-400">
            <RefreshCw className="w-5 h-5 animate-spin mr-2" />
            Connecting to backend...
          </div>
        ) : error ? (
          <div className="rounded-xl border border-red-500/30 bg-red-500/10 p-6">
            <div className="flex items-center gap-2 text-red-400 font-semibold">
              <XCircle className="w-5 h-5" />
              Unable to load rescuer requests
            </div>

            <p className="text-sm text-red-300 mt-3">
              {error}
            </p>

            <button
              onClick={() => {
                setRefreshing(true);
                fetchRequests(true);
              }}
              className="mt-4 px-4 py-2 rounded-lg bg-red-600 text-white text-sm hover:bg-red-500"
            >
              Try Again
            </button>
          </div>
        ) : filteredRequests.length === 0 ? (
          <div className="rounded-xl border border-slate-800 bg-[#0A0F1C] p-12 text-center">
            <Users className="w-10 h-10 text-slate-600 mx-auto mb-3" />

            <h3 className="text-white font-semibold">
              No {filter === "ALL" ? "" : filter.toLowerCase()} requests
            </h3>

            <p className="text-sm text-slate-500 mt-2">
              Registration applications will appear here.
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            {filteredRequests.map((request) => (
              <div
                key={request._id}
                className="rounded-xl border border-slate-800 bg-[#0A0F1C] p-5 hover:border-blue-500/30 transition"
              >
                <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-5">

                  <div className="flex items-start gap-4">
                    <div className="w-12 h-12 shrink-0 rounded-xl bg-blue-500/10 border border-blue-500/20 flex items-center justify-center">
                      <Users className="w-6 h-6 text-blue-400" />
                    </div>

                    <div>
                      <h3 className="text-white font-bold text-lg">
                        {request.name}
                      </h3>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-8 gap-y-2 mt-3">

                        <p className="text-sm text-slate-400">
                          User ID:{" "}
                          <span className="text-blue-400 font-semibold">
                            {request.userId}
                          </span>
                        </p>

                        <p className="text-sm text-slate-400">
                          Phone:{" "}
                          <span className="text-slate-200">
                            {request.phone}
                          </span>
                        </p>

                        <p className="text-xs text-slate-500 sm:col-span-2">
                          Requested: {formatDate(request.requestedAt)}
                        </p>

                      </div>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-3">

                    <span
                      className={`px-3 py-1.5 rounded-full text-xs font-bold border ${
                        request.status === "PENDING"
                          ? "bg-yellow-500/10 text-yellow-400 border-yellow-500/20"
                          : request.status === "ACCEPTED"
                          ? "bg-green-500/10 text-green-400 border-green-500/20"
                          : "bg-red-500/10 text-red-400 border-red-500/20"
                      }`}
                    >
                      {request.status}
                    </span>

                    {request.status === "PENDING" && (
                      <>
                        <button
                          disabled={processingId === request._id}
                          onClick={() =>
                            handleDecision(request._id, "accept")
                          }
                          className="flex items-center gap-2 px-4 py-2 rounded-lg bg-green-600 text-white text-sm font-semibold hover:bg-green-500 disabled:opacity-50 transition"
                        >
                          <CheckCircle className="w-4 h-4" />
                          Accept
                        </button>

                        <button
                          disabled={processingId === request._id}
                          onClick={() =>
                            handleDecision(request._id, "decline")
                          }
                          className="flex items-center gap-2 px-4 py-2 rounded-lg bg-red-600/10 border border-red-500/30 text-red-400 text-sm font-semibold hover:bg-red-600 hover:text-white disabled:opacity-50 transition"
                        >
                          <XCircle className="w-4 h-4" />
                          Decline
                        </button>
                      </>
                    )}

                    {processingId === request._id && (
                      <span className="text-xs text-blue-400">
                        Processing...
                      </span>
                    )}

                  </div>
                </div>
              </div>
            ))}
          </div>
        )}

      </div>
    </div>
  );
};
