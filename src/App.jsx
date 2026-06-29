import { useEffect, useMemo, useState } from "react";
import {
  CalendarDays,
  Download,
  LogOut,
  Moon,
  Plus,
  RefreshCw,
  Sun,
  Target,
  Trash2,
  TrendingUp,
  Wallet
} from "lucide-react";
import {
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis
} from "recharts";
import { supabase } from "./supabaseClient";

const STORAGE_KEY = "investmentTracker.v1";

const defaultState = {
  settings: {
    initialCapital: 1000,
    currentCapital: 1000,
    targetCapital: 4615,
    monthlyProfitGoal: 1200,
    startDate: new Date().toISOString().slice(0, 10),
    monthlyInjectionDay: 1,
    monthlyInjectionAmount: 300,
    theme: "light"
  },
  logs: []
};

function loadLocalState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

function saveLocalState(state) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
}

function money(value) {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: 2
  }).format(Number(value || 0));
}

function pct(value) {
  return `${Number(value || 0).toFixed(1)}%`;
}

function todayISO() {
  return new Date().toISOString().slice(0, 10);
}

function currentMonthKey() {
  return new Date().toISOString().slice(0, 7);
}

function daysBetween(start, end) {
  const startDate = new Date(start);
  const endDate = new Date(end);

  return Math.max(
    0,
    Math.floor((endDate - startDate) / (1000 * 60 * 60 * 24))
  );
}

function nextInjectionDate(day) {
  const now = new Date();
  const year = now.getFullYear();
  const month = now.getMonth();
  const cappedDay = Math.min(Math.max(Number(day || 1), 1), 28);

  let date = new Date(year, month, cappedDay);

  if (date < new Date(now.toDateString())) {
    date = new Date(year, month + 1, cappedDay);
  }

  return date.toISOString().slice(0, 10);
}

function downloadText(filename, text, type = "application/json") {
  const blob = new Blob([text], { type });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");

  anchor.href = url;
  anchor.download = filename;
  anchor.click();

  URL.revokeObjectURL(url);
}

function toCSV(logs) {
  const rows = [["date", "grossProfit", "netProfit", "notes"]];

  logs.forEach((log) => {
    rows.push([
      log.date,
      log.grossProfit,
      log.netProfit,
      `"${String(log.notes || "").replaceAll('"', '""')}"`
    ]);
  });

  return rows.map((row) => row.join(",")).join("\n");
}

function StatCard({ title, value, subtitle, icon: Icon, tone = "neutral" }) {
  const toneClass =
    tone === "good"
      ? "text-emerald-600 dark:text-emerald-400"
      : tone === "bad"
        ? "text-red-600 dark:text-red-400"
        : "text-slate-900 dark:text-slate-100";

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900">
      <div className="flex items-center justify-between gap-3">
        <p className="text-sm text-slate-500 dark:text-slate-400">{title}</p>
        {Icon && <Icon className="h-5 w-5 text-slate-400" />}
      </div>

      <p className={`mt-2 text-2xl font-semibold ${toneClass}`}>{value}</p>

      {subtitle && (
        <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
          {subtitle}
        </p>
      )}
    </div>
  );
}

function ProgressBar({ value }) {
  const safeValue = Math.min(Math.max(value, 0), 100);

  return (
    <div className="mt-2 h-2 overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800">
      <div
        className="h-full rounded-full bg-emerald-500"
        style={{ width: `${safeValue}%` }}
      />
    </div>
  );
}

function AuthScreen() {
  const [mode, setMode] = useState("sign-in");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [authMessage, setAuthMessage] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleAuth(event) {
    event.preventDefault();

    setLoading(true);
    setAuthMessage("");

    const { error } = await (mode === "sign-up"
      ? supabase.auth.signUp({ email, password })
      : supabase.auth.signInWithPassword({ email, password }));

    if (error) {
      setAuthMessage(error.message);
    } else if (mode === "sign-up") {
      setAuthMessage(
        "Account created. If email confirmation is enabled, please check your inbox before signing in."
      );
    }

    setLoading(false);
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-slate-50 p-4 text-slate-900 dark:bg-slate-950 dark:text-slate-100">
      <form
        onSubmit={handleAuth}
        className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900"
      >
        <h1 className="text-2xl font-bold">Investment Tracker</h1>

        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
          Sign in to sync your tracker across devices.
        </p>

        <label className="mt-6 block text-sm" htmlFor="email">
          Email
        </label>
        <input
          id="email"
          type="email"
          required
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          className="mt-1 w-full rounded-xl border border-slate-200 bg-transparent p-2 dark:border-slate-700"
        />

        <label className="mt-4 block text-sm" htmlFor="password">
          Password
        </label>
        <input
          id="password"
          type="password"
          required
          minLength={6}
          value={password}
          onChange={(event) => setPassword(event.target.value)}
          className="mt-1 w-full rounded-xl border border-slate-200 bg-transparent p-2 dark:border-slate-700"
        />

        {authMessage && (
          <p className="mt-4 rounded-xl bg-slate-100 p-3 text-sm text-slate-600 dark:bg-slate-800 dark:text-slate-300">
            {authMessage}
          </p>
        )}

        <button
          type="submit"
          disabled={loading}
          className="mt-6 w-full rounded-2xl bg-emerald-600 px-4 py-2 text-white disabled:opacity-60"
        >
          {loading
            ? "Please wait..."
            : mode === "sign-in"
              ? "Sign In"
              : "Create Account"}
        </button>

        <button
          type="button"
          onClick={() => setMode(mode === "sign-in" ? "sign-up" : "sign-in")}
          className="mt-4 w-full text-sm text-slate-500 hover:text-slate-900 dark:hover:text-slate-100"
        >
          {mode === "sign-in"
            ? "Need to create your account?"
            : "Already have an account? Sign in"}
        </button>
      </form>
    </div>
  );
}

export default function App() {
  const [session, setSession] = useState(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [dataLoading, setDataLoading] = useState(true);
  const [saveStatus, setSaveStatus] = useState("Not saved yet");
  const [state, setState] = useState(defaultState);
  const [section, setSection] = useState("dashboard");
  const [form, setForm] = useState({
    date: todayISO(),
    grossProfit: "",
    notes: ""
  });

  useEffect(() => {
    async function initializeAuth() {
      const {
        data: { session: initialSession }
      } = await supabase.auth.getSession();

      setSession(initialSession);
      setAuthLoading(false);
    }

    initializeAuth();

    const {
      data: { subscription }
    } = supabase.auth.onAuthStateChange((_event, newSession) => {
      setSession(newSession);
    });

    return () => {
      subscription.unsubscribe();
    };
  }, []);

  useEffect(() => {
    async function loadCloudState() {
      if (!session?.user?.id) {
        setDataLoading(false);
        return;
      }

      setDataLoading(true);

      const { data, error } = await supabase
        .from("investment_tracker_state")
        .select("app_state")
        .eq("user_id", session.user.id)
        .maybeSingle();

      if (error) {
        setSaveStatus(`Load error: ${error.message}`);
        setDataLoading(false);
        return;
      }

      if (data?.app_state) {
        setState(data.app_state);
        saveLocalState(data.app_state);
        setSaveStatus("Cloud data loaded");
        setDataLoading(false);
        return;
      }

      const existingLocalState = loadLocalState();
      const initialState = existingLocalState || defaultState;

      const { error: insertError } = await supabase
        .from("investment_tracker_state")
        .insert({
          user_id: session.user.id,
          app_state: initialState
        });

      if (insertError) {
        setSaveStatus(`Initial save error: ${insertError.message}`);
      } else {
        setState(initialState);
        saveLocalState(initialState);
        setSaveStatus("Initial cloud record created");
      }

      setDataLoading(false);
    }

    loadCloudState();
  }, [session]);

  useEffect(() => {
    document.documentElement.classList.toggle(
      "dark",
      state.settings.theme === "dark"
    );
  }, [state.settings.theme]);

  useEffect(() => {
    if (!session?.user?.id || dataLoading) {
      return undefined;
    }

    setSaveStatus("Saving...");

    const saveTimer = window.setTimeout(async () => {
      saveLocalState(state);

      const { error } = await supabase
        .from("investment_tracker_state")
        .upsert(
          {
            user_id: session.user.id,
            app_state: state
          },
          {
            onConflict: "user_id"
          }
        );

      if (error) {
        setSaveStatus(`Save error: ${error.message}`);
      } else {
        setSaveStatus("Saved to cloud");
      }
    }, 700);

    return () => window.clearTimeout(saveTimer);
  }, [state, session, dataLoading]);

  const sortedLogs = useMemo(() => {
    return [...state.logs].sort((a, b) => b.date.localeCompare(a.date));
  }, [state.logs]);

  const todayLog = sortedLogs.find((log) => log.date === todayISO());

  const currentMonthLogs = sortedLogs.filter((log) =>
    log.date.startsWith(currentMonthKey())
  );

  const monthlyNetActual = currentMonthLogs.reduce(
    (sum, log) => sum + Number(log.netProfit || 0),
    0
  );

  const baselineGrossDaily = state.settings.currentCapital * 0.01083;
  const baselineNetDaily = baselineGrossDaily * 0.8;
  const projectedMonthlyNet = state.settings.currentCapital * 0.26;

  const dailyGross = Number(todayLog?.grossProfit || 0);
  const dailyNet = Number(todayLog?.netProfit || 0);

  const performance =
    dailyGross > baselineGrossDaily * 1.05
      ? "Overperforming"
      : dailyGross < baselineGrossDaily * 0.95
        ? "Underperforming"
        : "On Track";

  const performanceTone =
    performance === "Overperforming"
      ? "good"
      : performance === "Underperforming"
        ? "bad"
        : "neutral";

  const capitalPct =
    (state.settings.currentCapital / state.settings.targetCapital) * 100;

  const profitPct =
    (projectedMonthlyNet / state.settings.monthlyProfitGoal) * 100;

  const monthNumber =
    Math.floor(daysBetween(state.settings.startDate, todayISO()) / 30) + 1;

  const canWithdraw =
    monthNumber > 5 &&
    projectedMonthlyNet >= state.settings.monthlyProfitGoal &&
    state.settings.currentCapital >= state.settings.targetCapital * 0.9;

  const chartData = useMemo(() => {
    const orderedLogs = [...state.logs].sort((a, b) =>
      a.date.localeCompare(b.date)
    );

    return orderedLogs.reduce((accumulator, log) => {
      const previousCapital = accumulator.length
        ? accumulator[accumulator.length - 1].capital
        : Number(state.settings.initialCapital || 0);

      const nextCapital = previousCapital + Number(log.netProfit || 0);

      return [
        ...accumulator,
        {
          date: log.date.slice(5),
          capital: Number(nextCapital.toFixed(2)),
          netProfit: Number(log.netProfit || 0)
        }
      ];
    }, []);
  }, [state.logs, state.settings.initialCapital]);

  function addLog(event) {
    event.preventDefault();

    const gross = Number(form.grossProfit || 0);
    const net = gross * 0.8;

    const nextLogs = state.logs.filter((log) => log.date !== form.date);

    nextLogs.push({
      date: form.date,
      grossProfit: gross,
      netProfit: net,
      notes: form.notes
    });

    setState({
      ...state,
      logs: nextLogs
    });

    setForm({
      date: todayISO(),
      grossProfit: "",
      notes: ""
    });
  }

  function updateSettings(key, value) {
    setState({
      ...state,
      settings: {
        ...state.settings,
        [key]: value
      }
    });
  }

  async function signOut() {
    await supabase.auth.signOut();
    setSession(null);
  }

  function resetData() {
    const confirmed = window.confirm("Reset all tracker data?");

    if (confirmed) {
      setState(defaultState);
    }
  }

  if (authLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50 text-slate-900 dark:bg-slate-950 dark:text-slate-100">
        <p>Loading...</p>
      </div>
    );
  }

  if (!session) {
    return <AuthScreen />;
  }

  if (dataLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50 text-slate-900 dark:bg-slate-950 dark:text-slate-100">
        <div className="flex items-center gap-2">
          <RefreshCw className="h-4 w-4 animate-spin" />
          <p>Loading your tracker...</p>
        </div>
      </div>
    );
  }

  const navItems = [
    ["dashboard", "Dashboard"],
    ["log", "Daily Log"],
    ["reports", "History & Reports"],
    ["settings", "Settings"]
  ];

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 dark:bg-slate-950 dark:text-slate-100">
      <div className="mx-auto max-w-6xl p-4 sm:p-6">
        <header className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-2xl font-bold tracking-tight">
              Investment Tracker
            </h1>
            <p className="text-sm text-slate-500 dark:text-slate-400">
              Simple daily tracking with cloud sync.
            </p>
            <p className="mt-1 text-xs text-slate-400">
              {saveStatus} · {session.user.email}
            </p>
          </div>

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() =>
                updateSettings(
                  "theme",
                  state.settings.theme === "dark" ? "light" : "dark"
                )
              }
              className="inline-flex items-center justify-center gap-2 rounded-2xl border border-slate-200 bg-white px-4 py-2 text-sm shadow-sm dark:border-slate-800 dark:bg-slate-900"
            >
              {state.settings.theme === "dark" ? (
                <Sun className="h-4 w-4" />
              ) : (
                <Moon className="h-4 w-4" />
              )}
              Toggle mode
            </button>

            <button
              type="button"
              onClick={signOut}
              className="inline-flex items-center justify-center gap-2 rounded-2xl border border-slate-200 bg-white px-4 py-2 text-sm shadow-sm dark:border-slate-800 dark:bg-slate-900"
            >
              <LogOut className="h-4 w-4" />
              Sign out
            </button>
          </div>
        </header>

        <nav className="mb-6 grid grid-cols-2 gap-2 rounded-2xl bg-slate-100 p-2 dark:bg-slate-900 sm:grid-cols-4">
          {navItems.map(([key, label]) => (
            <button
              key={key}
              type="button"
              onClick={() => setSection(key)}
              className={`rounded-xl px-3 py-2 text-sm ${
                section === key
                  ? "bg-white shadow-sm dark:bg-slate-800"
                  : "text-slate-500"
              }`}
            >
              {label}
            </button>
          ))}
        </nav>

        {section === "dashboard" && (
          <main className="space-y-6">
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <StatCard
                title="Current Capital"
                value={money(state.settings.currentCapital)}
                subtitle={`${pct(capitalPct)} of ${money(
                  state.settings.targetCapital
                )} target`}
                icon={Wallet}
              />

              <StatCard
                title="Daily Gross Profit"
                value={money(dailyGross)}
                subtitle={`Baseline: ${money(baselineGrossDaily)}`}
                icon={TrendingUp}
                tone={dailyGross >= baselineGrossDaily ? "good" : "bad"}
              />

              <StatCard
                title="Daily Net Profit"
                value={money(dailyNet)}
                subtitle="After 20% cost"
                icon={Target}
                tone={dailyNet >= baselineNetDaily ? "good" : "bad"}
              />

              <StatCard
                title="Monthly Net Profit"
                value={money(monthlyNetActual)}
                subtitle={`Projected: ${money(projectedMonthlyNet)}`}
                icon={CalendarDays}
              />
            </div>

            <div className="grid gap-4 lg:grid-cols-3">
              <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900">
                <p className="text-sm text-slate-500">
                  Performance Indicator
                </p>
                <p
                  className={`mt-2 text-2xl font-semibold ${
                    performanceTone === "good"
                      ? "text-emerald-600"
                      : performanceTone === "bad"
                        ? "text-red-600"
                        : ""
                  }`}
                >
                  {performance}
                </p>
                <p className="mt-1 text-xs text-slate-500">
                  Compared to baseline gross daily yield of 1.083%.
                </p>
              </div>

              <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900">
                <p className="text-sm text-slate-500">Capital Tracker</p>
                <p className="mt-2 font-semibold">
                  {money(state.settings.currentCapital)} /{" "}
                  {money(state.settings.targetCapital)}
                </p>
                <ProgressBar value={capitalPct} />
              </div>

              <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900">
                <p className="text-sm text-slate-500">
                  Profit Target Tracker
                </p>
                <p className="mt-2 font-semibold">
                  {money(projectedMonthlyNet)} /{" "}
                  {money(state.settings.monthlyProfitGoal)}
                </p>
                <ProgressBar value={profitPct} />
                <p className="mt-1 text-xs text-slate-500">
                  {pct(profitPct)} complete
                </p>
              </div>
            </div>

            <div className="grid gap-4 lg:grid-cols-2">
              <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900">
                <p className="text-sm text-slate-500">Injection Scheduler</p>
                <p className="mt-2 text-xl font-semibold">
                  Next injection:{" "}
                  {nextInjectionDate(state.settings.monthlyInjectionDay)}
                </p>
                <p className="mt-1 text-sm text-slate-500">
                  Recommended amount:{" "}
                  {money(state.settings.monthlyInjectionAmount)}
                </p>
              </div>

              <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900">
                <p className="text-sm text-slate-500">Withdrawal Indicator</p>
                <p
                  className={`mt-2 text-xl font-semibold ${
                    canWithdraw ? "text-emerald-600" : "text-red-600"
                  }`}
                >
                  {canWithdraw
                    ? "Safe to consider withdrawal"
                    : "Do not withdraw yet"}
                </p>
                <p className="mt-1 text-sm text-slate-500">
                  After Month 5: recommended range is $600–$700/month.
                </p>
              </div>
            </div>
          </main>
        )}

        {section === "log" && (
          <main className="grid gap-6 lg:grid-cols-[360px_1fr]">
            <form
              onSubmit={addLog}
              className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900"
            >
              <h2 className="mb-4 text-lg font-semibold">
                Add Today&apos;s Entry
              </h2>

              <label className="text-sm" htmlFor="date">
                Date
              </label>
              <input
                id="date"
                type="date"
                value={form.date}
                onChange={(event) =>
                  setForm({ ...form, date: event.target.value })
                }
                className="mb-3 mt-1 w-full rounded-xl border border-slate-200 bg-transparent p-2 dark:border-slate-700"
              />

              <label className="text-sm" htmlFor="gross-profit">
                Gross Profit
              </label>
              <input
                id="gross-profit"
                type="number"
                step="0.01"
                value={form.grossProfit}
                onChange={(event) =>
                  setForm({ ...form, grossProfit: event.target.value })
                }
                className="mb-3 mt-1 w-full rounded-xl border border-slate-200 bg-transparent p-2 dark:border-slate-700"
                placeholder="e.g. 25"
              />

              <label className="text-sm" htmlFor="notes">
                Notes
              </label>
              <textarea
                id="notes"
                value={form.notes}
                onChange={(event) =>
                  setForm({ ...form, notes: event.target.value })
                }
                className="mb-4 mt-1 w-full rounded-xl border border-slate-200 bg-transparent p-2 dark:border-slate-700"
                placeholder="Optional note"
              />

              <button className="inline-flex w-full items-center justify-center gap-2 rounded-2xl bg-emerald-600 px-4 py-2 text-white">
                <Plus className="h-4 w-4" />
                Save Entry
              </button>
            </form>

            <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900">
              <div className="border-b border-slate-200 p-4 dark:border-slate-800">
                <h2 className="text-lg font-semibold">Last 30 Days</h2>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="bg-slate-50 text-slate-500 dark:bg-slate-800">
                    <tr>
                      <th className="p-3">Date</th>
                      <th className="p-3">Gross</th>
                      <th className="p-3">Net</th>
                      <th className="p-3">Notes</th>
                    </tr>
                  </thead>

                  <tbody>
                    {sortedLogs.slice(0, 30).map((log) => (
                      <tr
                        key={log.date}
                        className="border-t border-slate-100 dark:border-slate-800"
                      >
                        <td className="p-3">{log.date}</td>
                        <td className="p-3">{money(log.grossProfit)}</td>
                        <td className="p-3">{money(log.netProfit)}</td>
                        <td className="p-3 text-slate-500">{log.notes}</td>
                      </tr>
                    ))}

                    {!sortedLogs.length && (
                      <tr>
                        <td className="p-4 text-slate-500" colSpan={4}>
                          No entries yet.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </main>
        )}

        {section === "reports" && (
          <main className="space-y-4">
            <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900">
              <h2 className="mb-4 text-lg font-semibold">
                Capital Growth Chart
              </h2>

              <div className="h-72">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={chartData}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="date" />
                    <YAxis />
                    <Tooltip />
                    <Line
                      type="monotone"
                      dataKey="capital"
                      stroke="#10b981"
                      strokeWidth={2}
                      dot={false}
                    />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() =>
                  downloadText(
                    "investment-backup.json",
                    JSON.stringify(state, null, 2)
                  )
                }
                className="inline-flex items-center gap-2 rounded-2xl border border-slate-200 bg-white px-4 py-2 text-sm shadow-sm dark:border-slate-800 dark:bg-slate-900"
              >
                <Download className="h-4 w-4" />
                Backup JSON
              </button>

              <button
                type="button"
                onClick={() =>
                  downloadText(
                    "investment-log.csv",
                    toCSV(state.logs),
                    "text/csv"
                  )
                }
                className="inline-flex items-center gap-2 rounded-2xl border border-slate-200 bg-white px-4 py-2 text-sm shadow-sm dark:border-slate-800 dark:bg-slate-900"
              >
                <Download className="h-4 w-4" />
                Export CSV
              </button>
            </div>
          </main>
        )}

        {section === "settings" && (
          <main className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900">
            <h2 className="mb-4 text-lg font-semibold">Settings</h2>

            <div className="grid gap-4 sm:grid-cols-2">
              <label className="text-sm" htmlFor="initial-capital">
                Initial Capital
                <input
                  id="initial-capital"
                  type="number"
                  value={state.settings.initialCapital}
                  onChange={(event) =>
                    updateSettings("initialCapital", Number(event.target.value))
                  }
                  className="mt-1 w-full rounded-xl border border-slate-200 bg-transparent p-2 dark:border-slate-700"
                />
              </label>

              <label className="text-sm" htmlFor="current-capital">
                Current Capital
                <input
                  id="current-capital"
                  type="number"
                  value={state.settings.currentCapital}
                  onChange={(event) =>
                    updateSettings("currentCapital", Number(event.target.value))
                  }
                  className="mt-1 w-full rounded-xl border border-slate-200 bg-transparent p-2 dark:border-slate-700"
                />
              </label>

              <label className="text-sm" htmlFor="target-capital">
                Target Capital
                <input
                  id="target-capital"
                  type="number"
                  value={state.settings.targetCapital}
                  onChange={(event) =>
                    updateSettings("targetCapital", Number(event.target.value))
                  }
                  className="mt-1 w-full rounded-xl border border-slate-200 bg-transparent p-2 dark:border-slate-700"
                />
              </label>

              <label className="text-sm" htmlFor="monthly-profit-goal">
                Monthly Profit Goal
                <input
                  id="monthly-profit-goal"
                  type="number"
                  value={state.settings.monthlyProfitGoal}
                  onChange={(event) =>
                    updateSettings(
                      "monthlyProfitGoal",
                      Number(event.target.value)
                    )
                  }
                  className="mt-1 w-full rounded-xl border border-slate-200 bg-transparent p-2 dark:border-slate-700"
                />
              </label>

              <label className="text-sm" htmlFor="monthly-injection-day">
                Monthly Injection Day
                <input
                  id="monthly-injection-day"
                  type="number"
                  min="1"
                  max="28"
                  value={state.settings.monthlyInjectionDay}
                  onChange={(event) =>
                    updateSettings(
                      "monthlyInjectionDay",
                      Number(event.target.value)
                    )
                  }
                  className="mt-1 w-full rounded-xl border border-slate-200 bg-transparent p-2 dark:border-slate-700"
                />
              </label>

              <label className="text-sm" htmlFor="monthly-injection-amount">
                Monthly Injection Amount
                <input
                  id="monthly-injection-amount"
                  type="number"
                  value={state.settings.monthlyInjectionAmount}
                  onChange={(event) =>
                    updateSettings(
                      "monthlyInjectionAmount",
                      Number(event.target.value)
                    )
                  }
                  className="mt-1 w-full rounded-xl border border-slate-200 bg-transparent p-2 dark:border-slate-700"
                />
              </label>

              <label className="text-sm" htmlFor="start-date">
                Start Date
                <input
                  id="start-date"
                  type="date"
                  value={state.settings.startDate}
                  onChange={(event) =>
                    updateSettings("startDate", event.target.value)
                  }
                  className="mt-1 w-full rounded-xl border border-slate-200 bg-transparent p-2 dark:border-slate-700"
                />
              </label>
            </div>

            <button
              type="button"
              onClick={resetData}
              className="mt-6 inline-flex items-center gap-2 rounded-2xl bg-red-600 px-4 py-2 text-sm text-white"
            >
              <Trash2 className="h-4 w-4" />
              Reset All Data
            </button>
          </main>
        )}
      </div>
    </div>
  );
}