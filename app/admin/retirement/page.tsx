// app/admin/retirement/page.tsx
"use client";

import { useMemo, useState } from "react";
import { Search, Sunset } from "lucide-react";

import { Card, CardContent } from "@/components/ui/card";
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
  MOCK_EMPLOYEES,
  ageOf,
  fmtDate,
  money,
  retirementInfo,
  terminalLeaveOf,
  yearsBetween,
} from "@/lib/hr-mock";

/* RETIREMENT PROCESSING (GSIS eligibility + terminal leave). MOCK DATA ONLY.
 * Sample rules (verify with GSIS / RA 8291 and CSC):
 *   Optional   = age 60 and at least 15 years of service.
 *   Compulsory = age 65.
 *   Terminal leave = monthly rate x leave credits x 0.0481927. */

type Eligibility = "compulsory" | "optional" | "upcoming" | "not_yet";
type Stage = "Not filed" | "Filed" | "Processing" | "Retired";

const STAGES: Stage[] = ["Not filed", "Filed", "Processing", "Retired"];
const UPCOMING_YEARS = 5;

const LABEL: Record<Eligibility, string> = {
  compulsory: "Compulsory (65+)",
  optional: "Optional, eligible",
  upcoming: "Upcoming",
  not_yet: "Not yet",
};
const TONE: Record<Eligibility, PillTone> = {
  compulsory: "red",
  optional: "green",
  upcoming: "amber",
  not_yet: "slate",
};

export default function RetirementPage() {
  const [filter, setFilter] = useState("actionable");
  const [query, setQuery] = useState("");
  const [stages, setStages] = useState<Record<number, Stage>>({
    2: "Processing",
  });

  const rows = useMemo(() => {
    const now = new Date();
    const horizon = new Date(now);
    horizon.setFullYear(horizon.getFullYear() + UPCOMING_YEARS);
    const q = query.trim().toLowerCase();

    return MOCK_EMPLOYEES.map((e) => {
      const { optionalDate, compulsoryDate } = retirementInfo(e);
      let status: Eligibility = "not_yet";
      if (now >= compulsoryDate) status = "compulsory";
      else if (now >= optionalDate) status = "optional";
      else if (optionalDate <= horizon) status = "upcoming";
      return {
        e,
        status,
        optionalDate,
        compulsoryDate,
        age: ageOf(e.birthDate),
        service: yearsBetween(e.dateHired),
        terminal: terminalLeaveOf(e),
      };
    })
      .filter((r) => {
        if (filter === "actionable" && r.status === "not_yet") return false;
        if (filter !== "actionable" && filter !== "all" && r.status !== filter)
          return false;
        return (
          !q || r.e.name.toLowerCase().includes(q) || r.e.idNumber.includes(q)
        );
      })
      .sort((a, b) => a.optionalDate.getTime() - b.optionalDate.getTime());
  }, [filter, query]);

  const eligibleNow = rows.filter(
    (r) => r.status === "compulsory" || r.status === "optional",
  ).length;
  const totalTerminal = rows
    .filter((r) => r.status === "compulsory" || r.status === "optional")
    .reduce((s, r) => s + r.terminal, 0);

  return (
    <HrPageShell
      icon={Sunset}
      stats={[
        { label: "Eligible now", value: eligibleNow },
        {
          label: "Est. terminal leave (eligible)",
          value: `₱${money(totalTerminal)}`,
        },
        {
          label: `Reaching eligibility in ${UPCOMING_YEARS} yrs`,
          value: rows.filter((r) => r.status === "upcoming").length,
        },
      ]}
      subtitle="GSIS retirement eligibility, terminal leave and processing status"
      title="Retirement Processing"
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
              { value: "compulsory", label: "Compulsory" },
              { value: "optional", label: "Optional, eligible" },
              { value: "upcoming", label: "Upcoming" },
              { value: "all", label: "All employees" },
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
                  <th className={TH}>Employee</th>
                  <th className={TH}>Office</th>
                  <th className={TH}>Age</th>
                  <th className={TH}>Service (yrs)</th>
                  <th className={TH}>Optional date</th>
                  <th className={TH}>Compulsory date</th>
                  <th className={TH}>Leave credits</th>
                  <th className={TH}>Est. terminal leave</th>
                  <th className={TH}>GSIS eligibility</th>
                  <th className={TH}>Processing</th>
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
                  rows.map((r) => (
                    <tr key={r.e.id} className="hover:bg-blue-50/40">
                      <td className={`${TD} whitespace-nowrap font-medium`}>
                        {r.e.name}
                      </td>
                      <td className={`${TD} whitespace-nowrap`}>
                        {r.e.office}
                      </td>
                      <td className={`${TD} text-center tabular-nums`}>
                        {r.age}
                      </td>
                      <td className={`${TD} text-center tabular-nums`}>
                        {r.service.toFixed(1)}
                      </td>
                      <td className={`${TD} whitespace-nowrap`}>
                        {fmtDate(r.optionalDate)}
                      </td>
                      <td className={`${TD} whitespace-nowrap`}>
                        {fmtDate(r.compulsoryDate)}
                      </td>
                      <td className={`${TD} text-right tabular-nums`}>
                        {r.e.leaveCredits.toFixed(1)}
                      </td>
                      <td className={`${TD} text-right tabular-nums`}>
                        {money(r.terminal)}
                      </td>
                      <td className={TD}>
                        <Pill tone={TONE[r.status]}>{LABEL[r.status]}</Pill>
                      </td>
                      <td className={TD}>
                        <select
                          aria-label="Processing stage"
                          className="rounded-md border border-slate-300 bg-white px-2 py-1 text-xs"
                          disabled={
                            r.status === "not_yet" || r.status === "upcoming"
                          }
                          value={stages[r.e.id] ?? "Not filed"}
                          onChange={(ev) =>
                            setStages((p) => ({
                              ...p,
                              [r.e.id]: ev.target.value as Stage,
                            }))
                          }
                        >
                          {STAGES.map((s) => (
                            <option key={s} value={s}>
                              {s}
                            </option>
                          ))}
                        </select>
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
