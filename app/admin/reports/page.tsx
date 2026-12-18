// app/admin/reports/page.tsx
"use client";

import { useMemo } from "react";
import { BarChart3, Printer } from "lucide-react";

import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { HrPageShell, Pill, TD, TH } from "@/components/admin/hr-page-shell";
import {
  MOCK_EMPLOYEES,
  MOCK_OFFICES,
  MOCK_PLANTILLA,
  retirementInfo,
} from "@/lib/hr-mock";

/* REPORTS HUB: headcount per office, plantilla vacancies, retirement forecast.
 * MOCK DATA ONLY. Computed from lib/hr-mock.ts. */

const FORECAST_YEARS = 6;

export default function ReportsPage() {
  const thisYear = new Date().getFullYear();

  const headcount = useMemo(
    () =>
      MOCK_OFFICES.map((office) => ({
        office,
        count: MOCK_EMPLOYEES.filter((e) => e.office === office).length,
      })),
    [],
  );
  const maxCount = Math.max(1, ...headcount.map((h) => h.count));

  const vacancies = MOCK_PLANTILLA.filter((p) => p.incumbentId === null);

  const plantillaByOffice = useMemo(
    () =>
      MOCK_OFFICES.map((office) => {
        const items = MOCK_PLANTILLA.filter((p) => p.office === office);
        const filled = items.filter((p) => p.incumbentId !== null).length;
        return {
          office,
          total: items.length,
          filled,
          vacant: items.length - filled,
        };
      }),
    [],
  );

  const forecast = useMemo(() => {
    const years = Array.from(
      { length: FORECAST_YEARS },
      (_, i) => thisYear + i,
    );
    return years.map((year) => {
      const names: string[] = [];
      for (const e of MOCK_EMPLOYEES) {
        const { optionalDate, compulsoryDate } = retirementInfo(e);
        // Counts the year the employee first becomes eligible (optional date),
        // but never later than the compulsory date.
        const first =
          optionalDate < compulsoryDate ? optionalDate : compulsoryDate;
        const eligibleYear = Math.max(first.getFullYear(), thisYear);
        if (eligibleYear === year) names.push(e.name);
      }
      return { year, names };
    });
  }, [thisYear]);

  return (
    <HrPageShell
      icon={BarChart3}
      stats={[
        { label: "Headcount", value: MOCK_EMPLOYEES.length },
        { label: "Plantilla items", value: MOCK_PLANTILLA.length },
        { label: "Vacant", value: vacancies.length },
      ]}
      subtitle="Headcount, plantilla vacancies and retirement forecast"
      title="Reports"
    >
      <div className="flex justify-end">
        <Button
          className="h-10"
          type="button"
          variant="outline"
          onClick={() => window.print()}
        >
          <Printer className="mr-2 h-4 w-4" />
          Print
        </Button>
      </div>

      {/* Headcount per office */}
      <Card className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        <CardContent className="space-y-3 p-4 sm:p-5">
          <h2 className="text-sm font-bold text-slate-800">
            Headcount per office
          </h2>
          {headcount.map((h) => (
            <div key={h.office} className="flex items-center gap-3 text-xs">
              <span className="w-44 shrink-0 text-slate-700">{h.office}</span>
              <div className="h-4 flex-1 rounded bg-slate-100">
                <div
                  className="h-4 rounded bg-blue-500"
                  style={{ width: `${(h.count / maxCount) * 100}%` }}
                />
              </div>
              <span className="w-6 text-right font-semibold tabular-nums">
                {h.count}
              </span>
            </div>
          ))}
        </CardContent>
      </Card>

      {/* Plantilla vacancies */}
      <Card className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        <CardContent className="space-y-3 p-4 sm:p-5">
          <h2 className="text-sm font-bold text-slate-800">
            Plantilla vacancies
          </h2>
          <div className="w-full overflow-auto">
            <table className="w-max min-w-full border-collapse">
              <thead>
                <tr>
                  <th className={TH}>Office</th>
                  <th className={TH}>Items</th>
                  <th className={TH}>Filled</th>
                  <th className={TH}>Vacant</th>
                  <th className={TH}>Vacant positions</th>
                </tr>
              </thead>
              <tbody>
                {plantillaByOffice.map((o) => (
                  <tr key={o.office} className="hover:bg-blue-50/40">
                    <td className={`${TD} whitespace-nowrap font-medium`}>
                      {o.office}
                    </td>
                    <td className={`${TD} text-center tabular-nums`}>
                      {o.total}
                    </td>
                    <td className={`${TD} text-center tabular-nums`}>
                      {o.filled}
                    </td>
                    <td className={`${TD} text-center tabular-nums`}>
                      <Pill tone={o.vacant > 0 ? "amber" : "green"}>
                        {o.vacant}
                      </Pill>
                    </td>
                    <td className={TD}>
                      {vacancies
                        .filter((v) => v.office === o.office)
                        .map((v) => `${v.position} (SG ${v.sg}, ${v.itemNo})`)
                        .join("; ") || "—"}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>

      {/* Retirement forecast */}
      <Card className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        <CardContent className="space-y-3 p-4 sm:p-5">
          <h2 className="text-sm font-bold text-slate-800">
            Retirement forecast (first year of GSIS eligibility)
          </h2>
          <div className="w-full overflow-auto">
            <table className="w-max min-w-full border-collapse">
              <thead>
                <tr>
                  <th className={TH}>Year</th>
                  <th className={TH}>Employees</th>
                  <th className={TH}>Names</th>
                </tr>
              </thead>
              <tbody>
                {forecast.map((f) => (
                  <tr key={f.year} className="hover:bg-blue-50/40">
                    <td className={`${TD} font-semibold`}>{f.year}</td>
                    <td className={`${TD} text-center tabular-nums`}>
                      {f.names.length}
                    </td>
                    <td className={TD}>{f.names.join("; ") || "—"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>
    </HrPageShell>
  );
}
