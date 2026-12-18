// File: app/admin/remittances/page.tsx
"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import toast from "react-hot-toast";
import { Download, Landmark, Printer, Search } from "lucide-react";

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
import { MOCK_PAY_COMPONENTS } from "@/lib/pay-components-mock";

/* ────────────────────────────────────────────────────────────────────────────
 * REMITTANCES  (monthly lists per agency)
 *   GSIS       = basic x employee % / employer %        (pay-components-mock)
 *   PhilHealth = salary base (with floor and ceiling) x %
 *   Pag-IBIG   = salary base (with a maximum) x %
 *   BIR        = withholding tax on (basic - employee contributions)
 *
 * Rates come from MOCK_PAY_COMPONENTS (GSIS-PS, PHIC, HDMF).
 * SAMPLE lang ang mga sumusunod. I-verify sa kasalukuyang batas at circulars:
 *   - PhilHealth floor at ceiling (PHIC_FLOOR / PHIC_CEILING)
 *   - Pag-IBIG maximum fund salary (HDMF_MAX_BASE)
 *   - BIR monthly withholding table (TAX_BRACKETS)
 * Basic salary lang ang ginagamit. Walang allowance, walang absences.
 * ──────────────────────────────────────────────────────────────────────────── */

type Agency = "gsis" | "phic" | "hdmf" | "bir";

const AGENCIES: { key: Agency; label: string; full: string }[] = [
  { key: "gsis", label: "GSIS", full: "Government Service Insurance System" },
  {
    key: "phic",
    label: "PhilHealth",
    full: "Philippine Health Insurance Corp.",
  },
  { key: "hdmf", label: "Pag-IBIG", full: "Home Development Mutual Fund" },
  { key: "bir", label: "BIR", full: "Bureau of Internal Revenue" },
];

const PHIC_FLOOR = 10_000;
const PHIC_CEILING = 100_000;
const HDMF_MAX_BASE = 10_000;

// Monthly withholding: [from, base tax, rate over `from`]
const TAX_BRACKETS: [number, number, number][] = [
  [0, 0, 0],
  [20_833, 0, 0.15],
  [33_333, 1_875, 0.2],
  [66_667, 8_541.8, 0.25],
  [166_667, 33_541.8, 0.3],
  [666_667, 183_541.8, 0.35],
];

const MONTHS = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
];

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

const component = (code: string) =>
  MOCK_PAY_COMPONENTS.find((c) => c.code === code);

// Rates (%) from the mock, with a fallback if a component is missing.
const RATES = {
  gsis: {
    ee: component("GSIS-PS")?.value ?? 9,
    er: component("GSIS-PS")?.employerShare ?? 12,
  },
  phic: {
    ee: component("PHIC")?.value ?? 2.5,
    er: component("PHIC")?.employerShare ?? 2.5,
  },
  hdmf: {
    ee: component("HDMF")?.value ?? 2,
    er: component("HDMF")?.employerShare ?? 2,
  },
};

const withholdingTax = (taxable: number): number => {
  if (taxable <= 0) return 0;

  let bracket = TAX_BRACKETS[0];

  for (const b of TAX_BRACKETS) if (taxable >= b[0]) bracket = b;

  return round2(bracket[1] + (taxable - bracket[0]) * bracket[2]);
};

type Line = { base: number; ee: number; er: number };

// Employee and employer contributions for one employee, all agencies.
const contributions = (basic: number) => {
  const gsis: Line = {
    base: basic,
    ee: round2((basic * RATES.gsis.ee) / 100),
    er: round2((basic * RATES.gsis.er) / 100),
  };
  const phicBase = Math.min(Math.max(basic, PHIC_FLOOR), PHIC_CEILING);
  const phic: Line =
    basic > 0
      ? {
          base: phicBase,
          ee: round2((phicBase * RATES.phic.ee) / 100),
          er: round2((phicBase * RATES.phic.er) / 100),
        }
      : { base: 0, ee: 0, er: 0 };
  const hdmfBase = Math.min(basic, HDMF_MAX_BASE);
  const hdmf: Line = {
    base: hdmfBase,
    ee: round2((hdmfBase * RATES.hdmf.ee) / 100),
    er: round2((hdmfBase * RATES.hdmf.er) / 100),
  };
  const taxable = Math.max(0, basic - gsis.ee - phic.ee - hdmf.ee);
  const bir: Line = {
    base: round2(taxable),
    ee: withholdingTax(taxable),
    er: 0,
  };

  return { gsis, phic, hdmf, bir };
};

const BASE_LABEL: Record<Agency, string> = {
  gsis: "Basic salary",
  phic: "Salary base",
  hdmf: "Fund salary",
  bir: "Taxable income",
};
const EE_LABEL: Record<Agency, string> = {
  gsis: "Employee share",
  phic: "Employee share",
  hdmf: "Employee share",
  bir: "Tax withheld",
};

const TH =
  "whitespace-nowrap border border-slate-300 bg-slate-100 px-2 py-2 text-center text-[11px] font-bold text-slate-800";
const TD = "border border-slate-200 px-2 py-1.5 text-xs";

export default function RemittancesPage() {
  const router = useRouter();
  const now = new Date();

  const [employees, setEmployees] = useState<Employee[]>([]);
  const [loading, setLoading] = useState(true);
  const [agency, setAgency] = useState<Agency>("gsis");
  const [month, setMonth] = useState(now.getMonth());
  const [year, setYear] = useState(now.getFullYear());
  const [searchQuery, setSearchQuery] = useState("");
  const [lguName, setLguName] = useState("LOCAL GOVERNMENT UNIT OF ________");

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
        const all = contributions(basic);

        return { employee, basic, line: all[agency] };
      });
  }, [employees, searchQuery, agency]);

  const totals = useMemo(
    () =>
      computed.reduce(
        (acc, c) => ({
          base: acc.base + c.line.base,
          ee: acc.ee + c.line.ee,
          er: acc.er + c.line.er,
        }),
        { base: 0, ee: 0, er: 0 },
      ),
    [computed],
  );

  const meta = AGENCIES.find((a) => a.key === agency)!;
  const isTax = agency === "bir";
  const period = `${MONTHS[month]} ${year}`;
  const missingRates = computed.filter((c) => c.basic === 0).length;

  const handleExport = () => {
    if (computed.length === 0) {
      toast.error("Nothing to export.");

      return;
    }

    const esc = (v: string | number) => `"${String(v).replace(/"/g, '""')}"`;
    const header = [
      "Employee ID",
      "Name",
      "Monthly Basic",
      BASE_LABEL[agency],
      EE_LABEL[agency],
      ...(isTax ? [] : ["Employer share", "Total remittance"]),
    ];
    const lines = computed.map(({ employee, basic, line }) =>
      [
        String(employee.id_number ?? ""),
        getPayrollName(employee),
        basic,
        line.base,
        line.ee,
        ...(isTax ? [] : [line.er, round2(line.ee + line.er)]),
      ]
        .map(esc)
        .join(","),
    );
    const blob = new Blob(
      ["\uFEFF" + [header.map(esc).join(","), ...lines].join("\r\n")],
      { type: "text/csv;charset=utf-8;" },
    );
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");

    a.href = url;
    a.download = `${meta.label}_${year}-${String(month + 1).padStart(2, "0")}.csv`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  };

  const yearOptions = [
    now.getFullYear() - 2,
    now.getFullYear() - 1,
    now.getFullYear(),
    now.getFullYear() + 1,
  ];

  return (
    <div className="min-h-full bg-gradient-to-br from-slate-50 via-blue-50/30 to-purple-50/20">
      <style>{`
        @media print {
          @page { size: A4 landscape; margin: 12mm; }
          body * { visibility: hidden !important; }
          #remittance-sheet, #remittance-sheet * { visibility: visible !important; }
          #remittance-sheet {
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
              <Landmark className="h-6 w-6 text-white sm:h-7 sm:w-7" />
            </div>
            <div className="min-w-0">
              <h1 className="text-2xl font-bold tracking-tight text-white sm:text-3xl lg:text-4xl">
                Remittances
              </h1>
              <p className="mt-1 text-sm text-blue-100">
                GSIS, PhilHealth, Pag-IBIG and BIR lists · {period}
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
                {meta.label} total{" "}
                <span className="font-semibold text-white">
                  ₱{money(round2(totals.ee + totals.er))}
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
            <div className="inline-flex flex-wrap overflow-hidden rounded-lg border border-slate-200">
              {AGENCIES.map((a) => (
                <Button
                  key={a.key}
                  className={`h-10 rounded-none px-4 shadow-none ${
                    agency === a.key
                      ? "bg-slate-800 text-white hover:bg-slate-900"
                      : "bg-white text-slate-700 hover:bg-slate-50"
                  }`}
                  type="button"
                  variant="ghost"
                  onClick={() => setAgency(a.key)}
                >
                  {a.label}
                </Button>
              ))}
            </div>

            <div className="flex flex-wrap items-end gap-3">
              <Select
                value={String(month)}
                onValueChange={(v) => setMonth(Number(v))}
              >
                <SelectTrigger aria-label="Month" className="h-10 w-[140px]">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent
                  className="z-[999] border border-slate-200 bg-white text-slate-900 shadow-xl"
                  position="popper"
                >
                  {MONTHS.map((m, i) => (
                    <SelectItem key={m} value={String(i)}>
                      {m}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <Select
                value={String(year)}
                onValueChange={(v) => setYear(Number(v))}
              >
                <SelectTrigger aria-label="Year" className="h-10 w-[100px]">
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
                  onClick={handleExport}
                >
                  <Download className="mr-2 h-4 w-4" />
                  CSV
                </Button>
                <Button
                  className="h-10 bg-gradient-to-r from-blue-600 to-purple-600 text-white hover:from-blue-700 hover:to-purple-700"
                  disabled={loading || computed.length === 0}
                  type="button"
                  onClick={() => window.print()}
                >
                  <Printer className="mr-2 h-4 w-4" />
                  Print
                </Button>
              </div>
            </div>

            <label className="block max-w-sm">
              <span className="mb-1 block text-xs font-medium text-slate-600">
                LGU name (printed)
              </span>
              <Input
                className="h-9"
                value={lguName}
                onChange={(e) => setLguName(e.target.value)}
              />
            </label>

            <p className="text-xs text-slate-500">
              {isTax
                ? "Tax is computed on basic salary minus the employee GSIS, PhilHealth and Pag-IBIG shares. Sample table."
                : `Rates: employee ${agency === "gsis" ? RATES.gsis.ee : agency === "phic" ? RATES.phic.ee : RATES.hdmf.ee}% and employer ${agency === "gsis" ? RATES.gsis.er : agency === "phic" ? RATES.phic.er : RATES.hdmf.er}% of the salary base.`}{" "}
              Based on basic salary only.
            </p>

            {missingRates > 0 && (
              <p className="text-xs text-red-600">
                {missingRates} employee{missingRates === 1 ? "" : "s"} have no
                monthly rate in the masterfile.
              </p>
            )}
          </div>
        </Card>

        {/* ── List (this is what prints) ── */}
        <Card className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
          <CardContent className="p-0">
            <div
              className="w-full overflow-x-auto bg-white p-4 text-black"
              id="remittance-sheet"
            >
              <div className="mb-3 text-center">
                <p className="text-[11px]">Republic of the Philippines</p>
                <p className="text-sm font-bold">{lguName}</p>
                <p className="mt-2 text-base font-bold">
                  {meta.label.toUpperCase()} REMITTANCE LIST
                </p>
                <p className="text-[11px]">
                  {meta.full} · For the month of {period}
                </p>
              </div>

              <table className="w-full min-w-[720px] border-collapse">
                <thead>
                  <tr>
                    <th className={TH}>EMPLOYEE ID</th>
                    <th className={TH}>EMPLOYEE NAME</th>
                    <th className={TH}>MO.RATE</th>
                    <th className={TH}>{BASE_LABEL[agency].toUpperCase()}</th>
                    <th className={TH}>{EE_LABEL[agency].toUpperCase()}</th>
                    {!isTax && (
                      <>
                        <th className={TH}>EMPLOYER SHARE</th>
                        <th className={TH}>TOTAL</th>
                      </>
                    )}
                  </tr>
                </thead>
                <tbody>
                  {loading ? (
                    <tr>
                      <td
                        className="h-40 text-center text-xs text-slate-500"
                        colSpan={isTax ? 5 : 7}
                      >
                        Loading employees...
                      </td>
                    </tr>
                  ) : computed.length === 0 ? (
                    <tr>
                      <td
                        className="h-40 text-center text-xs text-slate-500"
                        colSpan={isTax ? 5 : 7}
                      >
                        No employees match your search.
                      </td>
                    </tr>
                  ) : (
                    computed.map(({ employee, basic, line }) => (
                      <tr key={employee.id} className="hover:bg-blue-50/40">
                        <td className={`${TD} text-center font-mono`}>
                          {employee.id_number}
                        </td>
                        <td className={`${TD} whitespace-nowrap font-medium`}>
                          {getPayrollName(employee)}
                        </td>
                        <td className={`${TD} text-right tabular-nums`}>
                          {money(basic)}
                        </td>
                        <td className={`${TD} text-right tabular-nums`}>
                          {money(line.base)}
                        </td>
                        <td className={`${TD} text-right tabular-nums`}>
                          {money(line.ee)}
                        </td>
                        {!isTax && (
                          <>
                            <td className={`${TD} text-right tabular-nums`}>
                              {money(line.er)}
                            </td>
                            <td
                              className={`${TD} text-right font-semibold tabular-nums`}
                            >
                              {money(round2(line.ee + line.er))}
                            </td>
                          </>
                        )}
                      </tr>
                    ))
                  )}
                </tbody>
                {!loading && computed.length > 0 && (
                  <tfoot>
                    <tr className="bg-slate-100 text-xs font-bold">
                      <td
                        className="border border-slate-300 px-2 py-2 text-right"
                        colSpan={3}
                      >
                        TOTAL ({computed.length})
                      </td>
                      <td className="border border-slate-300 px-2 py-2 text-right tabular-nums">
                        {money(round2(totals.base))}
                      </td>
                      <td className="border border-slate-300 px-2 py-2 text-right tabular-nums">
                        {money(round2(totals.ee))}
                      </td>
                      {!isTax && (
                        <>
                          <td className="border border-slate-300 px-2 py-2 text-right tabular-nums">
                            {money(round2(totals.er))}
                          </td>
                          <td className="border border-slate-300 bg-amber-100 px-2 py-2 text-right tabular-nums">
                            {money(round2(totals.ee + totals.er))}
                          </td>
                        </>
                      )}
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
