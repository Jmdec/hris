// app/admin/step-increment/page.tsx
"use client";

import { useMemo, useState } from "react";
import toast from "react-hot-toast";
import { Search, TrendingUp } from "lucide-react";

import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  FilterSelect,
  HrPageShell,
  Pill,
  TD,
  TH,
  type PillTone,
} from "@/components/admin/hr-page-shell";
import {
  MAX_STEP,
  MOCK_EMPLOYEES,
  type MockEmployee,
  addYears,
  daysUntil,
  fmtDate,
  isoDate,
  money,
  salaryFor,
} from "@/lib/hr-mock";

/* STEP INCREMENT / SALARY ADJUSTMENT (SSL, every 3 years). MOCK DATA ONLY.
 * Sample rule: one step after 3 years of service in the same position with
 * satisfactory performance. The salary table is a sample, not the official one. */

type Eligibility = "eligible" | "upcoming" | "not_yet" | "max";

const UPCOMING_DAYS = 90;

const statusOf = (e: MockEmployee) => {
  const next = addYears(e.lastStepDate, 3);
  const days = daysUntil(next);
  let status: Eligibility = "not_yet";
  if (e.step >= MAX_STEP) status = "max";
  else if (days <= 0) status = "eligible";
  else if (days <= UPCOMING_DAYS) status = "upcoming";
  return { next, days, status };
};

const LABEL: Record<Eligibility, string> = {
  eligible: "Eligible now",
  upcoming: "Upcoming",
  not_yet: "Not yet",
  max: "Max step",
};
const TONE: Record<Eligibility, PillTone> = {
  eligible: "green",
  upcoming: "amber",
  not_yet: "slate",
  max: "purple",
};

export default function StepIncrementPage() {
  const [employees, setEmployees] = useState<MockEmployee[]>(MOCK_EMPLOYEES);
  const [filter, setFilter] = useState("actionable");
  const [query, setQuery] = useState("");

  const rows = useMemo(() => {
    const q = query.trim().toLowerCase();
    return employees
      .map((e) => ({ e, ...statusOf(e) }))
      .filter(({ e, status }) => {
        if (
          filter === "actionable" &&
          status !== "eligible" &&
          status !== "upcoming"
        )
          return false;
        if (filter !== "actionable" && filter !== "all" && status !== filter)
          return false;
        return !q || e.name.toLowerCase().includes(q) || e.idNumber.includes(q);
      })
      .sort((a, b) => a.days - b.days);
  }, [employees, filter, query]);

  const all = employees.map(statusOf);
  const eligibleCount = all.filter((x) => x.status === "eligible").length;
  const upcomingCount = all.filter((x) => x.status === "upcoming").length;

  const grant = (id: number) => {
    setEmployees((prev) =>
      prev.map((e) => {
        if (e.id !== id || e.step >= MAX_STEP) return e;
        const step = e.step + 1;
        return {
          ...e,
          step,
          monthlyRate: salaryFor(e.sg, step),
          lastStepDate: isoDate(new Date()),
        };
      }),
    );
    toast.success("Step increment granted.");
  };

  return (
    <HrPageShell
      icon={TrendingUp}
      stats={[
        { label: "Eligible now", value: eligibleCount },
        { label: `Due in ${UPCOMING_DAYS} days`, value: upcomingCount },
        { label: "Employees", value: employees.length },
      ]}
      subtitle="Step increments under the Salary Standardization Law, every 3 years"
      title="Step Increment"
    >
      <Card className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="flex flex-wrap items-end gap-3 p-4 sm:p-5">
          <div className="relative min-w-[220px] max-w-sm flex-1">
            <Search className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-slate-400" />
            <Input
              aria-label="Search employees"
              className="h-10 pl-9"
              placeholder="Search by name or ID number"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
          </div>
          <FilterSelect
            label="Eligibility"
            options={[
              { value: "actionable", label: "Eligible and upcoming" },
              { value: "eligible", label: "Eligible now" },
              { value: "upcoming", label: "Upcoming" },
              { value: "not_yet", label: "Not yet" },
              { value: "max", label: "Max step" },
              { value: "all", label: "All" },
            ]}
            value={filter}
            onChange={setFilter}
          />
        </div>
      </Card>

      <Card className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        <CardContent className="p-0">
          <div className="max-h-[72vh] w-full overflow-auto">
            <table className="w-max min-w-full border-collapse">
              <thead className="sticky top-0 z-10">
                <tr>
                  <th className={TH}>ID</th>
                  <th className={TH}>Employee</th>
                  <th className={TH}>Position</th>
                  <th className={TH}>SG / Step</th>
                  <th className={TH}>Last step date</th>
                  <th className={TH}>Next step date</th>
                  <th className={TH}>Current rate</th>
                  <th className={TH}>New rate</th>
                  <th className={TH}>Status</th>
                  <th className={TH}>Action</th>
                </tr>
              </thead>
              <tbody>
                {rows.length === 0 ? (
                  <tr>
                    <td
                      className="h-40 text-center text-xs text-slate-500"
                      colSpan={10}
                    >
                      No employees match.
                    </td>
                  </tr>
                ) : (
                  rows.map(({ e, next, status, days }) => (
                    <tr key={e.id} className="hover:bg-blue-50/40">
                      <td className={`${TD} font-mono`}>{e.idNumber}</td>
                      <td className={`${TD} whitespace-nowrap font-medium`}>
                        {e.name}
                      </td>
                      <td className={`${TD} whitespace-nowrap`}>
                        {e.position}
                      </td>
                      <td className={`${TD} text-center`}>
                        SG {e.sg} / {e.step}
                      </td>
                      <td className={`${TD} whitespace-nowrap`}>
                        {fmtDate(e.lastStepDate)}
                      </td>
                      <td className={`${TD} whitespace-nowrap`}>
                        {status === "max" ? "—" : fmtDate(next)}
                        {status === "upcoming" && (
                          <span className="ml-1 text-slate-400">({days}d)</span>
                        )}
                      </td>
                      <td className={`${TD} text-right tabular-nums`}>
                        {money(e.monthlyRate)}
                      </td>
                      <td className={`${TD} text-right tabular-nums`}>
                        {status === "max"
                          ? "—"
                          : money(salaryFor(e.sg, e.step + 1))}
                      </td>
                      <td className={TD}>
                        <Pill tone={TONE[status]}>{LABEL[status]}</Pill>
                      </td>
                      <td className={TD}>
                        <Button
                          className="h-8 px-3"
                          disabled={status !== "eligible"}
                          type="button"
                          variant="outline"
                          onClick={() => grant(e.id)}
                        >
                          Grant step
                        </Button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>
    </HrPageShell>
  );
}
