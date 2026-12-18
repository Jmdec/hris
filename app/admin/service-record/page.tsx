"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import toast from "react-hot-toast";
import { FileText, Printer, Search } from "lucide-react";

import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { type Employee } from "@/components/admin/employee-types";
import { fetchPayrollEmployees } from "@/lib/api";
import { buildMockServiceLines } from "@/lib/service-record-mock";

/* ────────────────────────────────────────────────────────────────────────────
 * SERVICE RECORD  (CSC Form No. 7 style, printable)
 *   - Header: name, birth date, birth place
 *   - Table: service period, appointment (designation, status, salary,
 *     station), branch, LWOP, separation
 *   - Lines come from lib/service-record-mock.ts (MOCK). Palitan ng totoong
 *     position history / appointments kapag meron na.
 *   - Print: ang certificate lang ang lumalabas sa papel.
 *
 * Mga field na hindi ko nakita sa Employee type, kaya `as any` at "—" ang
 * fallback kapag wala: date_hired, birth_date, birth_place, position.
 * ──────────────────────────────────────────────────────────────────────────── */

const num = (value: unknown): number => {
  const n = parseFloat(String(value ?? "").replace(/,/g, ""));

  return Number.isFinite(n) ? n : 0;
};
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

// "2025-11-10" -> "11/10/2025"
const shortDate = (iso: string): string => {
  if (!iso || iso === "Present") return iso;

  const [y, m, d] = iso.slice(0, 10).split("-");

  return y && m && d ? `${m}/${d}/${y}` : "—";
};

const todayLong = () =>
  new Date().toLocaleDateString("en-US", {
    month: "long",
    day: "numeric",
    year: "numeric",
  });

const CELL = "border border-black px-1.5 py-1 align-top";

export default function ServiceRecordPage() {
  const router = useRouter();

  const [employees, setEmployees] = useState<Employee[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedId, setSelectedId] = useState<number | null>(null);

  // Editable on the page, used in the printed certificate.
  const [lguName, setLguName] = useState("LOCAL GOVERNMENT UNIT OF ________");
  const [signatory, setSignatory] = useState("________________");
  const [signatoryTitle, setSignatoryTitle] = useState(
    "Municipal Government Department Head, HRMO",
  );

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
      );
  }, [employees, searchQuery]);

  const current =
    rows.find((e) => e.id === selectedId) ?? (rows.length ? rows[0] : null);

  const x = current as any;
  const lines = useMemo(() => {
    if (!current) return [];

    const hired = String(x.date_hired ?? x.hire_date ?? "").slice(0, 10);

    return buildMockServiceLines({
      hiredOn: /^\d{4}-\d{2}-\d{2}$/.test(hired) ? hired : "2018-06-01",
      currentSalary: num(current.salary),
      currentPosition: String(
        x.position ?? x.designation ?? "Administrative Aide VI",
      ),
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [current]);

  const handlePrint = () => {
    if (!current) {
      toast.error("Select an employee first.");

      return;
    }
    window.print();
  };

  return (
    <div className="min-h-full bg-gradient-to-br from-slate-50 via-blue-50/30 to-purple-50/20">
      {/* Print: only the certificate */}
      <style>{`
        @media print {
          @page { size: A4 landscape; margin: 12mm; }
          body * { visibility: hidden !important; }
          #service-record, #service-record * { visibility: visible !important; }
          #service-record {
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
              <FileText className="h-6 w-6 text-white sm:h-7 sm:w-7" />
            </div>
            <div className="min-w-0">
              <h1 className="text-2xl font-bold tracking-tight text-white sm:text-3xl lg:text-4xl">
                Service Record
              </h1>
              <p className="mt-1 text-sm text-blue-100">
                Printable · from position history and appointments
              </p>
            </div>
          </div>
        </div>
      </div>

      <div className="grid w-full min-w-0 grid-cols-1 gap-5 px-4 py-5 sm:px-6 sm:py-8 lg:grid-cols-[320px_minmax(0,1fr)] lg:px-8">
        {/* ── Employee list + signatory ── */}
        <div className="space-y-5">
          <Card className="flex max-h-[60vh] flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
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
                      className={`flex w-full flex-col px-4 py-2.5 text-left transition-colors ${
                        current?.id === e.id
                          ? "bg-blue-50"
                          : "hover:bg-slate-50"
                      }`}
                      type="button"
                      onClick={() => setSelectedId(e.id)}
                    >
                      <span className="truncate text-sm font-medium text-slate-900">
                        {getPayrollName(e)}
                      </span>
                      <span className="font-mono text-xs text-slate-500">
                        {e.id_number}
                      </span>
                    </button>
                  </li>
                ))
              )}
            </ul>
          </Card>

          <Card className="space-y-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
            <p className="text-sm font-semibold text-slate-700">
              Printed certificate
            </p>
            <label className="block">
              <span className="mb-1 block text-xs font-medium text-slate-600">
                LGU name
              </span>
              <Input
                className="h-9"
                value={lguName}
                onChange={(e) => setLguName(e.target.value)}
              />
            </label>
            <label className="block">
              <span className="mb-1 block text-xs font-medium text-slate-600">
                Signatory
              </span>
              <Input
                className="h-9"
                value={signatory}
                onChange={(e) => setSignatory(e.target.value)}
              />
            </label>
            <label className="block">
              <span className="mb-1 block text-xs font-medium text-slate-600">
                Signatory title
              </span>
              <Input
                className="h-9"
                value={signatoryTitle}
                onChange={(e) => setSignatoryTitle(e.target.value)}
              />
            </label>
            <Button
              className="h-10 w-full bg-gradient-to-r from-blue-600 to-purple-600 text-white hover:from-blue-700 hover:to-purple-700"
              disabled={!current}
              type="button"
              onClick={handlePrint}
            >
              <Printer className="mr-2 h-4 w-4" />
              Print service record
            </Button>
          </Card>
        </div>

        {/* ── Certificate ── */}
        <div className="min-w-0 overflow-auto">
          {!current ? (
            <Card className="flex h-64 items-center justify-center rounded-2xl border border-slate-200 bg-white text-sm text-slate-500 shadow-sm">
              {loading ? "Loading..." : "Select an employee."}
            </Card>
          ) : (
            <div
              className="mx-auto w-full min-w-[760px] max-w-[1000px] border border-slate-200 bg-white p-8 text-[12px] leading-snug text-black shadow-sm"
              id="service-record"
              style={{ fontFamily: "Georgia, 'Times New Roman', serif" }}
            >
              <div className="text-center">
                <p className="text-[11px]">Republic of the Philippines</p>
                <p className="text-sm font-bold">{lguName}</p>
                <p className="mt-3 text-lg font-bold tracking-wide">
                  SERVICE RECORD
                </p>
                <p className="text-[11px] italic">
                  (To be accomplished by employer)
                </p>
              </div>

              <table className="mt-4 w-full border-collapse">
                <tbody>
                  <tr>
                    <td className={`${CELL} w-[90px] font-bold`}>NAME</td>
                    <td className={CELL}>
                      <span className="text-[10px] text-slate-600">
                        (Surname)
                      </span>
                      <br />
                      {String(x.last_name ?? "—")}
                    </td>
                    <td className={CELL}>
                      <span className="text-[10px] text-slate-600">
                        (Given name)
                      </span>
                      <br />
                      {[x.first_name, x.suffix].filter(Boolean).join(" ") ||
                        "—"}
                    </td>
                    <td className={CELL}>
                      <span className="text-[10px] text-slate-600">
                        (Middle name)
                      </span>
                      <br />
                      {String(x.middle_name ?? "—")}
                    </td>
                  </tr>
                  <tr>
                    <td className={`${CELL} font-bold`}>BIRTH</td>
                    <td className={CELL} colSpan={1}>
                      <span className="text-[10px] text-slate-600">(Date)</span>
                      <br />
                      {shortDate(String(x.birth_date ?? "")) || "—"}
                    </td>
                    <td className={CELL} colSpan={2}>
                      <span className="text-[10px] text-slate-600">
                        (Place)
                      </span>
                      <br />
                      {String(x.birth_place ?? "—")}
                    </td>
                  </tr>
                </tbody>
              </table>

              <p className="mt-3 text-justify">
                This is to certify that the employee named hereinabove actually
                rendered services in this Office as shown by the service record
                below, each line of which is supported by appointment and other
                papers actually issued by this Office and approved by the
                authorities concerned.
              </p>

              <table className="mt-3 w-full border-collapse text-center text-[11px]">
                <thead>
                  <tr className="font-bold">
                    <th className={CELL} colSpan={2}>
                      SERVICE
                      <br />
                      (Inclusive dates)
                    </th>
                    <th className={CELL} colSpan={4}>
                      RECORD OF APPOINTMENT
                    </th>
                    <th className={CELL} rowSpan={2}>
                      BRANCH
                    </th>
                    <th className={CELL} rowSpan={2}>
                      LWOP
                    </th>
                    <th className={CELL} colSpan={2}>
                      SEPARATION
                    </th>
                  </tr>
                  <tr className="font-bold">
                    <th className={CELL}>From</th>
                    <th className={CELL}>To</th>
                    <th className={CELL}>Designation</th>
                    <th className={CELL}>Status</th>
                    <th className={CELL}>Salary (per month)</th>
                    <th className={CELL}>Station / Place of assignment</th>
                    <th className={CELL}>Date</th>
                    <th className={CELL}>Cause</th>
                  </tr>
                </thead>
                <tbody>
                  {lines.length === 0 ? (
                    <tr>
                      <td className={`${CELL} py-6`} colSpan={10}>
                        No service record found.
                      </td>
                    </tr>
                  ) : (
                    lines.map((l, i) => (
                      <tr key={i}>
                        <td className={CELL}>{shortDate(l.from)}</td>
                        <td className={CELL}>{shortDate(l.to)}</td>
                        <td className={`${CELL} text-left`}>{l.designation}</td>
                        <td className={CELL}>{l.status}</td>
                        <td className={`${CELL} text-right tabular-nums`}>
                          {money(l.salary)}
                        </td>
                        <td className={`${CELL} text-left`}>{l.station}</td>
                        <td className={CELL}>{l.branch}</td>
                        <td className={CELL}>{l.lwop || "—"}</td>
                        <td className={CELL}>
                          {l.separationDate ? shortDate(l.separationDate) : "—"}
                        </td>
                        <td className={CELL}>{l.separationCause || "—"}</td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>

              <p className="mt-3 text-[10px] italic">
                Issued in compliance with Executive Order No. 54 dated August
                10, 1954, and in accordance with Circular No. 58 dated August
                10, 1954 of the System.
              </p>

              <div className="mt-8 flex items-end justify-between gap-8">
                <div>
                  <p className="text-[11px]">Date: {todayLong()}</p>
                </div>
                <div className="min-w-[260px] text-center">
                  <p className="border-b border-black pb-0.5 font-bold">
                    {signatory}
                  </p>
                  <p className="mt-0.5 text-[11px]">{signatoryTitle}</p>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
