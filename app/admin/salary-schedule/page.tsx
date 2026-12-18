// File: app/admin/salary-schedule/page.tsx
"use client";

import { useMemo, useState } from "react";
import toast from "react-hot-toast";
import { Banknote, Calculator, Pencil, RotateCcw, Save } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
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
  MOCK_TRANCHES,
  SALARY_GRADES,
  STEPS,
  buildSampleSchedule,
} from "@/lib/lgu-mock";

const peso = (n: number) =>
  `₱${n.toLocaleString("en-PH", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

const WORKING_DAYS = 22; // sample lang; gawing setting sa payroll

export default function SalarySchedulePage() {
  const [trancheKey, setTrancheKey] = useState(MOCK_TRANCHES[0].key);
  const [schedules, setSchedules] = useState<
    Record<string, Record<number, number[]>>
  >({
    "2025": buildSampleSchedule(1),
    "2026": buildSampleSchedule(1.05),
  });
  const [draft, setDraft] = useState<Record<number, number[]> | null>(null);
  const [lookupSg, setLookupSg] = useState("11");
  const [lookupStep, setLookupStep] = useState("1");
  const [highlight, setHighlight] = useState<{
    sg: number;
    step: number;
  } | null>(null);

  const editing = draft !== null;
  const tranche = MOCK_TRANCHES.find((t) => t.key === trancheKey)!;
  const data = draft ?? schedules[trancheKey];

  const lookupAmount = data[Number(lookupSg)]?.[Number(lookupStep) - 1] ?? 0;
  const dirty = useMemo(
    () =>
      editing &&
      JSON.stringify(draft) !== JSON.stringify(schedules[trancheKey]),
    [editing, draft, schedules, trancheKey],
  );

  const startEdit = () => setDraft(structuredClone(schedules[trancheKey]));
  const cancelEdit = () => setDraft(null);
  const saveEdit = () => {
    if (!draft) return;
    setSchedules((prev) => ({ ...prev, [trancheKey]: draft }));
    setDraft(null);
    toast.success("Salary schedule saved.");
  };

  const setCell = (sg: number, stepIdx: number, raw: string) => {
    const value = Number(raw.replace(/[^\d.]/g, "")) || 0;
    setDraft((prev) => {
      if (!prev) return prev;
      const row = [...prev[sg]];
      row[stepIdx] = value;
      return { ...prev, [sg]: row };
    });
  };

  const changeTranche = (key: string) => {
    if (dirty && !confirm("Discard unsaved changes?")) return;
    setDraft(null);
    setHighlight(null);
    setTrancheKey(key);
  };

  return (
    <div className="min-h-full bg-gradient-to-br from-slate-50 via-blue-50/30 to-purple-50/20">
      <div className="bg-gradient-to-r from-blue-600 to-purple-600 shadow-lg">
        <div className="flex flex-col gap-5 px-4 py-6 sm:flex-row sm:items-center sm:justify-between sm:px-6 sm:py-8 lg:px-8">
          <div className="flex items-center gap-3">
            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-white/15 ring-1 ring-white/20">
              <Banknote className="h-7 w-7 text-white" />
            </div>
            <div>
              <h1 className="text-2xl font-bold tracking-tight text-white sm:text-3xl">
                Salary Schedule
              </h1>
              <p className="mt-1 text-sm text-blue-100">
                Monthly basic pay by Salary Grade and Step · effective{" "}
                {tranche.effective}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Select value={trancheKey} onValueChange={changeTranche}>
              <SelectTrigger className="h-11 w-[220px] border-white/30 bg-white/10 text-white">
                <SelectValue />
              </SelectTrigger>
              <SelectContent className="z-[999] border border-slate-200 bg-white text-slate-900 shadow-xl">
                {MOCK_TRANCHES.map((t) => (
                  <SelectItem key={t.key} value={t.key}>
                    {t.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            {editing ? (
              <>
                <Button
                  className="h-11 bg-white/10 text-white hover:bg-white/20"
                  variant="ghost"
                  onClick={cancelEdit}
                >
                  <RotateCcw className="mr-2 h-4 w-4" />
                  Cancel
                </Button>
                <Button
                  className="h-11 bg-white px-5 font-semibold text-blue-700 hover:bg-blue-50"
                  disabled={!dirty}
                  onClick={saveEdit}
                >
                  <Save className="mr-2 h-4 w-4" />
                  Save changes
                </Button>
              </>
            ) : (
              <Button
                className="h-11 bg-white px-5 font-semibold text-blue-700 hover:bg-blue-50"
                onClick={startEdit}
              >
                <Pencil className="mr-2 h-4 w-4" />
                Edit schedule
              </Button>
            )}
          </div>
        </div>
      </div>

      <div className="space-y-5 py-5 sm:py-8">
        {/* Lookup: ito ang gagamitin ng masterfile pag pumili ng SG/Step */}
        <Card className="rounded-2xl border border-slate-200 bg-white shadow-sm">
          <CardContent className="flex flex-col gap-4 p-4 sm:flex-row sm:items-end sm:p-5">
            <div className="flex items-center gap-2 text-slate-700 sm:mb-2">
              <Calculator className="h-5 w-5 text-blue-600" />
              <span className="text-sm font-semibold">Pay lookup</span>
            </div>

            <div className="grid grid-cols-2 gap-3 sm:w-72">
              <div className="space-y-1.5">
                <label className="text-xs font-medium text-slate-500">
                  Salary Grade
                </label>
                <Select value={lookupSg} onValueChange={setLookupSg}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent className="z-[999] max-h-64 border border-slate-200 bg-white text-slate-900 shadow-xl">
                    {SALARY_GRADES.map((g) => (
                      <SelectItem key={g} value={String(g)}>
                        SG {g}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <label className="text-xs font-medium text-slate-500">
                  Step
                </label>
                <Select value={lookupStep} onValueChange={setLookupStep}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent className="z-[999] border border-slate-200 bg-white text-slate-900 shadow-xl">
                    {STEPS.map((s) => (
                      <SelectItem key={s} value={String(s)}>
                        Step {s}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            <dl className="grid flex-1 grid-cols-3 gap-4 border-t border-slate-100 pt-4 sm:border-l sm:border-t-0 sm:pl-6 sm:pt-0">
              <Stat label="Monthly" value={peso(lookupAmount)} strong />
              <Stat
                label={`Daily (÷${WORKING_DAYS})`}
                value={peso(lookupAmount / WORKING_DAYS)}
              />
              <Stat label="Annual" value={peso(lookupAmount * 12)} />
            </dl>
          </CardContent>
        </Card>

        <Card className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
          <div className="flex items-center justify-between border-b border-slate-100 px-4 py-3 sm:px-5">
            <p className="text-sm text-slate-600">
              {editing
                ? "Editing. Type new amounts, then save."
                : "Click a cell to load it into the lookup above."}
            </p>
            {dirty && (
              <span className="text-xs font-semibold text-amber-600">
                Unsaved changes
              </span>
            )}
          </div>

          <CardContent className="p-0">
            <div className="max-h-[65vh] w-full overflow-auto">
              <Table>
                <TableHeader className="sticky top-0 z-10 bg-slate-50">
                  <TableRow className="border-b border-slate-200 hover:bg-slate-50">
                    <TableHead className="sticky left-0 z-20 h-11 w-20 bg-slate-50 px-4 text-xs font-semibold uppercase tracking-wide text-slate-500">
                      SG
                    </TableHead>
                    {STEPS.map((s) => (
                      <TableHead
                        key={s}
                        className="whitespace-nowrap text-right text-xs font-semibold uppercase tracking-wide text-slate-500"
                      >
                        Step {s}
                      </TableHead>
                    ))}
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {SALARY_GRADES.map((sg) => (
                    <TableRow
                      key={sg}
                      className="border-b border-slate-100 hover:bg-blue-50/40"
                    >
                      <TableCell className="sticky left-0 bg-white px-4 py-2 font-mono text-sm font-semibold text-slate-700">
                        {sg}
                      </TableCell>
                      {STEPS.map((s, i) => {
                        const selected =
                          highlight?.sg === sg && highlight?.step === s;
                        return (
                          <TableCell key={s} className="p-1 text-right">
                            {editing ? (
                              <Input
                                aria-label={`SG ${sg} Step ${s}`}
                                className="h-8 w-28 text-right font-mono text-sm"
                                inputMode="decimal"
                                value={data[sg][i]}
                                onChange={(e) => setCell(sg, i, e.target.value)}
                              />
                            ) : (
                              <button
                                className={`w-full rounded-md px-3 py-1.5 text-right font-mono text-sm tabular-nums transition-colors ${
                                  selected
                                    ? "bg-blue-600 font-semibold text-white"
                                    : "text-slate-700 hover:bg-blue-100"
                                }`}
                                type="button"
                                onClick={() => {
                                  setHighlight({ sg, step: s });
                                  setLookupSg(String(sg));
                                  setLookupStep(String(s));
                                }}
                              >
                                {data[sg][i].toLocaleString("en-PH")}
                              </button>
                            )}
                          </TableCell>
                        );
                      })}
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

function Stat({
  label,
  value,
  strong,
}: {
  label: string;
  value: string;
  strong?: boolean;
}) {
  return (
    <div>
      <dt className="text-xs text-slate-500">{label}</dt>
      <dd
        className={`mt-0.5 tabular-nums ${strong ? "text-lg font-bold text-slate-900" : "text-sm font-medium text-slate-700"}`}
      >
        {value}
      </dd>
    </div>
  );
}
