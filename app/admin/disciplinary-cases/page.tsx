// app/admin/disciplinary-cases/page.tsx
"use client";

import { useMemo, useState } from "react";
import toast from "react-hot-toast";
import { Gavel, Plus } from "lucide-react";

import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  FilterSelect,
  HrPageShell,
  Pill,
  TD,
  TH,
  type PillTone,
} from "@/components/admin/hr-page-shell";
import { MOCK_EMPLOYEES, fmtDate, isoDate } from "@/lib/hr-mock";

/* DISCIPLINARY CASES. MOCK DATA ONLY.
 * Confidential: restrict this page to HR / superadmin (access: "hr" in the nav).
 * Stages and severity labels are examples: follow your agency's rules (e.g. the
 * CSC Rules on Administrative Cases in the Civil Service). */

const STAGES = [
  "Complaint",
  "Preliminary Investigation",
  "Formal Charge",
  "Hearing",
  "Decision",
  "Closed",
] as const;

type Severity = "Grave" | "Less Grave" | "Light";

type Case = {
  id: number;
  caseNo: string;
  respondentId: number;
  offense: string;
  severity: Severity;
  filed: string;
  stage: number; // index in STAGES
  penalty?: string;
};

const SEVERITY_TONE: Record<Severity, PillTone> = {
  Grave: "red",
  "Less Grave": "amber",
  Light: "slate",
};

const INITIAL: Case[] = [
  {
    id: 1,
    caseNo: "DC-2026-001",
    respondentId: 4,
    offense: "Habitual tardiness",
    severity: "Light",
    filed: "2026-09-14",
    stage: 4,
    penalty: "Reprimand",
  },
  {
    id: 2,
    caseNo: "DC-2026-002",
    respondentId: 10,
    offense: "Unauthorized absence (AWOL)",
    severity: "Less Grave",
    filed: "2026-10-22",
    stage: 3,
  },
  {
    id: 3,
    caseNo: "DC-2026-003",
    respondentId: 8,
    offense: "Conduct prejudicial to the best interest of service",
    severity: "Grave",
    filed: "2026-11-05",
    stage: 1,
  },
  {
    id: 4,
    caseNo: "DC-2026-004",
    respondentId: 9,
    offense: "Discourtesy in the course of official duties",
    severity: "Light",
    filed: "2026-12-02",
    stage: 0,
  },
];

const nameOf = (id: number) =>
  MOCK_EMPLOYEES.find((e) => e.id === id)?.name ?? "Unknown";
const officeOf = (id: number) =>
  MOCK_EMPLOYEES.find((e) => e.id === id)?.office ?? "";

export default function DisciplinaryCasesPage() {
  const [cases, setCases] = useState<Case[]>(INITIAL);
  const [stageFilter, setStageFilter] = useState("open");
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({
    respondentId: String(MOCK_EMPLOYEES[0].id),
    offense: "",
    severity: "Light" as Severity,
  });

  const rows = useMemo(
    () =>
      cases.filter((c) => {
        if (stageFilter === "open") return c.stage < STAGES.length - 1;
        if (stageFilter === "all") return true;
        return STAGES[c.stage] === stageFilter;
      }),
    [cases, stageFilter],
  );

  const addCase = () => {
    if (!form.offense.trim()) {
      toast.error("Describe the offense.");
      return;
    }
    const n = cases.length + 1;
    setCases((prev) => [
      ...prev,
      {
        id: Math.max(0, ...prev.map((c) => c.id)) + 1,
        caseNo: `DC-2026-${String(n).padStart(3, "0")}`,
        respondentId: Number(form.respondentId),
        offense: form.offense.trim(),
        severity: form.severity,
        filed: isoDate(new Date()),
        stage: 0,
      },
    ]);
    setForm({ ...form, offense: "" });
    setShowForm(false);
    toast.success("Case recorded.");
  };

  const advance = (id: number) =>
    setCases((prev) =>
      prev.map((c) =>
        c.id === id && c.stage < STAGES.length - 1
          ? { ...c, stage: c.stage + 1 }
          : c,
      ),
    );

  const setPenalty = (id: number, penalty: string) =>
    setCases((prev) => prev.map((c) => (c.id === id ? { ...c, penalty } : c)));

  const open = cases.filter((c) => c.stage < STAGES.length - 1).length;

  return (
    <HrPageShell
      icon={Gavel}
      stats={[
        { label: "Open cases", value: open },
        {
          label: "Grave",
          value: cases.filter((c) => c.severity === "Grave").length,
        },
        { label: "Closed", value: cases.length - open },
      ]}
      subtitle="Administrative cases from complaint to decision. Confidential."
      title="Disciplinary Cases"
    >
      <Card className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="space-y-3 p-4 sm:p-5">
          <div className="flex flex-wrap items-end gap-3">
            <FilterSelect
              label="Stage"
              options={[
                { value: "open", label: "Open cases" },
                { value: "all", label: "All cases" },
                ...STAGES.map((s) => ({ value: s, label: s })),
              ]}
              value={stageFilter}
              onChange={setStageFilter}
            />
            <Button
              className="h-10"
              type="button"
              variant="outline"
              onClick={() => setShowForm((s) => !s)}
            >
              <Plus className="mr-2 h-4 w-4" />
              New case
            </Button>
          </div>

          {showForm && (
            <div className="flex flex-wrap items-end gap-3 rounded-xl border border-slate-200 bg-slate-50 p-3">
              <FilterSelect
                label="Respondent"
                options={MOCK_EMPLOYEES.map((e) => ({
                  value: String(e.id),
                  label: e.name,
                }))}
                value={form.respondentId}
                onChange={(v) => setForm({ ...form, respondentId: v })}
              />
              <Input
                aria-label="Offense"
                className="h-10 max-w-md"
                placeholder="Offense / charge"
                value={form.offense}
                onChange={(e) => setForm({ ...form, offense: e.target.value })}
              />
              <FilterSelect
                label="Severity"
                options={(["Light", "Less Grave", "Grave"] as const).map(
                  (s) => ({ value: s, label: s }),
                )}
                value={form.severity}
                onChange={(v) => setForm({ ...form, severity: v as Severity })}
              />
              <Button className="h-10" type="button" onClick={addCase}>
                Save case
              </Button>
            </div>
          )}
        </div>
      </Card>

      <Card className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        <CardContent className="p-0">
          <div className="max-h-[72vh] w-full overflow-auto">
            <table className="w-max min-w-full border-collapse">
              <thead className="sticky top-0 z-10">
                <tr>
                  <th className={TH}>Case no.</th>
                  <th className={TH}>Respondent</th>
                  <th className={TH}>Office</th>
                  <th className={TH}>Offense</th>
                  <th className={TH}>Severity</th>
                  <th className={TH}>Filed</th>
                  <th className={TH}>Stage</th>
                  <th className={TH}>Penalty</th>
                  <th className={TH}>Action</th>
                </tr>
              </thead>
              <tbody>
                {rows.length === 0 ? (
                  <tr>
                    <td
                      className="h-40 text-center text-xs text-slate-500"
                      colSpan={9}
                    >
                      No cases found.
                    </td>
                  </tr>
                ) : (
                  rows.map((c) => (
                    <tr key={c.id} className="hover:bg-blue-50/40">
                      <td className={`${TD} font-mono`}>{c.caseNo}</td>
                      <td className={`${TD} whitespace-nowrap font-medium`}>
                        {nameOf(c.respondentId)}
                      </td>
                      <td className={`${TD} whitespace-nowrap`}>
                        {officeOf(c.respondentId)}
                      </td>
                      <td className={`${TD} min-w-[240px]`}>{c.offense}</td>
                      <td className={TD}>
                        <Pill tone={SEVERITY_TONE[c.severity]}>
                          {c.severity}
                        </Pill>
                      </td>
                      <td className={`${TD} whitespace-nowrap`}>
                        {fmtDate(c.filed)}
                      </td>
                      <td className={TD}>
                        <Pill
                          tone={
                            c.stage === STAGES.length - 1 ? "green" : "blue"
                          }
                        >
                          {STAGES[c.stage]}
                        </Pill>
                      </td>
                      <td className={TD}>
                        {c.stage >= 4 ? (
                          <Input
                            aria-label="Penalty"
                            className="h-8 w-44 text-xs"
                            placeholder="e.g. Reprimand"
                            value={c.penalty ?? ""}
                            onChange={(e) => setPenalty(c.id, e.target.value)}
                          />
                        ) : (
                          <span className="text-slate-400">—</span>
                        )}
                      </td>
                      <td className={TD}>
                        <Button
                          className="h-8 px-3"
                          disabled={c.stage === STAGES.length - 1}
                          type="button"
                          variant="outline"
                          onClick={() => advance(c.id)}
                        >
                          {c.stage === STAGES.length - 1
                            ? "Closed"
                            : `To: ${STAGES[c.stage + 1]}`}
                        </Button>
                      </td>
                    </tr>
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
