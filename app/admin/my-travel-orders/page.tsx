// File: app/admin/my-travel-orders/page.tsx
"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import toast from "react-hot-toast";
import { Route, Send } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { type Employee } from "@/components/admin/employee-types";
import { fetchPayrollEmployees } from "@/lib/api";
import {
  KIND_LABEL,
  STATUS_STYLES,
  cancelRequest,
  fileRequest,
  useTravelRequests,
  type RequestKind,
} from "@/lib/travel-orders-mock";

/* ────────────────────────────────────────────────────────────────────────────
 * MY TRAVEL ORDER / LOCATOR SLIP  (employee side)
 *   - File a Travel Order (official trip, may dates) or a Locator Slip
 *     (labas sa oras ng trabaho, may oras)
 *   - Track your own requests, cancel the ones still pending
 *
 * MOCK: ang data ay nasa lib/travel-orders-mock.ts (memory lang).
 * "Filing as" ay pinipili dito dahil hindi pa naka-link ang account sa
 * employee record. Kapag naka-link na (tulad ng resolveMe sa My Leave),
 * alisin ang select at gamitin ang naka-login na empleyado.
 * ──────────────────────────────────────────────────────────────────────────── */

const getPayrollName = (e: Employee) => {
  const x = e as any;
  const given = [x.first_name, x.middle_name, x.suffix]
    .filter(Boolean)
    .join(" ");

  return [x.last_name, given].filter(Boolean).join(", ") || "—";
};

const isActive = (e: Employee) =>
  String(e.status).trim().toLowerCase() === "active";

const todayIso = () => new Date().toISOString().slice(0, 10);

const prettyDate = (iso: string) => {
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
  const d = new Date(2000, 0, 1, h, m);

  return d.toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" });
};

const textareaClass =
  "w-full rounded-md border border-input bg-white px-3 py-2 text-sm outline-none focus-visible:ring-2 focus-visible:ring-blue-600";
const selectClass =
  "h-10 w-full rounded-md border border-input bg-white px-3 text-sm outline-none focus-visible:ring-2 focus-visible:ring-blue-600";

function Field({
  label,
  hint,
  children,
}: {
  label: string;
  hint?: string;
  children: React.ReactNode;
}) {
  return (
    <label className="block space-y-1.5 text-sm font-medium text-slate-800">
      <span>{label}</span>
      {children}
      {hint && (
        <span className="block text-xs font-normal text-slate-500">{hint}</span>
      )}
    </label>
  );
}

type Form = {
  destination: string;
  purpose: string;
  dateFrom: string;
  dateTo: string;
  timeOut: string;
  timeIn: string;
  transport: string;
};
const EMPTY: Form = {
  destination: "",
  purpose: "",
  dateFrom: "",
  dateTo: "",
  timeOut: "",
  timeIn: "",
  transport: "",
};

export default function MyTravelOrdersPage() {
  const router = useRouter();
  const all = useTravelRequests();

  const [employees, setEmployees] = useState<Employee[]>([]);
  const [meId, setMeId] = useState<string>("");
  const [kind, setKind] = useState<RequestKind>("travel_order");
  const [form, setForm] = useState<Form>(EMPTY);

  // ── auth ──
  useEffect(() => {
    if (!localStorage.getItem("adminSessionActive")) {
      router.push("/admin/login");
    }
  }, [router]);

  // ── employees (for "Filing as") ──
  useEffect(() => {
    (async () => {
      try {
        const list = (await fetchPayrollEmployees<Employee>()).filter(isActive);

        setEmployees(list);
        if (list[0]) setMeId(String(list[0].id));
      } catch (error) {
        toast.error(
          error instanceof Error
            ? error.message
            : "Failed to load employee records",
        );
      }
    })();
  }, []);

  const me = employees.find((e) => String(e.id) === meId) ?? null;

  const mine = useMemo(
    () =>
      me
        ? all.filter((r) => r.employeeId === me.id).sort((a, b) => b.id - a.id)
        : [],
    [all, me],
  );

  const set = (patch: Partial<Form>) => setForm((f) => ({ ...f, ...patch }));

  const submit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!me) {
      toast.error("Choose who is filing first.");

      return;
    }

    const isTravel = kind === "travel_order";
    const dateTo = isTravel ? form.dateTo : form.dateFrom;

    if (
      !form.destination.trim() ||
      !form.purpose.trim() ||
      !form.dateFrom ||
      (isTravel && !form.dateTo) ||
      (!isTravel && !form.timeOut)
    ) {
      toast.error("Complete all required fields.");

      return;
    }
    if (dateTo < form.dateFrom) {
      toast.error("End date cannot be before start date.");

      return;
    }
    if (!isTravel && form.timeIn && form.timeIn <= form.timeOut) {
      toast.error("Expected return must be later than the time out.");

      return;
    }

    const x = me as any;
    const created = fileRequest({
      kind,
      employeeId: me.id,
      employeeName: getPayrollName(me),
      idNumber: String(me.id_number ?? ""),
      position: String(x.position ?? x.designation ?? "—"),
      destination: form.destination.trim(),
      purpose: form.purpose.trim(),
      dateFrom: form.dateFrom,
      dateTo,
      timeOut: isTravel ? "" : form.timeOut,
      timeIn: isTravel ? "" : form.timeIn,
      transport: isTravel ? form.transport.trim() : "",
    });

    toast.success(
      `${KIND_LABEL[kind]} ${created.controlNo} sent for approval.`,
    );
    setForm(EMPTY);
  };

  const isTravel = kind === "travel_order";

  return (
    <div className="min-h-full bg-gradient-to-br from-slate-50 via-blue-50/30 to-purple-50/20">
      <div className="bg-gradient-to-r from-blue-600 to-purple-600 shadow-lg">
        <div className="mx-auto w-full px-4 py-6 sm:px-6 sm:py-8 lg:px-8">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-white/15 ring-1 ring-white/20 sm:h-12 sm:w-12">
              <Route className="h-6 w-6 text-white sm:h-7 sm:w-7" />
            </div>
            <div className="min-w-0">
              <h1 className="text-2xl font-bold tracking-tight text-white sm:text-3xl">
                My Travel Order / Locator Slip
              </h1>
              <p className="mt-1 text-sm text-blue-100">
                File a request and track its approval.
                {me ? ` Filing as ${getPayrollName(me)}.` : ""}
              </p>
            </div>
          </div>
        </div>
      </div>

      <div className="grid items-start gap-5 px-4 py-5 sm:px-6 sm:py-8 lg:px-8 xl:grid-cols-[minmax(0,1fr)_400px]">
        {/* ── Form (first on mobile, right on desktop) ── */}
        <Card className="order-1 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm xl:order-2">
          <h2 className="mb-4 text-base font-semibold text-slate-900">
            New request
          </h2>

          <form className="space-y-4" onSubmit={submit}>
            <div className="inline-flex w-full overflow-hidden rounded-lg border border-slate-200">
              {(Object.keys(KIND_LABEL) as RequestKind[]).map((k) => (
                <Button
                  key={k}
                  className={`h-10 flex-1 rounded-none shadow-none ${
                    kind === k
                      ? "bg-slate-800 text-white hover:bg-slate-900"
                      : "bg-white text-slate-700 hover:bg-slate-50"
                  }`}
                  type="button"
                  variant="ghost"
                  onClick={() => setKind(k)}
                >
                  {KIND_LABEL[k]}
                </Button>
              ))}
            </div>
            <p className="text-xs text-slate-500">
              {isTravel
                ? "For official trips, with dates."
                : "For going out of the office during work hours."}
            </p>

            <Field label="Filing as">
              <select
                className={selectClass}
                value={meId}
                onChange={(e) => setMeId(e.target.value)}
              >
                {employees.length === 0 && <option value="">Loading…</option>}
                {employees.map((e) => (
                  <option key={e.id} value={String(e.id)}>
                    {getPayrollName(e)} ({String(e.id_number ?? "")})
                  </option>
                ))}
              </select>
            </Field>

            <Field label="Destination">
              <Input
                maxLength={200}
                placeholder="Where are you going?"
                value={form.destination}
                onChange={(e) => set({ destination: e.target.value })}
              />
            </Field>

            <Field label="Purpose">
              <textarea
                className={textareaClass}
                maxLength={1000}
                placeholder="Why are you going?"
                rows={3}
                value={form.purpose}
                onChange={(e) => set({ purpose: e.target.value })}
              />
            </Field>

            {isTravel ? (
              <>
                <div className="grid grid-cols-2 gap-3">
                  <Field label="Start date">
                    <Input
                      min={todayIso()}
                      type="date"
                      value={form.dateFrom}
                      onChange={(e) =>
                        set({
                          dateFrom: e.target.value,
                          dateTo:
                            form.dateTo && form.dateTo >= e.target.value
                              ? form.dateTo
                              : e.target.value,
                        })
                      }
                    />
                  </Field>
                  <Field label="End date">
                    <Input
                      min={form.dateFrom || todayIso()}
                      type="date"
                      value={form.dateTo}
                      onChange={(e) => set({ dateTo: e.target.value })}
                    />
                  </Field>
                </div>
                <Field label="Transportation (optional)">
                  <Input
                    maxLength={100}
                    placeholder="e.g. Government vehicle"
                    value={form.transport}
                    onChange={(e) => set({ transport: e.target.value })}
                  />
                </Field>
              </>
            ) : (
              <>
                <Field label="Date">
                  <Input
                    min={todayIso()}
                    type="date"
                    value={form.dateFrom}
                    onChange={(e) => set({ dateFrom: e.target.value })}
                  />
                </Field>
                <div className="grid grid-cols-2 gap-3">
                  <Field label="Time out">
                    <Input
                      type="time"
                      value={form.timeOut}
                      onChange={(e) => set({ timeOut: e.target.value })}
                    />
                  </Field>
                  <Field label="Expected return (optional)">
                    <Input
                      type="time"
                      value={form.timeIn}
                      onChange={(e) => set({ timeIn: e.target.value })}
                    />
                  </Field>
                </div>
              </>
            )}

            <Button
              className="h-11 w-full bg-gradient-to-r from-blue-600 to-purple-600 font-semibold text-white hover:from-blue-700 hover:to-purple-700"
              disabled={!me}
              type="submit"
            >
              <Send className="mr-2 h-4 w-4" />
              Send for approval
            </Button>
          </form>
        </Card>

        {/* ── My requests ── */}
        <Card className="order-2 min-w-0 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm xl:order-1">
          <div className="border-b border-slate-200 px-4 py-3">
            <h2 className="font-semibold text-slate-900">
              My requests{" "}
              <span className="font-normal text-slate-500">
                ({mine.length})
              </span>
            </h2>
          </div>

          {mine.length === 0 ? (
            <p className="px-4 py-10 text-center text-sm text-slate-500">
              You have no requests yet. Use the form to file one.
            </p>
          ) : (
            <ul className="divide-y divide-slate-100">
              {mine.map((r) => (
                <li
                  key={r.id}
                  className="flex flex-wrap items-start justify-between gap-x-4 gap-y-2 px-4 py-3"
                >
                  <div className="min-w-0">
                    <p className="flex flex-wrap items-center gap-x-2 text-sm font-medium text-slate-900">
                      <span className="font-mono text-xs text-slate-500">
                        {r.controlNo}
                      </span>
                      {KIND_LABEL[r.kind]}
                    </p>
                    <p className="truncate text-sm text-slate-700">
                      {r.destination}
                    </p>
                    <p className="text-xs text-slate-500">
                      {r.kind === "travel_order"
                        ? r.dateFrom === r.dateTo
                          ? prettyDate(r.dateFrom)
                          : `${prettyDate(r.dateFrom)} – ${prettyDate(r.dateTo)}`
                        : `${prettyDate(r.dateFrom)} · out ${prettyTime(r.timeOut)}${r.timeIn ? `, back ${prettyTime(r.timeIn)}` : ""}`}
                    </p>
                    {r.status === "Rejected" && r.remarks && (
                      <p className="mt-0.5 text-xs text-rose-700">
                        Reason: {r.remarks}
                      </p>
                    )}
                  </div>
                  <div className="flex flex-col items-end gap-1.5">
                    <span
                      className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-medium ring-1 ring-inset ${STATUS_STYLES[r.status]}`}
                    >
                      {r.status}
                    </span>
                    {r.status === "Pending" && (
                      <Button
                        className="h-8"
                        size="sm"
                        type="button"
                        variant="outline"
                        onClick={() => {
                          cancelRequest(r.id);
                          toast.success(`${r.controlNo} cancelled.`);
                        }}
                      >
                        Cancel
                      </Button>
                    )}
                    {r.status === "Approved" && r.decidedBy && (
                      <span className="text-xs text-slate-500">
                        Approved by {r.decidedBy}
                      </span>
                    )}
                  </div>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>
    </div>
  );
}
