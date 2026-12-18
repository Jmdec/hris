// File: app/admin/final-pay/page.tsx
"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import toast from "react-hot-toast";
import { Printer, Search, Wallet } from "lucide-react";

import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { type Employee } from "@/components/admin/employee-types";
import { fetchPayrollEmployees } from "@/lib/api";
import { MOCK_LEAVE_TYPES } from "@/lib/leave-types-mock";

/* ────────────────────────────────────────────────────────────────────────────
 * TERMINAL LEAVE BENEFITS
 *   Amount = leave credits x highest monthly salary x 0.0480769
 *   Only leave types marked "monetizable" in Leave Types are included
 *   (VL and SL in the mock).
 *
 *   MOCK: ang VL / SL balance ay SAMPLE lang (gawa mula sa employee id) at
 *   puwedeng i-edit sa page. Palitan ng totoong balance galing sa Leave
 *   Credits kapag may API na.
 *   I-verify ang formula at ang constant factor sa kasalukuyang CSC / COA
 *   rules bago gamitin sa totoong computation.
 * ──────────────────────────────────────────────────────────────────────────── */

const CONSTANT_FACTOR = 0.0480769;

const REASONS = [
  "Retirement",
  "Resignation",
  "Separation from service",
  "Death of employee",
  "Transfer to another agency",
] as const;

const num = (value: unknown): number => {
  const n = parseFloat(String(value ?? "").replace(/,/g, ""));

  return Number.isFinite(n) ? n : 0;
};
const round2 = (n: number) => Math.round((n + Number.EPSILON) * 100) / 100;
const money = (n: number) =>
  n.toLocaleString("en-US", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });

const isActive = (e: Employee) =>
  String(e.status).trim().toLowerCase() === "active";

const getPayrollName = (e: Employee) => {
  const x = e as any;
  const given = [x.first_name, x.middle_name, x.suffix]
    .filter(Boolean)
    .join(" ");

  return [x.last_name, given].filter(Boolean).join(", ") || "—";
};

// Same hidden list as the payroll page (the owner).
const HIDDEN_EMPLOYEES = ["sarmiento, angelle samson"];
const isHidden = (e: Employee) =>
  HIDDEN_EMPLOYEES.includes(getPayrollName(e).trim().toLowerCase());

const todayIso = () => new Date().toISOString().slice(0, 10);
const prettyDate = (iso: string): string => {
  if (!iso) return "—";

  const d = new Date(`${iso}T00:00:00`);

  return Number.isNaN(d.getTime())
    ? "—"
    : d.toLocaleDateString("en-US", {
        month: "long",
        day: "numeric",
        year: "numeric",
      });
};

// Sample balance so each employee has something to show in the demo.
const sampleCredits = (employeeId: number, code: string): number => {
  const seed = (employeeId * 37 + code.charCodeAt(0) * 11) % 90;

  return round2(20 + seed + (employeeId % 4) * 0.25);
};

const CELL = "border border-black px-2 py-1.5 align-top";

export default function TerminalLeavePage() {
  const router = useRouter();

  const [employees, setEmployees] = useState<Employee[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedId, setSelectedId] = useState<number | null>(null);

  // Typed values. Missing key = use the default.
  const [creditEdits, setCreditEdits] = useState<Record<string, string>>({});
  const [salaryEdits, setSalaryEdits] = useState<Record<number, string>>({});
  const [separationDates, setSeparationDates] = useState<
    Record<number, string>
  >({});
  const [reasons, setReasons] = useState<Record<number, string>>({});

  const [lguName, setLguName] = useState("LOCAL GOVERNMENT UNIT OF ________");
  const [preparedBy, setPreparedBy] = useState("________________");
  const [preparedTitle, setPreparedTitle] = useState("HRMO");

  // Leave types that count for terminal leave.
  const monetizable = MOCK_LEAVE_TYPES.filter((t) => t.monetizable && t.active);

  // ── auth ──
  useEffect(() => {
    if (!localStorage.getItem("adminSessionActive")) {
      router.push("/admin/login");
    }
  }, [router]);

  // ── employees ──
  useEffect(() => {
    (async () => {
      try {
        setEmployees(await fetchPayrollEmployees<Employee>());
      } catch (error) {
        toast.error(
          error instanceof Error
            ? error.message
            : "Failed to load employee records",
        );
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  const rows = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();

    return employees
      .filter((e) => !isHidden(e))
      .filter(
        (e) =>
          !q ||
          getPayrollName(e).toLowerCase().includes(q) ||
          String(e.id_number ?? "")
            .toLowerCase()
            .includes(q),
      )
      .slice()
      .sort((a, b) => {
        // Separated / inactive first: they are the ones who need this.
        const byStatus = Number(isActive(a)) - Number(isActive(b));

        if (byStatus !== 0) return byStatus;

        return String(a.id_number ?? "").localeCompare(
          String(b.id_number ?? ""),
          undefined,
          { numeric: true, sensitivity: "base" },
        );
      });
  }, [employees, searchQuery]);

  const current = rows.find((e) => e.id === selectedId) ?? rows[0] ?? null;

  // ── computation ──
  const calc = useMemo(() => {
    if (!current) return null;

    const id = current.id;
    const salary =
      salaryEdits[id] !== undefined
        ? num(salaryEdits[id])
        : num(current.salary);
    const dailyRate = salary * CONSTANT_FACTOR;
    const lines = monetizable.map((t) => {
      const key = `${id}|${t.code}`;
      const days =
        creditEdits[key] !== undefined
          ? num(creditEdits[key])
          : sampleCredits(id, t.code);

      return {
        code: t.code,
        name: t.name,
        days,
        amount: round2(days * dailyRate),
      };
    });
    const totalDays = round2(lines.reduce((s, l) => s + l.days, 0));
    const total = round2(totalDays * salary * CONSTANT_FACTOR);

    return { salary, dailyRate, lines, totalDays, total };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [current, creditEdits, salaryEdits]);

  const x = current as any;
  const separationDate = current
    ? (separationDates[current.id] ?? todayIso())
    : todayIso();
  const reason = current ? (reasons[current.id] ?? REASONS[0]) : REASONS[0];

  const handlePrint = () => {
    if (!current) {
      toast.error("Select an employee first.");

      return;
    }
    window.print();
  };

  return (
    <div className="min-h-full bg-gradient-to-br from-slate-50 via-blue-50/30 to-purple-50/20">
      <style>{`
        @media print {
          @page { size: A4 portrait; margin: 15mm; }
          body * { visibility: hidden !important; }
          #terminal-leave, #terminal-leave * { visibility: visible !important; }
          #terminal-leave {
            position: absolute; left: 0; top: 0; width: 100%;
            box-shadow: none !important; border: none !important;
          }
        }
      `}</style>

      {/* ── Header ── */}
      <div className="bg-gradient-to-r from-blue-600 to-purple-600 shadow-lg">
        <div className="mx-auto w-full px-4 py-6 sm:px-6 sm:py-8 lg:px-8">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-white/15 ring-1 ring-white/20 sm:h-12 sm:w-12">
              <Wallet className="h-6 w-6 text-white sm:h-7 sm:w-7" />
            </div>
            <div className="min-w-0">
              <h1 className="text-2xl font-bold tracking-tight text-white sm:text-3xl lg:text-4xl">
                Terminal Leave Benefits
              </h1>
              <p className="mt-1 text-sm text-blue-100">
                Leave credits × highest monthly salary × {CONSTANT_FACTOR}
              </p>
            </div>
          </div>
        </div>
      </div>

      <div className="grid w-full min-w-0 grid-cols-1 gap-5 px-4 py-5 sm:px-6 sm:py-8 lg:grid-cols-[320px_minmax(0,1fr)] lg:px-8">
        {/* ── Employee list ── */}
        <Card className="flex max-h-[80vh] flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
          <div className="relative border-b border-slate-100 p-3">
            <Search className="pointer-events-none absolute left-6 top-6 h-4 w-4 text-slate-400" />
            <Input
              aria-label="Search employees"
              className="h-10 pl-9"
              placeholder="Search by name or ID number"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </div>
          <ul className="min-h-0 flex-1 divide-y divide-slate-100 overflow-y-auto">
            {loading ? (
              <li className="flex h-32 items-center justify-center text-sm text-slate-500">
                Loading employees...
              </li>
            ) : rows.length === 0 ? (
              <li className="flex h-32 items-center justify-center px-4 text-center text-sm text-slate-500">
                No employees match your search.
              </li>
            ) : (
              rows.map((e) => (
                <li key={e.id}>
                  <button
                    className={`flex w-full items-center justify-between gap-2 px-4 py-2.5 text-left transition-colors ${
                      current?.id === e.id ? "bg-blue-50" : "hover:bg-slate-50"
                    }`}
                    type="button"
                    onClick={() => setSelectedId(e.id)}
                  >
                    <span className="min-w-0">
                      <span className="block truncate text-sm font-medium text-slate-900">
                        {getPayrollName(e)}
                      </span>
                      <span className="font-mono text-xs text-slate-500">
                        {e.id_number}
                      </span>
                    </span>
                    {!isActive(e) && (
                      <span className="shrink-0 rounded-full bg-amber-50 px-2 py-0.5 text-[10px] font-semibold text-amber-700 ring-1 ring-inset ring-amber-200">
                        {String(e.status)}
                      </span>
                    )}
                  </button>
                </li>
              ))
            )}
          </ul>
        </Card>

        <div className="min-w-0 space-y-5">
          {!current || !calc ? (
            <Card className="flex h-64 items-center justify-center rounded-2xl border border-slate-200 bg-white text-sm text-slate-500 shadow-sm">
              {loading ? "Loading..." : "Select an employee."}
            </Card>
          ) : (
            <>
              {/* ── Inputs ── */}
              <Card className="space-y-4 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="min-w-0">
                    <h2 className="truncate text-base font-semibold text-slate-900">
                      {getPayrollName(current)}
                    </h2>
                    <p className="text-xs text-slate-500">
                      ID {current.id_number} · {String(current.status)}
                    </p>
                  </div>
                  <Button
                    className="h-10 bg-gradient-to-r from-blue-600 to-purple-600 text-white hover:from-blue-700 hover:to-purple-700"
                    type="button"
                    onClick={handlePrint}
                  >
                    <Printer className="mr-2 h-4 w-4" />
                    Print computation
                  </Button>
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                  <label className="block">
                    <span className="mb-1 block text-xs font-medium text-slate-600">
                      Highest monthly salary
                    </span>
                    <Input
                      className="h-10"
                      inputMode="decimal"
                      value={
                        salaryEdits[current.id] ??
                        String(num(current.salary) || "")
                      }
                      onChange={(e) =>
                        setSalaryEdits({
                          ...salaryEdits,
                          [current.id]: e.target.value,
                        })
                      }
                    />
                  </label>
                  <label className="block">
                    <span className="mb-1 block text-xs font-medium text-slate-600">
                      Date of separation
                    </span>
                    <Input
                      className="h-10"
                      type="date"
                      value={separationDate}
                      onChange={(e) =>
                        setSeparationDates({
                          ...separationDates,
                          [current.id]: e.target.value,
                        })
                      }
                    />
                  </label>
                  <label className="block">
                    <span className="mb-1 block text-xs font-medium text-slate-600">
                      Reason
                    </span>
                    <Select
                      value={reason}
                      onValueChange={(v) =>
                        setReasons({ ...reasons, [current.id]: v })
                      }
                    >
                      <SelectTrigger className="h-10">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent
                        className="z-[999] border border-slate-200 bg-white text-slate-900 shadow-xl"
                        position="popper"
                      >
                        {REASONS.map((r) => (
                          <SelectItem key={r} value={r}>
                            {r}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </label>
                </div>

                <div>
                  <p className="mb-2 text-xs font-medium text-slate-600">
                    Leave credits (days) · sample balance, edit as needed
                  </p>
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    {monetizable.map((t) => {
                      const key = `${current.id}|${t.code}`;

                      return (
                        <label key={t.code} className="block">
                          <span className="mb-1 block text-xs text-slate-500">
                            {t.name} ({t.code})
                          </span>
                          <Input
                            className="h-10"
                            inputMode="decimal"
                            value={
                              creditEdits[key] ??
                              String(sampleCredits(current.id, t.code))
                            }
                            onChange={(e) =>
                              setCreditEdits({
                                ...creditEdits,
                                [key]: e.target.value,
                              })
                            }
                          />
                        </label>
                      );
                    })}
                  </div>
                  {monetizable.length === 0 && (
                    <p className="text-xs text-red-600">
                      No monetizable leave types. Turn on “Can be monetized” in
                      Leave Types.
                    </p>
                  )}
                </div>

                {calc.salary === 0 && (
                  <p className="text-xs text-red-600">
                    No monthly rate found. Enter the highest monthly salary.
                  </p>
                )}

                <div className="grid grid-cols-1 gap-3 border-t border-slate-100 pt-4 sm:grid-cols-3">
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
                      Prepared by
                    </span>
                    <Input
                      className="h-9"
                      value={preparedBy}
                      onChange={(e) => setPreparedBy(e.target.value)}
                    />
                  </label>
                  <label className="block">
                    <span className="mb-1 block text-xs font-medium text-slate-600">
                      Title
                    </span>
                    <Input
                      className="h-9"
                      value={preparedTitle}
                      onChange={(e) => setPreparedTitle(e.target.value)}
                    />
                  </label>
                </div>
              </Card>

              {/* ── Computation sheet (this is what prints) ── */}
              <div className="overflow-x-auto">
                <div
                  className="mx-auto w-full min-w-[560px] max-w-[800px] border border-slate-200 bg-white p-8 text-[12px] leading-snug text-black shadow-sm"
                  id="terminal-leave"
                  style={{ fontFamily: "Georgia, 'Times New Roman', serif" }}
                >
                  <div className="text-center">
                    <p className="text-[11px]">Republic of the Philippines</p>
                    <p className="text-sm font-bold">{lguName}</p>
                    <p className="mt-3 text-lg font-bold tracking-wide">
                      COMPUTATION OF TERMINAL LEAVE BENEFITS
                    </p>
                  </div>

                  <table className="mt-4 w-full border-collapse">
                    <tbody>
                      <tr>
                        <td className={`${CELL} w-[150px] font-bold`}>Name</td>
                        <td className={CELL}>{getPayrollName(current)}</td>
                      </tr>
                      <tr>
                        <td className={`${CELL} font-bold`}>Employee ID</td>
                        <td className={CELL}>{String(current.id_number)}</td>
                      </tr>
                      <tr>
                        <td className={`${CELL} font-bold`}>Position</td>
                        <td className={CELL}>
                          {String(x.position ?? x.designation ?? "—")}
                        </td>
                      </tr>
                      <tr>
                        <td className={`${CELL} font-bold`}>
                          Date of separation
                        </td>
                        <td className={CELL}>{prettyDate(separationDate)}</td>
                      </tr>
                      <tr>
                        <td className={`${CELL} font-bold`}>Reason</td>
                        <td className={CELL}>{reason}</td>
                      </tr>
                      <tr>
                        <td className={`${CELL} font-bold`}>
                          Highest monthly salary
                        </td>
                        <td className={CELL}>₱{money(calc.salary)}</td>
                      </tr>
                      <tr>
                        <td className={`${CELL} font-bold`}>
                          Daily rate (× {CONSTANT_FACTOR})
                        </td>
                        <td className={CELL}>
                          ₱{money(calc.dailyRate)} per day
                        </td>
                      </tr>
                    </tbody>
                  </table>

                  <table className="mt-4 w-full border-collapse text-[11px]">
                    <thead>
                      <tr className="bg-slate-100 font-bold">
                        <th className={`${CELL} text-left`}>Leave type</th>
                        <th className={`${CELL} text-right`}>Credits (days)</th>
                        <th className={`${CELL} text-right`}>Amount</th>
                      </tr>
                    </thead>
                    <tbody>
                      {calc.lines.map((l) => (
                        <tr key={l.code}>
                          <td className={CELL}>
                            {l.name} ({l.code})
                          </td>
                          <td className={`${CELL} text-right tabular-nums`}>
                            {l.days}
                          </td>
                          <td className={`${CELL} text-right tabular-nums`}>
                            ₱{money(l.amount)}
                          </td>
                        </tr>
                      ))}
                      <tr className="bg-slate-100 font-bold">
                        <td className={CELL}>TOTAL TERMINAL LEAVE BENEFITS</td>
                        <td className={`${CELL} text-right tabular-nums`}>
                          {calc.totalDays}
                        </td>
                        <td className={`${CELL} text-right tabular-nums`}>
                          ₱{money(calc.total)}
                        </td>
                      </tr>
                    </tbody>
                  </table>

                  <p className="mt-3 text-[10px] italic">
                    Computation: total leave credits × highest monthly salary ×{" "}
                    {CONSTANT_FACTOR}. Only leave types that can be monetized
                    are included.
                  </p>

                  <div className="mt-10 flex justify-end">
                    <div className="min-w-[240px] text-center">
                      <p className="mb-6 text-left text-[11px]">Prepared by:</p>
                      <p className="border-b border-black pb-0.5 font-bold">
                        {preparedBy}
                      </p>
                      <p className="mt-0.5 text-[11px]">{preparedTitle}</p>
                    </div>
                  </div>
                </div>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
