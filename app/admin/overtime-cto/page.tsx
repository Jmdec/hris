// app/admin/overtime-cto/page.tsx
"use client";

import { useMemo, useState } from "react";
import toast from "react-hot-toast";
import { Check, Search, Timer, X } from "lucide-react";

import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  FilterSelect,
  HrPageShell,
  HrTabs,
  Pill,
  TD,
  TH,
  type PillTone,
} from "@/components/admin/hr-page-shell";
import { MOCK_EMPLOYEES, fmtDate } from "@/lib/hr-mock";

/* OVERTIME / CTO (admin side). MOCK DATA ONLY.
 * Pairs with the employee page /admin/my-overtime.
 * CTO credit multipliers below are SAMPLE values: verify against CSC rules. */

type Kind = "OT Pay" | "CTO";
type Status = "pending" | "approved" | "rejected";

type OtRequest = {
  id: string;
  empId: number;
  date: string;
  hours: number;
  kind: Kind;
  reason: string;
  status: Status;
};

const CTO_WEEKDAY = 1.0;
const CTO_WEEKEND_HOLIDAY = 1.5;
const CTO_MAX_BALANCE_HOURS = 40; // sample cap

const STATUS_TONE: Record<Status, PillTone> = {
  pending: "amber",
  approved: "green",
  rejected: "red",
};

const INITIAL: OtRequest[] = [
  {
    id: "OT-001",
    empId: 2,
    date: "2026-12-13",
    hours: 4,
    kind: "CTO",
    reason: "Road inspection report",
    status: "pending",
  },
  {
    id: "OT-002",
    empId: 9,
    date: "2026-12-16",
    hours: 3,
    kind: "CTO",
    reason: "Year-end closing",
    status: "pending",
  },
  {
    id: "OT-003",
    empId: 10,
    date: "2026-12-11",
    hours: 2,
    kind: "OT Pay",
    reason: "Collection reconciliation",
    status: "rejected",
  },
  {
    id: "OT-004",
    empId: 3,
    date: "2026-12-06",
    hours: 5,
    kind: "CTO",
    reason: "Budget hearing preparation",
    status: "approved",
  },
  {
    id: "OT-005",
    empId: 3,
    date: "2026-12-09",
    hours: 2,
    kind: "CTO",
    reason: "Financial statements",
    status: "approved",
  },
  {
    id: "OT-006",
    empId: 12,
    date: "2026-12-12",
    hours: 6,
    kind: "CTO",
    reason: "Mayor's year-end events",
    status: "approved",
  },
  {
    id: "OT-007",
    empId: 4,
    date: "2026-12-10",
    hours: 3,
    kind: "OT Pay",
    reason: "Year-end tax collection",
    status: "pending",
  },
  {
    id: "OT-008",
    empId: 12,
    date: "2026-12-03",
    hours: 2,
    kind: "CTO",
    reason: "Event logistics",
    status: "approved",
  },
];

// Hours already used (mock).
const USED_HOURS: Record<number, number> = { 3: 2, 12: 4 };

const empName = (id: number) =>
  MOCK_EMPLOYEES.find((e) => e.id === id)?.name ?? "Unknown";
const empOffice = (id: number) =>
  MOCK_EMPLOYEES.find((e) => e.id === id)?.office ?? "";

const multiplierFor = (dateIso: string) => {
  const day = new Date(dateIso).getDay();
  return day === 0 || day === 6 ? CTO_WEEKEND_HOLIDAY : CTO_WEEKDAY;
};

export default function OvertimeCtoPage() {
  const [items, setItems] = useState<OtRequest[]>(INITIAL);
  const [tab, setTab] = useState<"requests" | "balances">("requests");
  const [statusFilter, setStatusFilter] = useState("pending");
  const [query, setQuery] = useState("");

  const rows = useMemo(() => {
    const q = query.trim().toLowerCase();
    return items.filter(
      (r) =>
        (statusFilter === "all" || r.status === statusFilter) &&
        (!q || empName(r.empId).toLowerCase().includes(q)),
    );
  }, [items, statusFilter, query]);

  const balances = useMemo(
    () =>
      MOCK_EMPLOYEES.map((e) => {
        const earned = items
          .filter(
            (r) =>
              r.empId === e.id && r.kind === "CTO" && r.status === "approved",
          )
          .reduce((s, r) => s + r.hours * multiplierFor(r.date), 0);
        const used = USED_HOURS[e.id] ?? 0;
        return { employee: e, earned, used, balance: earned - used };
      }).filter((b) => b.earned > 0 || b.used > 0),
    [items],
  );

  const decide = (id: string, status: Status) => {
    setItems((prev) => prev.map((r) => (r.id === id ? { ...r, status } : r)));
    toast.success(
      status === "approved" ? "Request approved." : "Request rejected.",
    );
  };

  const pendingCount = items.filter((r) => r.status === "pending").length;
  const approvedHours = items
    .filter((r) => r.status === "approved")
    .reduce((s, r) => s + r.hours, 0);

  return (
    <HrPageShell
      icon={Timer}
      stats={[
        { label: "Pending", value: pendingCount },
        { label: "Approved hours", value: approvedHours },
        { label: "Employees with CTO", value: balances.length },
      ]}
      subtitle="Overtime requests and Compensatory Time-Off balances"
      title="Overtime / CTO"
    >
      <Card className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="space-y-3 p-4 sm:p-5">
          <HrTabs
            tabs={[
              { key: "requests", label: "Requests", count: pendingCount },
              { key: "balances", label: "CTO Balances" },
            ]}
            value={tab}
            onChange={setTab}
          />
          {tab === "requests" && (
            <div className="flex flex-wrap items-end gap-3">
              <div className="relative min-w-[220px] max-w-sm flex-1">
                <Search className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-slate-400" />
                <Input
                  aria-label="Search employee"
                  className="h-10 pl-9"
                  placeholder="Search employee"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                />
              </div>
              <FilterSelect
                label="Status"
                options={[
                  { value: "pending", label: "Pending" },
                  { value: "approved", label: "Approved" },
                  { value: "rejected", label: "Rejected" },
                  { value: "all", label: "All statuses" },
                ]}
                value={statusFilter}
                onChange={setStatusFilter}
              />
            </div>
          )}
          {tab === "balances" && (
            <p className="text-xs text-slate-500">
              Sample credit: {CTO_WEEKDAY}x on regular days,{" "}
              {CTO_WEEKEND_HOLIDAY}x on weekends and holidays. Sample cap:{" "}
              {CTO_MAX_BALANCE_HOURS} hours. Verify with CSC rules.
            </p>
          )}
        </div>
      </Card>

      <Card className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        <CardContent className="p-0">
          <div className="max-h-[72vh] w-full overflow-auto">
            {tab === "requests" ? (
              <table className="w-max min-w-full border-collapse">
                <thead className="sticky top-0 z-10">
                  <tr>
                    <th className={TH}>Employee</th>
                    <th className={TH}>Office</th>
                    <th className={TH}>Date</th>
                    <th className={TH}>Hours</th>
                    <th className={TH}>Type</th>
                    <th className={TH}>Reason</th>
                    <th className={TH}>Status</th>
                    <th className={TH}>Action</th>
                  </tr>
                </thead>
                <tbody>
                  {rows.length === 0 ? (
                    <tr>
                      <td
                        className="h-40 text-center text-xs text-slate-500"
                        colSpan={8}
                      >
                        No requests found.
                      </td>
                    </tr>
                  ) : (
                    rows.map((r) => (
                      <tr key={r.id} className="hover:bg-blue-50/40">
                        <td className={`${TD} whitespace-nowrap font-medium`}>
                          {empName(r.empId)}
                        </td>
                        <td className={`${TD} whitespace-nowrap`}>
                          {empOffice(r.empId)}
                        </td>
                        <td className={`${TD} whitespace-nowrap`}>
                          {fmtDate(r.date)}
                        </td>
                        <td className={`${TD} text-right tabular-nums`}>
                          {r.hours}
                        </td>
                        <td className={TD}>
                          <Pill tone={r.kind === "CTO" ? "purple" : "blue"}>
                            {r.kind}
                          </Pill>
                        </td>
                        <td className={TD}>{r.reason}</td>
                        <td className={TD}>
                          <Pill tone={STATUS_TONE[r.status]}>{r.status}</Pill>
                        </td>
                        <td className={TD}>
                          {r.status === "pending" ? (
                            <div className="flex gap-2">
                              <Button
                                className="h-8 bg-green-600 px-3 text-white hover:bg-green-700"
                                type="button"
                                onClick={() => decide(r.id, "approved")}
                              >
                                <Check className="mr-1 h-3.5 w-3.5" />
                                Approve
                              </Button>
                              <Button
                                className="h-8 px-3"
                                type="button"
                                variant="outline"
                                onClick={() => decide(r.id, "rejected")}
                              >
                                <X className="mr-1 h-3.5 w-3.5" />
                                Reject
                              </Button>
                            </div>
                          ) : (
                            <span className="text-slate-400">—</span>
                          )}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            ) : (
              <table className="w-max min-w-full border-collapse">
                <thead className="sticky top-0 z-10">
                  <tr>
                    <th className={TH}>Employee</th>
                    <th className={TH}>Office</th>
                    <th className={TH}>Earned (hrs)</th>
                    <th className={TH}>Used (hrs)</th>
                    <th className={TH}>Balance (hrs)</th>
                  </tr>
                </thead>
                <tbody>
                  {balances.map((b) => (
                    <tr key={b.employee.id} className="hover:bg-blue-50/40">
                      <td className={`${TD} whitespace-nowrap font-medium`}>
                        {b.employee.name}
                      </td>
                      <td className={`${TD} whitespace-nowrap`}>
                        {b.employee.office}
                      </td>
                      <td className={`${TD} text-right tabular-nums`}>
                        {b.earned.toFixed(1)}
                      </td>
                      <td className={`${TD} text-right tabular-nums`}>
                        {b.used.toFixed(1)}
                      </td>
                      <td className={`${TD} text-right font-bold tabular-nums`}>
                        {b.balance.toFixed(1)}
                        {b.balance > CTO_MAX_BALANCE_HOURS && (
                          <span className="ml-2">
                            <Pill tone="red">Over cap</Pill>
                          </span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </CardContent>
      </Card>
    </HrPageShell>
  );
}
