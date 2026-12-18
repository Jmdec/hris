"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import toast from "react-hot-toast";
import { FileImage, FileSpreadsheet, Gift, Search } from "lucide-react";

import { Card, CardContent } from "@/components/ui/card";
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
import {
  MOCK_BONUS_RULES,
  MOCK_PAY_COMPONENTS,
} from "@/lib/pay-components-mock";
import {
  exportPayrollJpg,
  exportPayrollXlsx,
  type ExportColumn,
  type PayrollExportData,
} from "@/lib/payroll-export";

/* ────────────────────────────────────────────────────────────────────────────
 * BONUSES & CASH GIFT  (LGU)
 *   Rules come from lib/pay-components-mock.ts:
 *     MOCK_BONUS_RULES   -> Mid-Year, Year-End, Cash Gift, PEI
 *                           (walang `amount` = 1 month basic; may `amount` = fixed)
 *     MOCK_PAY_COMPONENTS (CLOTH, per_year) -> Clothing Allowance, taunang benepisyo
 *   MOCK data lang ito. I-verify ang halaga sa DBM circulars bago ang totoong gamit.
 * ──────────────────────────────────────────────────────────────────────────── */

type BonusRule = {
  key: string;
  label: string;
  release: string; // "May", "Nov", "Yearly"
  kind: "basic" | "fixed";
  value: number; // basic: multiplier of monthly basic; fixed: peso amount
  yearly?: boolean; // annual benefit, off by default in the total
};

const clothing = MOCK_PAY_COMPONENTS.find(
  (c) => c.code === "CLOTH" && c.basis === "per_year" && c.active,
);

const BONUS_RULES: BonusRule[] = [
  ...MOCK_BONUS_RULES.map(
    (r): BonusRule => ({
      key: r.code,
      label: r.code === "PEI" ? "PEI" : r.name,
      release: r.release.slice(0, 3),
      kind: r.amount === undefined ? "basic" : "fixed",
      value: r.amount ?? 1,
    }),
  ),
  ...(clothing
    ? [
        {
          key: clothing.code,
          label: "Clothing Allowance",
          release: "Yearly",
          kind: "fixed",
          value: clothing.value,
          yearly: true,
        } as BonusRule,
      ]
    : []),
];

// ── helpers ──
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

const amountOf = (rule: BonusRule, monthlyBasic: number): number =>
  round2(rule.kind === "basic" ? monthlyBasic * rule.value : rule.value);

const TH =
  "whitespace-nowrap border border-slate-300 px-2 py-2 text-center text-[10px] font-bold leading-tight text-slate-800";
const TD =
  "border border-slate-200 px-2 py-1.5 text-right text-xs tabular-nums";

export default function BonusesPage() {
  const router = useRouter();
  const today = new Date();

  const [year, setYear] = useState(today.getFullYear());
  const [searchQuery, setSearchQuery] = useState("");
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [loading, setLoading] = useState(true);

  // Which bonuses count in the total, and which employees are ticked.
  const [enabled, setEnabled] = useState<Set<string>>(
    () => new Set(BONUS_RULES.filter((r) => !r.yearly).map((r) => r.key)),
  );
  const [selected, setSelected] = useState<Set<number>>(new Set());

  // ── auth ──
  useEffect(() => {
    if (!localStorage.getItem("adminSessionActive")) {
      router.push("/admin/login");
    }
  }, [router]);

  // ── employees (same endpoint as the payroll page) ──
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

  const activeRules = BONUS_RULES.filter((r) => enabled.has(r.key));

  // ── rows ──
  const computed = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();

    return employees
      .filter((e) => !isHidden(e) && isActive(e))
      .filter(
        (e) =>
          !q ||
          getPayrollName(e).toLowerCase().includes(q) ||
          String(e.id_number ?? "")
            .toLowerCase()
            .includes(q),
      )
      .slice()
      .sort((a, b) =>
        String(a.id_number ?? "").localeCompare(
          String(b.id_number ?? ""),
          undefined,
          { numeric: true, sensitivity: "base" },
        ),
      )
      .map((employee) => {
        const basic = num(employee.salary);
        const amounts: Record<string, number> = {};

        for (const r of BONUS_RULES) amounts[r.key] = amountOf(r, basic);

        const total = round2(
          activeRules.reduce((sum, r) => sum + amounts[r.key], 0),
        );

        return { employee, basic, amounts, total };
      });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [employees, searchQuery, enabled]);

  const sumOf = (list: typeof computed) => ({
    total: round2(list.reduce((s, c) => s + c.total, 0)),
    byRule: Object.fromEntries(
      BONUS_RULES.map((r) => [
        r.key,
        round2(list.reduce((s, c) => s + c.amounts[r.key], 0)),
      ]),
    ) as Record<string, number>,
  });

  const grand = sumOf(computed);
  const selectedRows = computed.filter((c) => selected.has(c.employee.id));
  const selectedTotal = sumOf(selectedRows).total;
  const allTicked =
    computed.length > 0 && computed.every((c) => selected.has(c.employee.id));
  const missingRates = computed.filter((c) => c.basic === 0).length;

  const toggleRule = (key: string) =>
    setEnabled((prev) => {
      const next = new Set(prev);

      if (next.has(key)) next.delete(key);
      else next.add(key);

      return next;
    });

  const toggleRow = (id: number) =>
    setSelected((prev) => {
      const next = new Set(prev);

      if (next.has(id)) next.delete(id);
      else next.add(id);

      return next;
    });

  const toggleAll = () =>
    setSelected(
      allTicked ? new Set() : new Set(computed.map((c) => c.employee.id)),
    );

  // ── export (ticked employees, or everyone if none are ticked) ──
  const handleExport = (type: "xlsx" | "jpg") => {
    const list = selectedRows.length > 0 ? selectedRows : computed;

    if (list.length === 0) {
      toast.error("Nothing to export.");

      return;
    }

    const columns: ExportColumn[] = [
      { label: "EMPLOYEE ID", group: "details", kind: "text" },
      { label: "EMPLOYEE NAME", group: "details", kind: "name" },
      { label: "MO.RATE", group: "details", kind: "amount" },
      ...activeRules.map(
        (r): ExportColumn => ({
          label: r.label.toUpperCase(),
          group: "earnings",
          kind: "money",
        }),
      ),
      { label: "TOTAL", group: "net", kind: "amount" },
    ];
    const sums = sumOf(list);
    const exportData: PayrollExportData = {
      title: `Bonuses & Cash Gift ${year} (${list.length} employees)`,
      fileName: `Bonuses_${year}`,
      columns,
      rows: list.map(({ employee, basic, amounts, total }) => [
        String(employee.id_number ?? ""),
        getPayrollName(employee),
        basic,
        ...activeRules.map((r) => amounts[r.key]),
        total,
      ]),
      totals: {
        [columns.length - 1]: sums.total,
      },
    };

    try {
      if (type === "xlsx") exportPayrollXlsx(exportData);
      else exportPayrollJpg(exportData);
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Failed to export the table",
      );
    }
  };

  const yearOptions = [year - 2, year - 1, year, year + 1];

  return (
    <div className="min-h-full bg-gradient-to-br from-slate-50 via-blue-50/30 to-purple-50/20">
      {/* ── Header ── */}
      <div className="bg-gradient-to-r from-blue-600 to-purple-600 shadow-lg">
        <div className="mx-auto w-full px-4 py-6 sm:px-6 sm:py-8 lg:px-8">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-white/15 ring-1 ring-white/20 sm:h-12 sm:w-12">
              <Gift className="h-6 w-6 text-white sm:h-7 sm:w-7" />
            </div>
            <div className="min-w-0">
              <h1 className="text-2xl font-bold tracking-tight text-white sm:text-3xl lg:text-4xl">
                Bonuses &amp; Cash Gift
              </h1>
              <p className="mt-1 text-sm text-blue-100">
                Year {year} · Mid-Year, Year-End, Cash Gift, PEI
              </p>
            </div>
          </div>

          {!loading && (
            <div className="mt-5 flex flex-wrap items-center gap-x-4 gap-y-2 text-sm text-blue-100">
              <span>
                <span className="font-semibold text-white">
                  {computed.length}
                </span>{" "}
                employees
              </span>
              <span className="hidden h-4 w-px bg-white/30 sm:block" />
              <span>
                Grand total{" "}
                <span className="font-semibold text-white">
                  ₱{money(grand.total)}
                </span>
              </span>
              <span className="hidden h-4 w-px bg-white/30 sm:block" />
              <span>
                Selected ({selectedRows.length}){" "}
                <span className="font-semibold text-white">
                  ₱{money(selectedTotal)}
                </span>
              </span>
            </div>
          )}
        </div>
      </div>

      <div className="w-full min-w-0 space-y-5 px-4 py-5 sm:px-6 sm:py-8 lg:px-8">
        {/* ── Controls ── */}
        <Card className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
          <div className="space-y-3 p-4 sm:p-5">
            <div className="flex flex-wrap items-end gap-3">
              <Select
                value={String(year)}
                onValueChange={(v) => setYear(Number(v))}
              >
                <SelectTrigger className="h-10 w-[100px]">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent
                  className="z-[999] border border-slate-200 bg-white text-slate-900 shadow-xl"
                  position="popper"
                >
                  {yearOptions.map((y) => (
                    <SelectItem key={y} value={String(y)}>
                      {y}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>

              <div className="relative min-w-[220px] max-w-sm flex-1">
                <Search className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-slate-400" />
                <Input
                  aria-label="Search employees"
                  className="h-10 pl-9"
                  placeholder="Search by name or ID number"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                />
              </div>

              <div className="ml-auto flex flex-wrap items-center gap-2">
                <Button
                  className="h-10"
                  disabled={loading || computed.length === 0}
                  type="button"
                  variant="outline"
                  onClick={() => handleExport("xlsx")}
                >
                  <FileSpreadsheet className="mr-2 h-4 w-4" />
                  Excel
                </Button>
                <Button
                  className="h-10"
                  disabled={loading || computed.length === 0}
                  type="button"
                  variant="outline"
                  onClick={() => handleExport("jpg")}
                >
                  <FileImage className="mr-2 h-4 w-4" />
                  JPG
                </Button>
              </div>
            </div>

            {/* Which bonuses count in the total */}
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs text-slate-500">Include in total:</span>
              {BONUS_RULES.map((r) => {
                const on = enabled.has(r.key);

                return (
                  <button
                    key={r.key}
                    aria-pressed={on}
                    className={`rounded-full border px-3 py-1 text-xs font-medium transition-colors ${
                      on
                        ? "border-blue-600 bg-blue-600 text-white"
                        : "border-slate-300 bg-white text-slate-600 hover:bg-slate-50"
                    }`}
                    type="button"
                    onClick={() => toggleRule(r.key)}
                  >
                    {r.label}
                  </button>
                );
              })}
            </div>

            <p className="text-xs text-slate-500">
              Tick employees to see a selected total. Export uses the ticked
              employees, or everyone if none are ticked.
            </p>

            {missingRates > 0 && (
              <p className="text-xs text-red-600">
                {missingRates} employee{missingRates === 1 ? "" : "s"} have no
                monthly rate in the masterfile.
              </p>
            )}
          </div>
        </Card>

        {/* ── Table ── */}
        <Card className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
          <CardContent className="p-0">
            <div className="max-h-[72vh] w-full overflow-auto">
              <table className="w-max min-w-full border-collapse text-slate-800">
                <thead className="sticky top-0 z-30">
                  <tr>
                    <th className={`${TH} w-[44px] bg-green-200`}>
                      <input
                        aria-label="Select all employees"
                        checked={allTicked}
                        type="checkbox"
                        onChange={toggleAll}
                      />
                    </th>
                    <th className={`${TH} w-[90px] bg-green-200`}>
                      EMPLOYEE ID
                    </th>
                    <th className={`${TH} w-[230px] bg-green-200`}>
                      EMPLOYEE NAME
                    </th>
                    <th className={`${TH} w-[110px] bg-green-200`}>MO.RATE</th>
                    {BONUS_RULES.map((r) => (
                      <th
                        key={r.key}
                        className={`${TH} w-[130px] ${
                          enabled.has(r.key)
                            ? "bg-lime-100"
                            : "bg-slate-100 text-slate-400"
                        }`}
                      >
                        {r.label.toUpperCase()}
                        <div className="mt-0.5 text-[9px] font-normal">
                          {r.release}
                        </div>
                      </th>
                    ))}
                    <th className={`${TH} w-[130px] bg-amber-100`}>TOTAL</th>
                  </tr>
                </thead>

                <tbody>
                  {loading ? (
                    <tr>
                      <td
                        className="h-48 text-center text-xs text-slate-500"
                        colSpan={5 + BONUS_RULES.length}
                      >
                        Loading employees...
                      </td>
                    </tr>
                  ) : computed.length === 0 ? (
                    <tr>
                      <td
                        className="h-48 text-center text-xs text-slate-500"
                        colSpan={5 + BONUS_RULES.length}
                      >
                        No employees match your search.
                      </td>
                    </tr>
                  ) : (
                    computed.map(({ employee, basic, amounts, total }) => {
                      const id = employee.id;
                      const ticked = selected.has(id);

                      return (
                        <tr
                          key={id}
                          className={
                            ticked ? "bg-blue-50" : "hover:bg-blue-50/40"
                          }
                        >
                          <td className="border border-slate-200 text-center">
                            <input
                              aria-label={`Select ${getPayrollName(employee)}`}
                              checked={ticked}
                              type="checkbox"
                              onChange={() => toggleRow(id)}
                            />
                          </td>
                          <td className="whitespace-nowrap border border-slate-200 px-3 py-1.5 text-center font-mono text-xs">
                            {employee.id_number}
                          </td>
                          <td className="whitespace-nowrap border border-slate-200 px-3 py-1.5 text-left text-xs font-medium">
                            {getPayrollName(employee)}
                          </td>
                          <td className={`${TD} text-slate-500`}>
                            {money(basic)}
                          </td>
                          {BONUS_RULES.map((r) => (
                            <td
                              key={r.key}
                              className={`${TD} ${
                                enabled.has(r.key) ? "" : "text-slate-300"
                              }`}
                            >
                              {money(amounts[r.key])}
                            </td>
                          ))}
                          <td className={`${TD} bg-amber-50 font-bold`}>
                            {money(total)}
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>

                {!loading && computed.length > 0 && (
                  <tfoot className="sticky bottom-0 z-30 text-xs font-bold">
                    <tr className="bg-slate-100">
                      <td
                        className="border border-slate-300 px-3 py-2 text-right"
                        colSpan={4}
                      >
                        TOTAL ({computed.length})
                      </td>
                      {BONUS_RULES.map((r) => (
                        <td
                          key={r.key}
                          className="border border-slate-300 px-2 py-2 text-right tabular-nums"
                        >
                          {money(grand.byRule[r.key])}
                        </td>
                      ))}
                      <td className="border border-slate-300 bg-amber-100 px-2 py-2 text-right tabular-nums">
                        {money(grand.total)}
                      </td>
                    </tr>
                    <tr className="bg-blue-100">
                      <td
                        className="border border-slate-300 px-3 py-2 text-right"
                        colSpan={4 + BONUS_RULES.length}
                      >
                        SELECTED TOTAL ({selectedRows.length})
                      </td>
                      <td className="border border-slate-300 bg-blue-200 px-2 py-2 text-right tabular-nums">
                        {money(selectedTotal)}
                      </td>
                    </tr>
                  </tfoot>
                )}
              </table>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
