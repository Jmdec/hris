// components/admin/hr-page-shell.tsx
import type { LucideIcon } from "lucide-react";
import type { ReactNode } from "react";

/* Shared look for the HR pages: gradient header, stat chips, pills, tabs. */

export type PillTone = "green" | "amber" | "red" | "blue" | "slate" | "purple";

const TONES: Record<PillTone, string> = {
  green: "border-green-200 bg-green-100 text-green-800",
  amber: "border-amber-200 bg-amber-100 text-amber-800",
  red: "border-red-200 bg-red-100 text-red-800",
  blue: "border-blue-200 bg-blue-100 text-blue-800",
  slate: "border-slate-200 bg-slate-100 text-slate-700",
  purple: "border-purple-200 bg-purple-100 text-purple-800",
};

export function Pill({
  tone = "slate",
  children,
}: {
  tone?: PillTone;
  children: ReactNode;
}) {
  return (
    <span
      className={`inline-flex items-center whitespace-nowrap rounded-full border px-2 py-0.5 text-[11px] font-medium ${TONES[tone]}`}
    >
      {children}
    </span>
  );
}

export const TH =
  "whitespace-nowrap border border-slate-300 bg-slate-100 px-3 py-2 text-left text-[11px] font-bold uppercase tracking-wide text-slate-700";
export const TD = "border border-slate-200 px-3 py-2 text-xs text-slate-800";

export function HrTabs<T extends string>({
  tabs,
  value,
  onChange,
}: {
  tabs: { key: T; label: string; count?: number }[];
  value: T;
  onChange: (key: T) => void;
}) {
  return (
    <div className="flex flex-wrap gap-2">
      {tabs.map((t) => (
        <button
          key={t.key}
          aria-pressed={value === t.key}
          className={`rounded-full border px-3 py-1 text-xs font-medium transition-colors ${
            value === t.key
              ? "border-blue-600 bg-blue-600 text-white"
              : "border-slate-300 bg-white text-slate-600 hover:bg-slate-50"
          }`}
          type="button"
          onClick={() => onChange(t.key)}
        >
          {t.label}
          {t.count !== undefined ? ` (${t.count})` : ""}
        </button>
      ))}
    </div>
  );
}

export function FilterSelect({
  label,
  value,
  onChange,
  options,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  options: { value: string; label: string }[];
}) {
  return (
    <select
      aria-label={label}
      className="h-10 rounded-md border border-slate-300 bg-white px-3 text-sm text-slate-800"
      value={value}
      onChange={(e) => onChange(e.target.value)}
    >
      {options.map((o) => (
        <option key={o.value} value={o.value}>
          {o.label}
        </option>
      ))}
    </select>
  );
}

export function HrPageShell({
  title,
  subtitle,
  icon: Icon,
  stats,
  children,
}: {
  title: string;
  subtitle?: string;
  icon: LucideIcon;
  stats?: { label: string; value: string | number }[];
  children: ReactNode;
}) {
  return (
    <div className="min-h-full bg-gradient-to-br from-slate-50 via-blue-50/30 to-purple-50/20">
      <div className="bg-gradient-to-r from-blue-600 to-purple-600 shadow-lg">
        <div className="mx-auto w-full px-4 py-6 sm:px-6 sm:py-8 lg:px-8">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-white/15 ring-1 ring-white/20 sm:h-12 sm:w-12">
              <Icon className="h-6 w-6 text-white sm:h-7 sm:w-7" />
            </div>
            <div className="min-w-0">
              <h1 className="text-2xl font-bold tracking-tight text-white sm:text-3xl lg:text-4xl">
                {title}
              </h1>
              {subtitle && (
                <p className="mt-1 text-sm text-blue-100">{subtitle}</p>
              )}
            </div>
          </div>

          {stats && stats.length > 0 && (
            <div className="mt-5 flex flex-wrap items-center gap-x-4 gap-y-2 text-sm text-blue-100">
              {stats.map((s, i) => (
                <span key={s.label} className="flex items-center gap-4">
                  {i > 0 && (
                    <span className="hidden h-4 w-px bg-white/30 sm:block" />
                  )}
                  <span>
                    {s.label}{" "}
                    <span className="font-semibold text-white">{s.value}</span>
                  </span>
                </span>
              ))}
            </div>
          )}
        </div>
      </div>

      <div className="w-full min-w-0 space-y-5 px-4 py-5 sm:px-6 sm:py-8 lg:px-8">
        {children}
      </div>
    </div>
  );
}
