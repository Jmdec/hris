// app/admin/recruitment/page.tsx
"use client";

import { useState } from "react";
import toast from "react-hot-toast";
import { ChevronLeft, ChevronRight, Plus, UserSearch } from "lucide-react";

import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  FilterSelect,
  HrPageShell,
  Pill,
  TD,
  TH,
} from "@/components/admin/hr-page-shell";
import { MOCK_OFFICES, fmtDate } from "@/lib/hr-mock";

/* RSP: RECRUITMENT, SELECTION AND PLACEMENT. MOCK DATA ONLY.
 * Permission key is "careers" (same as the public careers/job-posting admin),
 * so existing access keeps working. If you already have /admin/careers, link
 * to it from here or merge this pipeline into it. */

const STAGES = [
  "Applied",
  "Screening",
  "Exam",
  "Interview",
  "HRMPSB",
  "Selected",
] as const;

type Vacancy = {
  id: number;
  title: string;
  office: string;
  sg: number;
  posted: string;
  deadline: string;
  open: boolean;
};

type Applicant = {
  id: number;
  vacancyId: number;
  name: string;
  stage: number; // index in STAGES
  declined: boolean;
};

const INITIAL_VACANCIES: Vacancy[] = [
  {
    id: 1,
    title: "Human Resource Management Officer II",
    office: "HRMO",
    sg: 16,
    posted: "2026-11-24",
    deadline: "2026-12-23",
    open: true,
  },
  {
    id: 2,
    title: "Engineer II",
    office: "Engineering",
    sg: 16,
    posted: "2026-11-30",
    deadline: "2026-12-30",
    open: true,
  },
  {
    id: 3,
    title: "Medical Technologist I",
    office: "Health Office",
    sg: 15,
    posted: "2026-10-20",
    deadline: "2026-11-20",
    open: false,
  },
];

const INITIAL_APPLICANTS: Applicant[] = [
  { id: 1, vacancyId: 1, name: "Cruz, Andrea P.", stage: 1, declined: false },
  { id: 2, vacancyId: 1, name: "Tan, Michael R.", stage: 3, declined: false },
  { id: 3, vacancyId: 1, name: "Flores, Joanna K.", stage: 0, declined: false },
  { id: 4, vacancyId: 2, name: "Dizon, Mark A.", stage: 2, declined: false },
  { id: 5, vacancyId: 2, name: "Ocampo, Rica L.", stage: 1, declined: true },
  {
    id: 6,
    vacancyId: 3,
    name: "Salazar, Jerome T.",
    stage: 5,
    declined: false,
  },
  { id: 7, vacancyId: 3, name: "Pascual, Nina G.", stage: 4, declined: false },
];

export default function RecruitmentPage() {
  const [vacancies, setVacancies] = useState<Vacancy[]>(INITIAL_VACANCIES);
  const [applicants, setApplicants] = useState<Applicant[]>(INITIAL_APPLICANTS);
  const [selectedId, setSelectedId] = useState(1);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({
    title: "",
    office: MOCK_OFFICES[0] as string,
    sg: "11",
  });

  const selected = vacancies.find((v) => v.id === selectedId);
  const list = applicants.filter((a) => a.vacancyId === selectedId);

  const move = (id: number, delta: number) =>
    setApplicants((prev) =>
      prev.map((a) =>
        a.id === id
          ? {
              ...a,
              stage: Math.min(STAGES.length - 1, Math.max(0, a.stage + delta)),
            }
          : a,
      ),
    );

  const toggleDecline = (id: number) =>
    setApplicants((prev) =>
      prev.map((a) => (a.id === id ? { ...a, declined: !a.declined } : a)),
    );

  const addVacancy = () => {
    if (!form.title.trim()) {
      toast.error("Enter the position title.");
      return;
    }
    const id = Math.max(0, ...vacancies.map((v) => v.id)) + 1;
    const today = new Date();
    const deadline = new Date(today.getTime() + 30 * 86_400_000);
    setVacancies((prev) => [
      ...prev,
      {
        id,
        title: form.title.trim(),
        office: form.office,
        sg: Number(form.sg) || 1,
        posted: today.toISOString().slice(0, 10),
        deadline: deadline.toISOString().slice(0, 10),
        open: true,
      },
    ]);
    setSelectedId(id);
    setForm({ title: "", office: MOCK_OFFICES[0], sg: "11" });
    setShowForm(false);
    toast.success("Vacancy posted.");
  };

  const toggleOpen = (id: number) =>
    setVacancies((prev) =>
      prev.map((v) => (v.id === id ? { ...v, open: !v.open } : v)),
    );

  return (
    <HrPageShell
      icon={UserSearch}
      stats={[
        {
          label: "Open vacancies",
          value: vacancies.filter((v) => v.open).length,
        },
        { label: "Applicants", value: applicants.length },
        {
          label: "Selected",
          value: applicants.filter((a) => a.stage === 5 && !a.declined).length,
        },
      ]}
      subtitle="Vacancies and applicant pipeline"
      title="Recruitment (RSP)"
    >
      <Card className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="space-y-3 p-4 sm:p-5">
          <div className="flex flex-wrap items-end gap-3">
            <FilterSelect
              label="Vacancy"
              options={vacancies.map((v) => ({
                value: String(v.id),
                label: `${v.title} (${v.office})`,
              }))}
              value={String(selectedId)}
              onChange={(v) => setSelectedId(Number(v))}
            />
            <Button
              className="h-10"
              type="button"
              variant="outline"
              onClick={() => setShowForm((s) => !s)}
            >
              <Plus className="mr-2 h-4 w-4" />
              New vacancy
            </Button>
          </div>

          {showForm && (
            <div className="flex flex-wrap items-end gap-3 rounded-xl border border-slate-200 bg-slate-50 p-3">
              <Input
                aria-label="Position title"
                className="h-10 max-w-xs"
                placeholder="Position title"
                value={form.title}
                onChange={(e) => setForm({ ...form, title: e.target.value })}
              />
              <FilterSelect
                label="Office"
                options={MOCK_OFFICES.map((o) => ({ value: o, label: o }))}
                value={form.office}
                onChange={(v) => setForm({ ...form, office: v })}
              />
              <Input
                aria-label="Salary grade"
                className="h-10 w-24"
                placeholder="SG"
                type="number"
                value={form.sg}
                onChange={(e) => setForm({ ...form, sg: e.target.value })}
              />
              <Button className="h-10" type="button" onClick={addVacancy}>
                Post vacancy
              </Button>
            </div>
          )}

          {selected && (
            <div className="flex flex-wrap items-center gap-3 text-xs text-slate-600">
              <span>
                <span className="font-semibold text-slate-800">
                  {selected.title}
                </span>{" "}
                · SG {selected.sg} · {selected.office}
              </span>
              <span>
                Posted {fmtDate(selected.posted)} · Deadline{" "}
                {fmtDate(selected.deadline)}
              </span>
              <Pill tone={selected.open ? "green" : "slate"}>
                {selected.open ? "Open" : "Closed"}
              </Pill>
              <Button
                className="h-7 px-2 text-xs"
                type="button"
                variant="outline"
                onClick={() => toggleOpen(selected.id)}
              >
                {selected.open ? "Close posting" : "Reopen"}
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
                  <th className={TH}>Applicant</th>
                  <th className={TH}>Stage</th>
                  {STAGES.map((s) => (
                    <th key={s} className={`${TH} text-center`}>
                      {s}
                    </th>
                  ))}
                  <th className={TH}>Action</th>
                </tr>
              </thead>
              <tbody>
                {list.length === 0 ? (
                  <tr>
                    <td
                      className="h-40 text-center text-xs text-slate-500"
                      colSpan={3 + STAGES.length}
                    >
                      No applicants yet.
                    </td>
                  </tr>
                ) : (
                  list.map((a) => (
                    <tr
                      key={a.id}
                      className={
                        a.declined
                          ? "bg-slate-50 text-slate-400"
                          : "hover:bg-blue-50/40"
                      }
                    >
                      <td className={`${TD} whitespace-nowrap font-medium`}>
                        {a.name}
                      </td>
                      <td className={TD}>
                        {a.declined ? (
                          <Pill tone="red">Declined</Pill>
                        ) : (
                          <Pill tone={a.stage === 5 ? "green" : "blue"}>
                            {STAGES[a.stage]}
                          </Pill>
                        )}
                      </td>
                      {STAGES.map((s, i) => (
                        <td key={s} className={`${TD} text-center`}>
                          {i <= a.stage ? "●" : "○"}
                        </td>
                      ))}
                      <td className={TD}>
                        <div className="flex gap-1">
                          <Button
                            aria-label="Previous stage"
                            className="h-8 px-2"
                            disabled={a.declined || a.stage === 0}
                            type="button"
                            variant="outline"
                            onClick={() => move(a.id, -1)}
                          >
                            <ChevronLeft className="h-4 w-4" />
                          </Button>
                          <Button
                            aria-label="Next stage"
                            className="h-8 px-2"
                            disabled={
                              a.declined || a.stage === STAGES.length - 1
                            }
                            type="button"
                            variant="outline"
                            onClick={() => move(a.id, 1)}
                          >
                            <ChevronRight className="h-4 w-4" />
                          </Button>
                          <Button
                            className="h-8 px-3"
                            type="button"
                            variant="outline"
                            onClick={() => toggleDecline(a.id)}
                          >
                            {a.declined ? "Restore" : "Decline"}
                          </Button>
                        </div>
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
