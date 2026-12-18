// app/admin/saln-monitoring/page.tsx
"use client";

import { useMemo, useState } from "react";
import toast from "react-hot-toast";
import { FileSignature, Search } from "lucide-react";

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
import { MOCK_EMPLOYEES, fmtDate, isoDate } from "@/lib/hr-mock";

/* SALN MONITORING: who has filed, who has not. MOCK DATA ONLY.
 * SALN is "as of December 31" of the year, due on or before April 30 of the
 * following year (sample rule: verify with the current CSC / Ombudsman rules). */

type SalnStatus = "filed" | "late" | "overdue" | "pending";

const TONE: Record<SalnStatus, PillTone> = {
  filed: "green",
  late: "amber",
  overdue: "red",
  pending: "slate",
};
const LABEL: Record<SalnStatus, string> = {
  filed: "Filed on time",
  late: "Filed late",
  overdue: "Not filed (overdue)",
  pending: "Not yet filed",
};

// employee id -> year -> date filed
const INITIAL_FILED: Record<number, Record<number, string>> = {
  1: { 2025: "2026-04-10" },
  2: { 2025: "2026-04-28" },
  3: { 2025: "2026-05-14" },
  4: {},
  5: { 2025: "2026-03-30" },
  6: { 2025: "2026-04-30" },
  7: { 2025: "2026-04-02" },
  8: {},
  9: { 2025: "2026-04-25" },
  10: { 2025: "2026-06-03" },
  11: { 2025: "2026-04-15" },
  12: { 2025: "2026-04-29" },
};

export default function SalnMonitoringPage() {
  const currentYear = new Date().getFullYear();
  const [year, setYear] = useState(currentYear - 1);
  const [filter, setFilter] = useState("not_filed");
  const [query, setQuery] = useState("");
  const [filed, setFiled] = useState(INITIAL_FILED);

  const due = new Date(year + 1, 3, 30); // April 30 of the following year

  const rows = useMemo(() => {
    const q = query.trim().toLowerCase();
    const now = new Date();
    return MOCK_EMPLOYEES.map((e) => {
      const dateFiled = filed[e.id]?.[year];
      let status: SalnStatus;
      if (dateFiled) {
        // Compare dates only, due date counts as on time.
        const d = new Date(dateFiled);
        d.setHours(0, 0, 0, 0);
        status = d <= due ? "filed" : "late";
      } else {
        status =
          now > new Date(year + 1, 3, 30, 23, 59, 59) ? "overdue" : "pending";
      }
      return { e, status, dateFiled };
    }).filter(({ e, status }) => {
      if (filter === "not_filed" && (status === "filed" || status === "late"))
        return false;
      if (filter === "filed" && status !== "filed" && status !== "late")
        return false;
      return !q || e.name.toLowerCase().includes(q) || e.idNumber.includes(q);
    });
  }, [filed, year, filter, query]); // eslint-disable-line react-hooks/exhaustive-deps

  const all = MOCK_EMPLOYEES.map((e) => !!filed[e.id]?.[year]);
  const filedCount = all.filter(Boolean).length;

  const markFiled = (id: number) => {
    setFiled((prev) => ({
      ...prev,
      [id]: { ...prev[id], [year]: isoDate(new Date()) },
    }));
    toast.success("Marked as filed.");
  };

  const remindAll = () => {
    const n = rows.filter(
      (r) => r.status === "overdue" || r.status === "pending",
    ).length;
    if (n === 0) {
      toast("Everyone in this list has filed.");
      return;
    }
    toast.success(
      `Reminder queued for ${n} employee${n === 1 ? "" : "s"} (mock).`,
    );
  };

  return (
    <HrPageShell
      icon={FileSignature}
      stats={[
        { label: `SALN as of Dec 31, ${year}`, value: "" },
        { label: "Due", value: fmtDate(due) },
        { label: "Filed", value: `${filedCount}/${MOCK_EMPLOYEES.length}` },
        { label: "Not filed", value: MOCK_EMPLOYEES.length - filedCount },
      ]}
      subtitle="Statement of Assets, Liabilities and Net Worth filing status"
      title="SALN Monitoring"
    >
      <Card className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="flex flex-wrap items-end gap-3 p-4 sm:p-5">
          <FilterSelect
            label="Year"
            options={[currentYear - 2, currentYear - 1, currentYear].map(
              (y) => ({
                value: String(y),
                label: `SALN ${y}`,
              }),
            )}
            value={String(year)}
            onChange={(v) => setYear(Number(v))}
          />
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
            label="Status"
            options={[
              { value: "not_filed", label: "Not yet filed" },
              { value: "filed", label: "Filed" },
              { value: "all", label: "All" },
            ]}
            value={filter}
            onChange={setFilter}
          />
          <Button
            className="ml-auto h-10"
            type="button"
            variant="outline"
            onClick={remindAll}
          >
            Remind non-filers
          </Button>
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
                  <th className={TH}>Office</th>
                  <th className={TH}>Position</th>
                  <th className={TH}>Date filed</th>
                  <th className={TH}>Status</th>
                  <th className={TH}>Action</th>
                </tr>
              </thead>
              <tbody>
                {rows.length === 0 ? (
                  <tr>
                    <td
                      className="h-40 text-center text-xs text-slate-500"
                      colSpan={7}
                    >
                      No employees match.
                    </td>
                  </tr>
                ) : (
                  rows.map(({ e, status, dateFiled }) => (
                    <tr key={e.id} className="hover:bg-blue-50/40">
                      <td className={`${TD} font-mono`}>{e.idNumber}</td>
                      <td className={`${TD} whitespace-nowrap font-medium`}>
                        {e.name}
                      </td>
                      <td className={`${TD} whitespace-nowrap`}>{e.office}</td>
                      <td className={`${TD} whitespace-nowrap`}>
                        {e.position}
                      </td>
                      <td className={`${TD} whitespace-nowrap`}>
                        {dateFiled ? fmtDate(dateFiled) : "—"}
                      </td>
                      <td className={TD}>
                        <Pill tone={TONE[status]}>{LABEL[status]}</Pill>
                      </td>
                      <td className={TD}>
                        <Button
                          className="h-8 px-3"
                          disabled={!!dateFiled}
                          type="button"
                          variant="outline"
                          onClick={() => markFiled(e.id)}
                        >
                          Mark as filed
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
