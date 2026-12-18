// File: app/admin/travel-orders/page.tsx
"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import toast from "react-hot-toast";
import { Check, Printer, Route, Search, X } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  KIND_LABEL,
  STATUS_STYLES,
  decide,
  useTravelRequests,
  type RequestKind,
  type RequestStatus,
  type TravelRequest,
} from "@/lib/travel-orders-mock";

/* ────────────────────────────────────────────────────────────────────────────
 * TRAVEL ORDER / LOCATOR SLIP  (HR and approver side)
 *   - List of all requests with filters (type, status, search)
 *   - Approve, or reject with a reason (Pending lang)
 *   - Printable Travel Order / Locator Slip with signature line
 *
 * MOCK: ang data ay nasa lib/travel-orders-mock.ts (memory lang). Ang request
 * na ifa-file sa My Travel Orders ay lalabas dito hangga't hindi nagre-reload.
 * Isang approver lang ang gamit. Palitan ang pangalan sa "Approver" field
 * bago mag-print.
 * ──────────────────────────────────────────────────────────────────────────── */

const prettyDate = (iso: string) => {
  const d = new Date(`${iso}T00:00:00`);

  return Number.isNaN(d.getTime())
    ? "—"
    : d.toLocaleDateString("en-US", {
        month: "long",
        day: "numeric",
        year: "numeric",
      });
};
const shortDate = (iso: string) => {
  const d = new Date(`${iso}T00:00:00`);

  return Number.isNaN(d.getTime())
    ? "—"
    : d.toLocaleDateString("en-US", {
        month: "short",
        day: "numeric",
        year: "numeric",
      });
};
const prettyTime = (t: string) => {
  if (!t) return "";

  const [h, m] = t.split(":").map(Number);

  return new Date(2000, 0, 1, h, m).toLocaleTimeString("en-US", {
    hour: "numeric",
    minute: "2-digit",
  });
};

const whenText = (r: TravelRequest) =>
  r.kind === "travel_order"
    ? r.dateFrom === r.dateTo
      ? shortDate(r.dateFrom)
      : `${shortDate(r.dateFrom)} – ${shortDate(r.dateTo)}`
    : `${shortDate(r.dateFrom)} · ${prettyTime(r.timeOut)}${r.timeIn ? ` – ${prettyTime(r.timeIn)}` : ""}`;

const TH =
  "text-xs font-semibold uppercase tracking-wide text-slate-500 whitespace-nowrap";
const CELL = "border border-black px-2 py-1.5 align-top";

export default function TravelOrdersPage() {
  const router = useRouter();
  const all = useTravelRequests();

  const [kindFilter, setKindFilter] = useState<"all" | RequestKind>("all");
  const [statusFilter, setStatusFilter] = useState<"all" | RequestStatus>(
    "Pending",
  );
  const [query, setQuery] = useState("");
  const [selectedId, setSelectedId] = useState<number | null>(null);

  const [approver, setApprover] = useState("Hon. ________________");
  const [approverTitle, setApproverTitle] = useState("Municipal Mayor");
  const [lguName, setLguName] = useState("LOCAL GOVERNMENT UNIT OF ________");

  const [rejectTarget, setRejectTarget] = useState<TravelRequest | null>(null);
  const [rejectReason, setRejectReason] = useState("");

  // ── auth ──
  useEffect(() => {
    if (!localStorage.getItem("adminSessionActive")) {
      router.push("/admin/login");
    }
  }, [router]);

  const counts = useMemo(
    () => ({
      pending: all.filter((r) => r.status === "Pending").length,
      approved: all.filter((r) => r.status === "Approved").length,
      rejected: all.filter((r) => r.status === "Rejected").length,
    }),
    [all],
  );

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();

    return all
      .filter((r) => kindFilter === "all" || r.kind === kindFilter)
      .filter((r) => statusFilter === "all" || r.status === statusFilter)
      .filter(
        (r) =>
          !q ||
          `${r.controlNo} ${r.employeeName} ${r.idNumber} ${r.destination}`
            .toLowerCase()
            .includes(q),
      )
      .slice()
      .sort((a, b) => b.id - a.id);
  }, [all, kindFilter, statusFilter, query]);

  const selected = all.find((r) => r.id === selectedId) ?? null;
  const filtersActive =
    kindFilter !== "all" || statusFilter !== "Pending" || query.trim() !== "";

  const approve = (r: TravelRequest) => {
    decide(r.id, "Approved", `${approver} (${approverTitle})`.trim());
    toast.success(`${r.controlNo} approved.`);
    setSelectedId(r.id);
  };

  const confirmReject = () => {
    if (!rejectTarget) return;
    if (!rejectReason.trim()) {
      toast.error("Enter a reason for rejecting.");

      return;
    }
    decide(
      rejectTarget.id,
      "Rejected",
      `${approver} (${approverTitle})`.trim(),
      rejectReason.trim(),
    );
    toast.success(`${rejectTarget.controlNo} rejected.`);
    setRejectTarget(null);
    setRejectReason("");
  };

  return (
    <div className="min-h-full bg-gradient-to-br from-slate-50 via-blue-50/30 to-purple-50/20">
      <style>{`
        @media print {
          @page { size: A4 portrait; margin: 15mm; }
          body * { visibility: hidden !important; }
          #travel-slip, #travel-slip * { visibility: visible !important; }
          #travel-slip {
            position: absolute; left: 0; top: 0; width: 100%;
            box-shadow: none !important; border: none !important;
          }
        }
      `}</style>

      {/* ── Header ── */}
      <div className="bg-gradient-to-r from-blue-600 to-purple-600 shadow-lg">
        <div className="px-4 py-6 sm:px-6 sm:py-8 lg:px-8">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-white/15 ring-1 ring-white/20 sm:h-12 sm:w-12">
              <Route className="h-6 w-6 text-white sm:h-7 sm:w-7" />
            </div>
            <div className="min-w-0">
              <h1 className="text-2xl font-bold tracking-tight text-white sm:text-3xl">
                Travel Order / Locator Slip
              </h1>
              <p className="mt-1 text-sm text-blue-100">
                Review requests, approve or reject, and print the slip
              </p>
            </div>
          </div>
          <div className="mt-5 flex flex-wrap items-center gap-x-5 gap-y-2 text-sm text-blue-100">
            <span className="inline-flex items-center gap-2">
              <span className="h-2 w-2 rounded-full bg-amber-300" />
              <b className="text-white">{counts.pending}</b> pending
            </span>
            <span className="inline-flex items-center gap-2">
              <span className="h-2 w-2 rounded-full bg-emerald-300" />
              <b className="text-white">{counts.approved}</b> approved
            </span>
            <span className="inline-flex items-center gap-2">
              <span className="h-2 w-2 rounded-full bg-rose-300" />
              <b className="text-white">{counts.rejected}</b> rejected
            </span>
          </div>
        </div>
      </div>

      <div className="space-y-5 py-5 sm:py-8">
        {/* ── List ── */}
        <Card className="mx-4 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm sm:mx-6 lg:mx-8">
          <div className="flex flex-col gap-3 border-b border-slate-100 p-4 lg:flex-row lg:items-center sm:p-5">
            <div className="relative min-w-0 flex-1">
              <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
              <Input
                aria-label="Search requests"
                className="pl-9"
                placeholder="Search by control no., employee, or destination"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
              />
            </div>

            <Select
              value={kindFilter}
              onValueChange={(v) => setKindFilter(v as typeof kindFilter)}
            >
              <SelectTrigger
                aria-label="Filter by type"
                className="w-full lg:w-[170px]"
              >
                <SelectValue />
              </SelectTrigger>
              <SelectContent className="z-[999] border border-slate-200 bg-white text-slate-900 shadow-xl">
                <SelectItem value="all">All types</SelectItem>
                <SelectItem value="travel_order">Travel Order</SelectItem>
                <SelectItem value="locator_slip">Locator Slip</SelectItem>
              </SelectContent>
            </Select>

            <Select
              value={statusFilter}
              onValueChange={(v) => setStatusFilter(v as typeof statusFilter)}
            >
              <SelectTrigger
                aria-label="Filter by status"
                className="w-full lg:w-[150px]"
              >
                <SelectValue />
              </SelectTrigger>
              <SelectContent className="z-[999] border border-slate-200 bg-white text-slate-900 shadow-xl">
                <SelectItem value="all">All statuses</SelectItem>
                <SelectItem value="Pending">Pending</SelectItem>
                <SelectItem value="Approved">Approved</SelectItem>
                <SelectItem value="Rejected">Rejected</SelectItem>
                <SelectItem value="Cancelled">Cancelled</SelectItem>
              </SelectContent>
            </Select>

            {filtersActive && (
              <Button
                variant="ghost"
                onClick={() => {
                  setQuery("");
                  setKindFilter("all");
                  setStatusFilter("Pending");
                }}
              >
                Reset
              </Button>
            )}
          </div>

          <CardContent className="p-0">
            <div className="w-full overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow className="border-b border-slate-200 bg-slate-50/80 hover:bg-slate-50/80">
                    <TableHead className={`h-11 px-6 ${TH}`}>
                      Control no.
                    </TableHead>
                    <TableHead className={TH}>Type</TableHead>
                    <TableHead className={TH}>Employee</TableHead>
                    <TableHead className={TH}>Destination</TableHead>
                    <TableHead className={TH}>When</TableHead>
                    <TableHead className={TH}>Status</TableHead>
                    <TableHead className={`text-center ${TH}`}>
                      Actions
                    </TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {visible.length === 0 ? (
                    <TableRow>
                      <TableCell className="h-40 text-center" colSpan={7}>
                        <p className="font-semibold text-slate-800">
                          No requests found
                        </p>
                        <p className="mt-1 text-sm text-slate-500">
                          Try different filters.
                        </p>
                      </TableCell>
                    </TableRow>
                  ) : (
                    visible.map((r) => (
                      <TableRow
                        key={r.id}
                        className={`border-b border-slate-100 hover:bg-blue-50/40 ${selectedId === r.id ? "bg-blue-50/60" : ""}`}
                      >
                        <TableCell className="whitespace-nowrap px-6 py-3 font-mono text-sm font-semibold text-slate-700">
                          {r.controlNo}
                        </TableCell>
                        <TableCell className="whitespace-nowrap text-sm text-slate-600">
                          {KIND_LABEL[r.kind]}
                        </TableCell>
                        <TableCell className="min-w-[180px]">
                          <p className="text-sm font-medium text-slate-900">
                            {r.employeeName}
                          </p>
                          <p className="font-mono text-xs text-slate-500">
                            {r.idNumber}
                          </p>
                        </TableCell>
                        <TableCell className="min-w-[200px] text-sm text-slate-700">
                          {r.destination}
                        </TableCell>
                        <TableCell className="whitespace-nowrap text-sm text-slate-600">
                          {whenText(r)}
                        </TableCell>
                        <TableCell>
                          <span
                            className={`rounded-full px-2 py-0.5 text-xs font-semibold ring-1 ring-inset ${STATUS_STYLES[r.status]}`}
                          >
                            {r.status}
                          </span>
                        </TableCell>
                        <TableCell>
                          <div className="flex items-center justify-center gap-1.5">
                            {r.status === "Pending" && (
                              <>
                                <Button
                                  aria-label={`Approve ${r.controlNo}`}
                                  className="h-9 w-9 rounded-lg border-slate-200 text-slate-600 shadow-none hover:border-emerald-200 hover:bg-emerald-50 hover:text-emerald-700"
                                  size="icon"
                                  title="Approve"
                                  variant="outline"
                                  onClick={() => approve(r)}
                                >
                                  <Check className="h-4 w-4" />
                                </Button>
                                <Button
                                  aria-label={`Reject ${r.controlNo}`}
                                  className="h-9 w-9 rounded-lg border-slate-200 text-slate-500 shadow-none hover:border-red-200 hover:bg-red-50 hover:text-red-600"
                                  size="icon"
                                  title="Reject"
                                  variant="outline"
                                  onClick={() => {
                                    setRejectTarget(r);
                                    setRejectReason("");
                                  }}
                                >
                                  <X className="h-4 w-4" />
                                </Button>
                              </>
                            )}
                            <Button
                              className="h-9 px-3"
                              size="sm"
                              variant="outline"
                              onClick={() => setSelectedId(r.id)}
                            >
                              View
                            </Button>
                          </div>
                        </TableCell>
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>
            </div>
            <div className="border-t border-slate-100 px-4 py-3 text-xs text-slate-500 sm:px-6">
              Showing {visible.length} of {all.length} requests
            </div>
          </CardContent>
        </Card>

        {/* ── Slip ── */}
        {selected && (
          <div className="space-y-4 px-4 sm:px-6 lg:px-8">
            <Card className="space-y-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h2 className="text-sm font-semibold text-slate-800">
                  {selected.controlNo} · {selected.employeeName}
                </h2>
                <div className="flex gap-2">
                  <Button
                    type="button"
                    variant="ghost"
                    onClick={() => setSelectedId(null)}
                  >
                    Close
                  </Button>
                  <Button
                    className="bg-gradient-to-r from-blue-600 to-purple-600 text-white hover:from-blue-700 hover:to-purple-700"
                    disabled={selected.status !== "Approved"}
                    type="button"
                    onClick={() => window.print()}
                  >
                    <Printer className="mr-2 h-4 w-4" />
                    Print
                  </Button>
                </div>
              </div>
              {selected.status !== "Approved" && (
                <p className="text-xs text-amber-700">
                  Only approved requests can be printed.
                </p>
              )}
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <label className="block">
                  <span className="mb-1 block text-xs font-medium text-slate-600">
                    LGU name (printed)
                  </span>
                  <Input
                    className="h-9"
                    value={lguName}
                    onChange={(e) => setLguName(e.target.value)}
                  />
                </label>
                <label className="block">
                  <span className="mb-1 block text-xs font-medium text-slate-600">
                    Approver
                  </span>
                  <Input
                    className="h-9"
                    value={approver}
                    onChange={(e) => setApprover(e.target.value)}
                  />
                </label>
                <label className="block">
                  <span className="mb-1 block text-xs font-medium text-slate-600">
                    Approver title
                  </span>
                  <Input
                    className="h-9"
                    value={approverTitle}
                    onChange={(e) => setApproverTitle(e.target.value)}
                  />
                </label>
              </div>
            </Card>

            <div className="overflow-x-auto">
              <div
                className="mx-auto w-full min-w-[520px] max-w-[760px] border border-slate-200 bg-white p-8 text-[12px] leading-snug text-black shadow-sm"
                id="travel-slip"
                style={{ fontFamily: "Georgia, 'Times New Roman', serif" }}
              >
                <div className="text-center">
                  <p className="text-[11px]">Republic of the Philippines</p>
                  <p className="text-sm font-bold">{lguName}</p>
                  <p className="mt-3 text-lg font-bold tracking-wide">
                    {selected.kind === "travel_order"
                      ? "TRAVEL ORDER"
                      : "LOCATOR SLIP"}
                  </p>
                  <p className="text-[11px]">
                    Control no.: <b>{selected.controlNo}</b> · Date filed:{" "}
                    {prettyDate(selected.filedAt)}
                  </p>
                </div>

                <table className="mt-4 w-full border-collapse">
                  <tbody>
                    <tr>
                      <td className={`${CELL} w-[150px] font-bold`}>Name</td>
                      <td className={CELL}>{selected.employeeName}</td>
                    </tr>
                    <tr>
                      <td className={`${CELL} font-bold`}>Position</td>
                      <td className={CELL}>{selected.position}</td>
                    </tr>
                    <tr>
                      <td className={`${CELL} font-bold`}>Destination</td>
                      <td className={CELL}>{selected.destination}</td>
                    </tr>
                    <tr>
                      <td className={`${CELL} font-bold`}>Purpose</td>
                      <td className={CELL}>{selected.purpose}</td>
                    </tr>
                    {selected.kind === "travel_order" ? (
                      <>
                        <tr>
                          <td className={`${CELL} font-bold`}>Period</td>
                          <td className={CELL}>
                            {selected.dateFrom === selected.dateTo
                              ? prettyDate(selected.dateFrom)
                              : `${prettyDate(selected.dateFrom)} to ${prettyDate(selected.dateTo)}`}
                          </td>
                        </tr>
                        <tr>
                          <td className={`${CELL} font-bold`}>
                            Transportation
                          </td>
                          <td className={CELL}>{selected.transport || "—"}</td>
                        </tr>
                      </>
                    ) : (
                      <>
                        <tr>
                          <td className={`${CELL} font-bold`}>Date</td>
                          <td className={CELL}>
                            {prettyDate(selected.dateFrom)}
                          </td>
                        </tr>
                        <tr>
                          <td className={`${CELL} font-bold`}>Time out</td>
                          <td className={CELL}>
                            {prettyTime(selected.timeOut) || "—"}
                          </td>
                        </tr>
                        <tr>
                          <td className={`${CELL} font-bold`}>
                            Expected return
                          </td>
                          <td className={CELL}>
                            {prettyTime(selected.timeIn) || "—"}
                          </td>
                        </tr>
                      </>
                    )}
                    <tr>
                      <td className={`${CELL} font-bold`}>Status</td>
                      <td className={CELL}>
                        {selected.status}
                        {selected.decidedAt
                          ? ` on ${prettyDate(selected.decidedAt)}`
                          : ""}
                      </td>
                    </tr>
                  </tbody>
                </table>

                <p className="mt-3 text-[11px]">
                  {selected.kind === "travel_order"
                    ? "The above-named employee is hereby authorized to travel on official business as stated."
                    : "The above-named employee is permitted to leave the office premises for the purpose stated."}
                </p>

                <div className="mt-10 flex justify-between gap-8">
                  <div className="min-w-[200px] text-center">
                    <p className="mb-6 text-left text-[11px]">Requested by:</p>
                    <p className="border-b border-black pb-0.5 font-bold">
                      {selected.employeeName}
                    </p>
                    <p className="mt-0.5 text-[11px]">Employee</p>
                  </div>
                  <div className="min-w-[220px] text-center">
                    <p className="mb-6 text-left text-[11px]">Approved by:</p>
                    <p className="border-b border-black pb-0.5 font-bold">
                      {approver}
                    </p>
                    <p className="mt-0.5 text-[11px]">{approverTitle}</p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Reject */}
      <Dialog
        open={!!rejectTarget}
        onOpenChange={(o) => {
          if (!o) setRejectTarget(null);
        }}
      >
        <DialogContent className="max-w-md rounded-2xl">
          <DialogHeader>
            <DialogTitle>Reject {rejectTarget?.controlNo}?</DialogTitle>
            <DialogDescription>
              {rejectTarget?.employeeName} will see this reason.
            </DialogDescription>
          </DialogHeader>
          <Input
            aria-label="Reason for rejecting"
            maxLength={255}
            placeholder="Reason"
            value={rejectReason}
            onChange={(e) => setRejectReason(e.target.value)}
          />
          <DialogFooter className="gap-2">
            <Button variant="outline" onClick={() => setRejectTarget(null)}>
              Cancel
            </Button>
            <Button variant="destructive" onClick={confirmReject}>
              Reject request
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
