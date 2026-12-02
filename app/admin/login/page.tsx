"use client";

import type React from "react";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  CalendarDays,
  ClipboardCheck,
  Clock,
  Download,
  Eye,
  EyeOff,
  Loader2,
  Lock,
  Mail,
  Share,
  SquarePlus,
  Users,
  Wallet,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Alert, AlertDescription } from "@/components/ui/alert";

type BeforeInstallPromptEvent = Event & {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
};

const FEATURES = [
  {
    icon: Clock,
    title: "Attendance & Timekeeping",
    text: "Daily logs, tardiness, and overtime.",
  },
  {
    icon: CalendarDays,
    title: "Leave Management",
    text: "Requests, approvals, and leave credits.",
  },
  {
    icon: Wallet,
    title: "Payroll",
    text: "Payslips and 13th month pay.",
  },
  {
    icon: ClipboardCheck,
    title: "Performance & Clearance",
    text: "Evaluations, COE, and employee clearance.",
  },
];

// True kapag tumatakbo bilang installed app (standalone).
function useIsPwa() {
  const [isPwa, setIsPwa] = useState(false);

  useEffect(() => {
    const modes = [
      "standalone",
      "fullscreen",
      "minimal-ui",
      "window-controls-overlay",
    ];
    const queries = modes.map((m) => window.matchMedia(`(display-mode: ${m})`));

    const check = () =>
      setIsPwa(
        queries.some((q) => q.matches) ||
          (window.navigator as Navigator & { standalone?: boolean })
            .standalone === true,
      );

    check();
    queries.forEach((q) => q.addEventListener("change", check));
    return () => queries.forEach((q) => q.removeEventListener("change", check));
  }, []);

  return isPwa;
}

function Brand({ light = false }: { light?: boolean }) {
  return (
    <div className="flex items-center gap-3">
      <div
        className={`flex h-12 w-12 items-center justify-center rounded-2xl ${
          light
            ? "bg-white/10 text-white ring-1 ring-white/20"
            : "bg-indigo-50 text-indigo-700"
        }`}
      >
        <Users size={24} aria-hidden="true" />
      </div>
      <div>
        <p
          className={`text-xl font-bold leading-tight tracking-wide ${
            light ? "text-white" : "text-slate-950"
          }`}
        >
          HRIS
        </p>
        <p
          className={`text-xs ${light ? "text-indigo-200" : "text-slate-500"}`}
        >
          Human Resource Information System
        </p>
      </div>
    </div>
  );
}

export default function AdminLoginPage() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [deferredPrompt, setDeferredPrompt] =
    useState<BeforeInstallPromptEvent | null>(null);
  const [isIos, setIsIos] = useState(false);
  const router = useRouter();
  const isPwa = useIsPwa();

  useEffect(() => {
    const onPrompt = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e as BeforeInstallPromptEvent);
    };
    const onInstalled = () => setDeferredPrompt(null);

    window.addEventListener("beforeinstallprompt", onPrompt);
    window.addEventListener("appinstalled", onInstalled);
    setIsIos(/iphone|ipad|ipod/i.test(window.navigator.userAgent));

    return () => {
      window.removeEventListener("beforeinstallprompt", onPrompt);
      window.removeEventListener("appinstalled", onInstalled);
    };
  }, []);

  const handleInstall = async () => {
    if (!deferredPrompt) return;
    await deferredPrompt.prompt();
    await deferredPrompt.userChoice;
    setDeferredPrompt(null);
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      const response = await fetch("/api/admin/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ identifier: email.trim(), password }),
      });

      const data = await response.json();

      if (!response.ok) {
        setError(data.message || "Unable to sign in with those credentials.");
        setLoading(false);
        return;
      }

      localStorage.setItem("adminSessionActive", "1");
      setSuccess(true);
      router.push("/admin/dashboard");
    } catch {
      setError("Login failed. Please try again.");
      setLoading(false);
    }
  };

  // Ipakita lang ang install option kung hindi pa installed at puwedeng i-install.
  const showInstall = !isPwa && (deferredPrompt !== null || isIos);

  const inputClass =
    "h-12 rounded-xl border-slate-200 bg-white pl-11 text-slate-900 placeholder:text-slate-400 focus-visible:ring-indigo-600";

  return (
    <main className="flex min-h-screen items-center justify-center bg-slate-100 px-4 py-8 sm:px-6">
      <div className="grid w-full max-w-5xl overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-2xl shadow-slate-900/10 lg:min-h-[640px] lg:grid-cols-2">
        {/* Brand panel (desktop lang) */}
        <section className="relative hidden flex-col justify-between overflow-hidden bg-gradient-to-br from-indigo-950 via-indigo-900 to-blue-800 p-12 lg:flex">
          <div className="absolute -right-24 -top-24 h-72 w-72 rounded-full bg-sky-400/20 blur-3xl" />
          <div className="absolute -bottom-24 -left-24 h-72 w-72 rounded-full bg-violet-500/20 blur-3xl" />

          <div className="relative">
            <Brand light />
          </div>

          <div className="relative">
            <h1 className="text-4xl font-bold leading-tight tracking-tight text-white">
              Your people, all in one place.
            </h1>
            <ul className="mt-8 space-y-5">
              {FEATURES.map(({ icon: Icon, title, text }) => (
                <li key={title} className="flex items-start gap-4">
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white/10 text-sky-200 ring-1 ring-white/15">
                    <Icon size={19} aria-hidden="true" />
                  </span>
                  <span>
                    <span className="block text-sm font-semibold text-white">
                      {title}
                    </span>
                    <span className="block text-sm text-indigo-200">
                      {text}
                    </span>
                  </span>
                </li>
              ))}
            </ul>
          </div>

          <p className="relative text-xs text-indigo-300">
            Authorized personnel only.
          </p>
        </section>

        {/* Login form */}
        <section className="flex items-center justify-center px-6 py-10 sm:px-12">
          <div className="w-full max-w-sm">
            <div className="mb-8 lg:hidden">
              <Brand />
            </div>

            <div className="mb-7">
              <h2 className="text-3xl font-bold tracking-tight text-slate-950">
                Welcome back
              </h2>
              <p className="mt-2 text-sm leading-6 text-slate-500">
                Sign in to your HRIS account to continue.
              </p>
            </div>

            <form onSubmit={handleLogin} className="space-y-5">
              {error && (
                <Alert variant="destructive">
                  <AlertDescription>{error}</AlertDescription>
                </Alert>
              )}

              <div className="space-y-2">
                <label
                  htmlFor="email"
                  className="text-sm font-semibold text-slate-700"
                >
                  Email address
                </label>
                <div className="relative">
                  <Mail
                    size={18}
                    aria-hidden="true"
                    className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-slate-400"
                  />
                  <Input
                    id="email"
                    name="email"
                    type="email"
                    inputMode="email"
                    autoComplete="username"
                    placeholder="you@company.com"
                    value={email}
                    onChange={(event) => setEmail(event.target.value)}
                    disabled={loading}
                    required
                    className={inputClass}
                  />
                </div>
              </div>

              <div className="space-y-2">
                <label
                  htmlFor="password"
                  className="text-sm font-semibold text-slate-700"
                >
                  Password
                </label>
                <div className="relative">
                  <Lock
                    size={18}
                    aria-hidden="true"
                    className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-slate-400"
                  />
                  <Input
                    id="password"
                    name="password"
                    type={showPassword ? "text" : "password"}
                    autoComplete="current-password"
                    placeholder="Enter your password"
                    value={password}
                    onChange={(event) => setPassword(event.target.value)}
                    disabled={loading}
                    required
                    className={`${inputClass} pr-12`}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((v) => !v)}
                    aria-label={
                      showPassword ? "Hide password" : "Show password"
                    }
                    className="absolute right-2 top-1/2 -translate-y-1/2 rounded-lg p-2 text-slate-400 hover:text-slate-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-600"
                  >
                    {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                  </button>
                </div>
              </div>

              <Button
                type="submit"
                className="h-12 w-full rounded-xl bg-indigo-700 text-base font-semibold text-white shadow-lg shadow-indigo-900/20 transition hover:bg-indigo-800"
                disabled={loading || !email.trim() || !password}
              >
                {loading ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    {success ? "Opening your workspace..." : "Signing in..."}
                  </>
                ) : (
                  <>
                    Sign in
                    <ArrowRight className="ml-2 h-4 w-4" />
                  </>
                )}
              </Button>
            </form>

            {/* Optional: install the HRIS app */}
            {showInstall && (
              <div className="mt-6 border-t border-slate-100 pt-6">
                {deferredPrompt ? (
                  <Button
                    type="button"
                    variant="outline"
                    onClick={handleInstall}
                    disabled={loading}
                    className="h-11 w-full rounded-xl border-slate-200 text-sm font-semibold text-slate-700 hover:bg-slate-50"
                  >
                    <Download className="mr-2 h-4 w-4" />
                    Install HRIS app
                  </Button>
                ) : (
                  <p className="flex flex-wrap items-center justify-center gap-1 text-center text-xs leading-5 text-slate-500">
                    Install on iPhone: tap{" "}
                    <Share size={14} aria-label="Share" /> then{" "}
                    <SquarePlus size={14} aria-label="Add to Home Screen" /> Add
                    to Home Screen.
                  </p>
                )}
              </div>
            )}

            <p className="mt-8 text-center text-xs leading-5 text-slate-400">
              Access is limited to accounts authorized by your administrator.
            </p>
          </div>
        </section>
      </div>
    </main>
  );
}
