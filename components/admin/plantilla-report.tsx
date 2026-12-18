// File: components/admin/plantilla-report.tsx
"use client";

import { useMemo } from "react";
import { ArrowLeft, Printer } from "lucide-react";

import { Button } from "@/components/ui/button";
import { MOCK_OFFICES } from "@/lib/lgu-mock";
import { MOCK_EMPLOYEES, type PlantillaItem } from "@/lib/plantilla-mock";

/* ────────────────────────────────────────────────────────────────────────────
 * PLANTILLA REPORT (printable) + CSV export
 *   - Summary per office: authorized, filled, vacant, vacancy rate
 *   - List of vacant positions
 *   - List of filled positions with incumbent
 * Hindi ito ang opisyal na PSIPOP format. Ito ay filled-vs-vacant report
 * para sa HRMO. Palitan ang LGU_NAME bago ang demo.
 * ──────────────────────────────────────────────────────────────────────────── */

const LGU_NAME = "LOCAL GOVERNMENT UNIT OF ________";

const peso = (n: number) =>
  n.toLocaleString("en-PH", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
const officeOf = (id: number) => MOCK_OFFICES.find((o) => o.id === id);
const holderOf = (id: number | null) =>
  MOCK_EMPLOYEES.find((e) => e.id === id)?.name ?? "";
const byItemNo = (a: PlantillaItem, b: PlantillaItem) =>
  a.itemNo.localeCompare(b.itemNo, undefined, { numeric: true });

type SalaryOf = (sg: number, step: number) => number;

/** Download the given items as a CSV file (opens fine in Excel). */
export function exportPlantillaCsv(
  items: PlantillaItem[],
  salaryOf: SalaryOf,
  fileName = "Plantilla",
) {
  const esc = (v: string | number) => `"${String(v).replace(/"/g, '""')}"`;
  const header = [
    "Item No.",
    "Position",
    "Office",
    "SG",
    "Step",
    "Monthly Salary",
    "Incumbent",
    "Status",
  ];
  const lines = [...items]
    .sort(byItemNo)
    .map((i) =>
      [
        i.itemNo,
        i.position,
        officeOf(i.officeId)?.code ?? "",
        i.sg,
        i.step,
        salaryOf(i.sg, i.step),
        holderOf(i.incumbentId),
        i.incumbentId === null ? "Vacant" : "Filled",
      ]
        .map(esc)
        .join(","),
    );
  const blob = new Blob(
    ["\uFEFF" + [header.map(esc).join(","), ...lines].join("\r\n")],
    {
      type: "text/csv;charset=utf-8;",
    },
  );
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");

  a.href = url;
  a.download = `${fileName}.csv`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

const CELL = "border border-black px-1.5 py-1 align-top";

function ItemTable({
  title,
  rows,
  salaryOf,
  showIncumbent,
}: {
  title: string;
  rows: PlantillaItem[];
  salaryOf: SalaryOf;
  showIncumbent: boolean;
}) {
  return (
    <section className="mt-5 break-inside-avoid-page">
      <h3 className="mb-1 text-[12px] font-bold">
        {title} ({rows.length})
      </h3>
      <table className="w-full border-collapse text-[11px]">
        <thead>
          <tr className="bg-slate-100 font-bold">
            <th className={CELL}>Item no.</th>
            <th className={CELL}>Position</th>
            <th className={CELL}>Office</th>
            <th className={CELL}>SG - Step</th>
            <th className={CELL}>Monthly</th>
            {showIncumbent && <th className={CELL}>Incumbent</th>}
          </tr>
        </thead>
        <tbody>
          {rows.length === 0 ? (
            <tr>
              <td
                className={`${CELL} py-3 text-center`}
                colSpan={showIncumbent ? 6 : 5}
              >
                None
              </td>
            </tr>
          ) : (
            rows.map((i) => (
              <tr key={i.id}>
                <td className={`${CELL} font-mono`}>{i.itemNo}</td>
                <td className={CELL}>{i.position}</td>
                <td className={CELL}>{officeOf(i.officeId)?.code ?? "—"}</td>
                <td className={`${CELL} text-center`}>
                  {i.sg} - {i.step}
                </td>
                <td className={`${CELL} text-right tabular-nums`}>
                  {peso(salaryOf(i.sg, i.step))}
                </td>
                {showIncumbent && (
                  <td className={CELL}>{holderOf(i.incumbentId)}</td>
                )}
              </tr>
            ))
          )}
        </tbody>
      </table>
    </section>
  );
}

export function PlantillaReport({
  items,
  salaryOf,
  onBack,
}: {
  items: PlantillaItem[];
  salaryOf: SalaryOf;
  onBack: () => void;
}) {
  const { summary, vacant, filled, totals } = useMemo(() => {
    const sorted = [...items].sort(byItemNo);
    const vacant = sorted.filter((i) => i.incumbentId === null);
    const filled = sorted.filter((i) => i.incumbentId !== null);

    const officeIds = Array.from(new Set(sorted.map((i) => i.officeId)));
    const summary = officeIds
      .map((id) => {
        const own = sorted.filter((i) => i.officeId === id);
        const f = own.filter((i) => i.incumbentId !== null);

        return {
          id,
          code: officeOf(id)?.code ?? "—",
          name: officeOf(id)?.name ?? "",
          authorized: own.length,
          filled: f.length,
          vacant: own.length - f.length,
          filledMonthly: f.reduce((s, i) => s + salaryOf(i.sg, i.step), 0),
        };
      })
      .sort((a, b) => a.code.localeCompare(b.code));

    return {
      summary,
      vacant,
      filled,
      totals: {
        authorized: sorted.length,
        filled: filled.length,
        vacant: vacant.length,
        filledMonthly: summary.reduce((s, r) => s + r.filledMonthly, 0),
      },
    };
  }, [items, salaryOf]);

  const rate = (v: number, total: number) =>
    total === 0 ? "0.0%" : `${((v / total) * 100).toFixed(1)}%`;

  return (
    <div className="space-y-4 py-5 sm:py-8">
      <style>{`
        @media print {
          @page { size: A4 portrait; margin: 12mm; }
          body * { visibility: hidden !important; }
          #plantilla-report, #plantilla-report * { visibility: visible !important; }
          #plantilla-report {
            position: absolute; left: 0; top: 0; width: 100%;
            box-shadow: none !important; border: none !important;
          }
        }
      `}</style>

      <div className="flex flex-wrap items-center gap-2">
        <Button type="button" variant="outline" onClick={onBack}>
          <ArrowLeft className="mr-2 h-4 w-4" />
          Back to list
        </Button>
        <Button
          className="bg-gradient-to-r from-blue-600 to-purple-600 text-white hover:from-blue-700 hover:to-purple-700"
          type="button"
          onClick={() => window.print()}
        >
          <Printer className="mr-2 h-4 w-4" />
          Print report
        </Button>
      </div>

      <div
        className="mx-auto w-full max-w-[900px] overflow-x-auto border border-slate-200 bg-white p-8 text-[12px] leading-snug text-black shadow-sm"
        id="plantilla-report"
        style={{ fontFamily: "Georgia, 'Times New Roman', serif" }}
      >
        <div className="text-center">
          <p className="text-[11px]">Republic of the Philippines</p>
          <p className="text-sm font-bold">{LGU_NAME}</p>
          <p className="mt-3 text-lg font-bold tracking-wide">
            PLANTILLA OF PERSONNEL
          </p>
          <p className="text-[11px] italic">
            Filled and vacant positions · as of{" "}
            {new Date().toLocaleDateString("en-US", {
              month: "long",
              day: "numeric",
              year: "numeric",
            })}
          </p>
        </div>

        <section className="mt-5">
          <h3 className="mb-1 text-[12px] font-bold">Summary per office</h3>
          <table className="w-full border-collapse text-[11px]">
            <thead>
              <tr className="bg-slate-100 font-bold">
                <th className={CELL}>Office</th>
                <th className={CELL}>Authorized</th>
                <th className={CELL}>Filled</th>
                <th className={CELL}>Vacant</th>
                <th className={CELL}>Vacancy rate</th>
                <th className={CELL}>Monthly salary (filled)</th>
              </tr>
            </thead>
            <tbody>
              {summary.map((r) => (
                <tr key={r.id}>
                  <td className={CELL} title={r.name}>
                    {r.code}
                  </td>
                  <td className={`${CELL} text-center`}>{r.authorized}</td>
                  <td className={`${CELL} text-center`}>{r.filled}</td>
                  <td className={`${CELL} text-center`}>{r.vacant}</td>
                  <td className={`${CELL} text-center`}>
                    {rate(r.vacant, r.authorized)}
                  </td>
                  <td className={`${CELL} text-right tabular-nums`}>
                    {peso(r.filledMonthly)}
                  </td>
                </tr>
              ))}
              <tr className="bg-slate-100 font-bold">
                <td className={CELL}>TOTAL</td>
                <td className={`${CELL} text-center`}>{totals.authorized}</td>
                <td className={`${CELL} text-center`}>{totals.filled}</td>
                <td className={`${CELL} text-center`}>{totals.vacant}</td>
                <td className={`${CELL} text-center`}>
                  {rate(totals.vacant, totals.authorized)}
                </td>
                <td className={`${CELL} text-right tabular-nums`}>
                  {peso(totals.filledMonthly)}
                </td>
              </tr>
            </tbody>
          </table>
        </section>

        <ItemTable
          rows={vacant}
          salaryOf={salaryOf}
          showIncumbent={false}
          title="Vacant positions"
        />
        <ItemTable
          rows={filled}
          salaryOf={salaryOf}
          showIncumbent
          title="Filled positions"
        />
      </div>
    </div>
  );
}
