// app/admin/for-approval/page.tsx
"use client";

import { useMemo, useState } from "react";
import toast from "react-hot-toast";
import { Check, Inbox, Search, X } from "lucide-react";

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
import { MOCK_OFFICES, fmtDate } from "@/lib/hr-mock";

/* APPROVALS INBOX (department heads / HR). MOCK DATA ONLY.
 * One inbox for Leave, Overtime/CTO, Travel Order and COE. */

type Kind = "leave" | "overtime" | "travel" | "coe";
type Status = "pending" | "approved" | "rejected";

type Approval = {
  id: string;
  kind: Kind;
  employee: string;
  office: string;
  summary: string;
  filed: string;
  status: Status;
  remarks?: string;
};

const KIND_LABEL: Record<Kind, string> = {
  leave: "Leave",
  overtime: "Overtime / CTO",
  travel: "Travel Order",
  coe: "COE",
};

const STATUS_TONE: Record<Status, PillTone> = {
  pending: "amber",
  approved: "green",
  rejected: "red",
};

const INITIAL: Approval[] = [
  {
    id: "A-001",
    kind: "leave",
    employee: "Reyes, Angelica M.",
    office: "Accounting",
    summary: "Vacation Leave, Dec 22 to Dec 26 (3 days)",
    filed: "2026-12-15",
    status: "pending",
  },
  {
    id: "A-002",
    kind: "leave",
    employee: "Garcia, Joel T.",
    office: "Treasury",
    summary: "Sick Leave, Dec 17 (1 day)",
    filed: "2026-12-17",
    status: "pending",
  },
  {
    id: "A-003",
    kind: "overtime",
    employee: "Santos, Roberto P.",
    office: "Engineering",
    summary: "OT 4 hrs, Dec 13 (Sat), road inspection report",
    filed: "2026-12-14",
    status: "pending",
  },
  {
    id: "A-004",
    kind: "overtime",
    employee: "Lim, Jasmine A.",
    office: "Accounting",
    summary: "CTO 3 hrs, Dec 16, year-end closing",
    filed: "2026-12-16",
    status: "pending",
  },
  {
    id: "A-005",
    kind: "travel",
    employee: "Mendoza, Katrina L.",
    office: "Health Office",
    summary: "Travel Order: Provincial Health Summit, Dec 19",
    filed: "2026-12-12",
    status: "pending",
  },
  {
    id: "A-006",
    kind: "travel",
    employee: "Aquino, Fernando D.",
    office: "Engineering",
    summary: "Locator Slip: Site visit, Brgy. San Isidro, Dec 18 (AM)",
    filed: "2026-12-18",
    status: "pending",
  },
  {
    id: "A-007",
    kind: "coe",
    employee: "Castillo, Dennis B.",
    office: "Office of the Mayor",
    summary: "COE with compensation, for loan application",
    filed: "2026-12-10",
    status: "pending",
  },
  {
    id: "A-008",
    kind: "coe",
    employee: "Navarro, Liza C.",
    office: "HRMO",
    summary: "COE (employment only), for visa application",
    filed: "2026-12-09",
    status: "approved",
  },
  {
    id: "A-009",
    kind: "leave",
    employee: "Villanueva, Ernesto R.",
    office: "Office of the Mayor",
    summary: "Forced Leave, Dec 28 to Dec 29 (2 days)",
    filed: "2026-12-08",
    status: "approved",
  },
  {
    id: "A-010",
    kind: "overtime",
    employee: "Ramos, Paolo E.",
    office: "Treasury",
    summary: "OT 2 hrs, Dec 11, collection reconciliation",
    filed: "2026-12-11",
    status: "rejected",
    remarks: "No prior authority to render overtime.",
  },
];

export default function ForApprovalPage() {
  const [items, setItems] = useState<Approval[]>(INITIAL);
  const [tab, setTab] = useState<"all" | Kind>("all");
  const [statusFilter, setStatusFilter] = useState("pending");
  const [office, setOffice] = useState("all");
  const [query, setQuery] = useState("");
  const [rejectingId, setRejectingId] = useState<string | null>(null);
  const [remark, setRemark] = useState("");

  const rows = useMemo(() => {
    const q = query.trim().toLowerCase();
    return items.filter(
      (a) =>
        (tab === "all" || a.kind === tab) &&
        (statusFilter === "all" || a.status === statusFilter) &&
        (office === "all" || a.office === office) &&
        (!q ||
          a.employee.toLowerCase().includes(q) ||
          a.summary.toLowerCase().includes(q)),
    );
  }, [items, tab, statusFilter, office, query]);

  const pending = items.filter((a) => a.status === "pending");
  const countOf = (k: Kind) => pending.filter((a) => a.kind === k).length;

  const decide = (id: string, status: Status, remarks?: string) => {
    setItems((prev) =>
      prev.map((a) => (a.id === id ? { ...a, status, remarks } : a)),
    );
    toast.success(status === "approved" ? "Approved." : "Rejected.");
    setRejectingId(null);
    setRemark("");
  };

  const confirmReject = (id: string) => {
    if (!remark.trim()) {
      toast.error("Please enter a reason for rejecting.");
      return;
    }
    decide(id, "rejected", remark.trim());
  };

  return (
    <HrPageShell
      icon={Inbox}
      stats={[
        { label: "Pending", value: pending.length },
        { label: "Leave", value: countOf("leave") },
        { label: "OT / CTO", value: countOf("overtime") },
        { label: "Travel", value: countOf("travel") },
        { label: "COE", value: countOf("coe") },
      ]}
      subtitle="Leave, Overtime / CTO, Travel Order and COE in one place"
      title="Approvals Inbox"
    >
      <Card className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="space-y-3 p-4 sm:p-5">
          <HrTabs
            tabs={[
              { key: "all", label: "All", count: pending.length },
              { key: "leave", label: "Leave", count: countOf("leave") },
              {
                key: "overtime",
                label: "Overtime / CTO",
                count: countOf("overtime"),
              },
              {
                key: "travel",
                label: "Travel Order",
                count: countOf("travel"),
              },
              { key: "coe", label: "COE", count: countOf("coe") },
            ]}
            value={tab}
            onChange={setTab}
          />
          <div className="flex flex-wrap items-end gap-3">
            <div className="relative min-w-[220px] max-w-sm flex-1">
              <Search className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-slate-400" />
              <Input
                aria-label="Search approvals"
                className="h-10 pl-9"
                placeholder="Search employee or request"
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
            <FilterSelect
              label="Office"
              options={[
                { value: "all", label: "All offices" },
                ...MOCK_OFFICES.map((o) => ({ value: o, label: o })),
              ]}
              value={office}
              onChange={setOffice}
            />
          </div>
        </div>
      </Card>

      <Card className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        <CardContent className="p-0">
          <div className="max-h-[72vh] w-full overflow-auto">
            <table className="w-max min-w-full border-collapse">
              <thead className="sticky top-0 z-10">
                <tr>
                  <th className={TH}>Type</th>
                  <th className={TH}>Employee</th>
                  <th className={TH}>Office</th>
                  <th className={TH}>Request</th>
                  <th className={TH}>Filed</th>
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
                      Nothing to approve here.
                    </td>
                  </tr>
                ) : (
                  rows.map((a) => (
                    <>
                      <tr key={a.id} className="hover:bg-blue-50/40">
                        <td className={TD}>
                          <Pill tone="blue">{KIND_LABEL[a.kind]}</Pill>
                        </td>
                        <td className={`${TD} whitespace-nowrap font-medium`}>
                          {a.employee}
                        </td>
                        <td className={`${TD} whitespace-nowrap`}>
                          {a.office}
                        </td>
                        <td className={`${TD} min-w-[260px]`}>
                          {a.summary}
                          {a.remarks && (
                            <div className="mt-0.5 text-[11px] text-red-600">
                              Reason: {a.remarks}
                            </div>
                          )}
                        </td>
                        <td className={`${TD} whitespace-nowrap`}>
                          {fmtDate(a.filed)}
                        </td>
                        <td className={TD}>
                          <Pill tone={STATUS_TONE[a.status]}>{a.status}</Pill>
                        </td>
                        <td className={TD}>
                          {a.status === "pending" ? (
                            <div className="flex gap-2">
                              <Button
                                className="h-8 bg-green-600 px-3 text-white hover:bg-green-700"
                                type="button"
                                onClick={() => decide(a.id, "approved")}
                              >
                                <Check className="mr-1 h-3.5 w-3.5" />
                                Approve
                              </Button>
                              <Button
                                className="h-8 px-3"
                                type="button"
                                variant="outline"
                                onClick={() => {
                                  setRejectingId(a.id);
                                  setRemark("");
                                }}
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
                      {rejectingId === a.id && (
                        <tr key={`${a.id}-reject`} className="bg-red-50">
                          <td
                            className="border border-slate-200 px-3 py-2"
                            colSpan={7}
                          >
                            <div className="flex flex-wrap items-center gap-2">
                              <Input
                                aria-label="Reason for rejecting"
                                className="h-9 max-w-md"
                                placeholder="Reason for rejecting"
                                value={remark}
                                onChange={(e) => setRemark(e.target.value)}
                              />
                              <Button
                                className="h-9"
                                type="button"
                                onClick={() => confirmReject(a.id)}
                              >
                                Confirm reject
                              </Button>
                              <Button
                                className="h-9"
                                type="button"
                                variant="outline"
                                onClick={() => setRejectingId(null)}
                              >
                                Cancel
                              </Button>
                            </div>
                          </td>
                        </tr>
                      )}
                    </>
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
