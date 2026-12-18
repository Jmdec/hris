// app/admin/learning-development/page.tsx
"use client";

import { useMemo, useState } from "react";
import toast from "react-hot-toast";
import { GraduationCap, Plus } from "lucide-react";

import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  FilterSelect,
  HrPageShell,
  HrTabs,
  Pill,
  TD,
  TH,
  type PillTone,
} from "@/components/admin/hr-page-shell";
import { MOCK_EMPLOYEES, fmtDate } from "@/lib/hr-mock";

/* LEARNING AND DEVELOPMENT (L&D). MOCK DATA ONLY.
 * Trainings, enrollment, and training hours per employee. */

type TrainingStatus = "Planned" | "Ongoing" | "Completed";
type TrainingType = "Internal" | "External" | "Online";

type Training = {
  id: number;
  title: string;
  provider: string;
  type: TrainingType;
  hours: number;
  date: string;
  slots: number;
  enrolled: number[]; // employee ids
  status: TrainingStatus;
};

const YEARLY_TARGET_HOURS = 40; // sample target

const STATUS_TONE: Record<TrainingStatus, PillTone> = {
  Planned: "slate",
  Ongoing: "amber",
  Completed: "green",
};

const INITIAL: Training[] = [
  {
    id: 1,
    title: "Records Management Seminar",
    provider: "National Archives",
    type: "External",
    hours: 16,
    date: "2026-03-10",
    slots: 10,
    enrolled: [1, 7, 9],
    status: "Completed",
  },
  {
    id: 2,
    title: "Customer Service Excellence",
    provider: "HRMO",
    type: "Internal",
    hours: 8,
    date: "2026-06-18",
    slots: 30,
    enrolled: [3, 4, 5, 7, 9, 12],
    status: "Completed",
  },
  {
    id: 3,
    title: "Government Procurement Basics",
    provider: "GPPB",
    type: "Online",
    hours: 24,
    date: "2026-09-02",
    slots: 15,
    enrolled: [3, 10, 2],
    status: "Completed",
  },
  {
    id: 4,
    title: "Basic Life Support",
    provider: "Red Cross",
    type: "External",
    hours: 16,
    date: "2026-12-17",
    slots: 12,
    enrolled: [5, 11],
    status: "Ongoing",
  },
  {
    id: 5,
    title: "Leadership and Supervision",
    provider: "CSC Regional Office",
    type: "External",
    hours: 40,
    date: "2027-02-08",
    slots: 8,
    enrolled: [1, 12],
    status: "Planned",
  },
];

export default function LearningDevelopmentPage() {
  const [trainings, setTrainings] = useState<Training[]>(INITIAL);
  const [tab, setTab] = useState<"trainings" | "hours">("trainings");
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({
    title: "",
    provider: "",
    type: "Internal" as TrainingType,
    hours: "8",
    date: "",
    slots: "20",
  });
  const [enrollTarget, setEnrollTarget] = useState<Record<number, string>>({});

  const hoursByEmployee = useMemo(
    () =>
      MOCK_EMPLOYEES.map((e) => ({
        employee: e,
        hours: trainings
          .filter((t) => t.status === "Completed" && t.enrolled.includes(e.id))
          .reduce((s, t) => s + t.hours, 0),
      })),
    [trainings],
  );

  const addTraining = () => {
    if (!form.title.trim() || !form.date) {
      toast.error("Enter a title and a date.");
      return;
    }
    setTrainings((prev) => [
      ...prev,
      {
        id: Math.max(0, ...prev.map((t) => t.id)) + 1,
        title: form.title.trim(),
        provider: form.provider.trim() || "TBA",
        type: form.type,
        hours: Number(form.hours) || 0,
        date: form.date,
        slots: Number(form.slots) || 0,
        enrolled: [],
        status: "Planned",
      },
    ]);
    setForm({
      title: "",
      provider: "",
      type: "Internal",
      hours: "8",
      date: "",
      slots: "20",
    });
    setShowForm(false);
    toast.success("Training added.");
  };

  const enroll = (trainingId: number) => {
    const empId = Number(enrollTarget[trainingId]);
    if (!empId) return;
    setTrainings((prev) =>
      prev.map((t) => {
        if (t.id !== trainingId || t.enrolled.includes(empId)) return t;
        if (t.enrolled.length >= t.slots) {
          toast.error("No slots left.");
          return t;
        }
        return { ...t, enrolled: [...t.enrolled, empId] };
      }),
    );
    setEnrollTarget((p) => ({ ...p, [trainingId]: "" }));
  };

  const setStatus = (id: number, status: TrainingStatus) =>
    setTrainings((prev) =>
      prev.map((t) => (t.id === id ? { ...t, status } : t)),
    );

  const metTarget = hoursByEmployee.filter(
    (h) => h.hours >= YEARLY_TARGET_HOURS,
  ).length;

  return (
    <HrPageShell
      icon={GraduationCap}
      stats={[
        { label: "Trainings", value: trainings.length },
        {
          label: "Completed",
          value: trainings.filter((t) => t.status === "Completed").length,
        },
        {
          label: `Met ${YEARLY_TARGET_HOURS}-hr target`,
          value: `${metTarget}/${MOCK_EMPLOYEES.length}`,
        },
      ]}
      subtitle="Trainings, enrollment and training hours per employee"
      title="Learning & Development"
    >
      <Card className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="space-y-3 p-4 sm:p-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <HrTabs
              tabs={[
                { key: "trainings", label: "Trainings" },
                { key: "hours", label: "Hours per employee" },
              ]}
              value={tab}
              onChange={setTab}
            />
            {tab === "trainings" && (
              <Button
                className="h-10"
                type="button"
                variant="outline"
                onClick={() => setShowForm((s) => !s)}
              >
                <Plus className="mr-2 h-4 w-4" />
                New training
              </Button>
            )}
          </div>

          {tab === "trainings" && showForm && (
            <div className="flex flex-wrap items-end gap-3 rounded-xl border border-slate-200 bg-slate-50 p-3">
              <Input
                aria-label="Title"
                className="h-10 max-w-xs"
                placeholder="Training title"
                value={form.title}
                onChange={(e) => setForm({ ...form, title: e.target.value })}
              />
              <Input
                aria-label="Provider"
                className="h-10 w-44"
                placeholder="Provider"
                value={form.provider}
                onChange={(e) => setForm({ ...form, provider: e.target.value })}
              />
              <FilterSelect
                label="Type"
                options={["Internal", "External", "Online"].map((t) => ({
                  value: t,
                  label: t,
                }))}
                value={form.type}
                onChange={(v) => setForm({ ...form, type: v as TrainingType })}
              />
              <Input
                aria-label="Hours"
                className="h-10 w-24"
                placeholder="Hours"
                type="number"
                value={form.hours}
                onChange={(e) => setForm({ ...form, hours: e.target.value })}
              />
              <Input
                aria-label="Date"
                className="h-10 w-40"
                type="date"
                value={form.date}
                onChange={(e) => setForm({ ...form, date: e.target.value })}
              />
              <Input
                aria-label="Slots"
                className="h-10 w-24"
                placeholder="Slots"
                type="number"
                value={form.slots}
                onChange={(e) => setForm({ ...form, slots: e.target.value })}
              />
              <Button className="h-10" type="button" onClick={addTraining}>
                Save
              </Button>
            </div>
          )}
          {tab === "hours" && (
            <p className="text-xs text-slate-500">
              Counts completed trainings only. Sample yearly target:{" "}
              {YEARLY_TARGET_HOURS} hours.
            </p>
          )}
        </div>
      </Card>

      <Card className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        <CardContent className="p-0">
          <div className="max-h-[72vh] w-full overflow-auto">
            {tab === "trainings" ? (
              <table className="w-max min-w-full border-collapse">
                <thead className="sticky top-0 z-10">
                  <tr>
                    <th className={TH}>Training</th>
                    <th className={TH}>Provider</th>
                    <th className={TH}>Type</th>
                    <th className={TH}>Date</th>
                    <th className={TH}>Hours</th>
                    <th className={TH}>Enrolled</th>
                    <th className={TH}>Status</th>
                    <th className={TH}>Enroll employee</th>
                  </tr>
                </thead>
                <tbody>
                  {trainings.map((t) => (
                    <tr key={t.id} className="hover:bg-blue-50/40">
                      <td className={`${TD} font-medium`}>{t.title}</td>
                      <td className={TD}>{t.provider}</td>
                      <td className={TD}>
                        <Pill tone="blue">{t.type}</Pill>
                      </td>
                      <td className={`${TD} whitespace-nowrap`}>
                        {fmtDate(t.date)}
                      </td>
                      <td className={`${TD} text-right tabular-nums`}>
                        {t.hours}
                      </td>
                      <td className={`${TD} text-center tabular-nums`}>
                        {t.enrolled.length}/{t.slots}
                      </td>
                      <td className={TD}>
                        <select
                          aria-label="Training status"
                          className="rounded-md border border-slate-300 bg-white px-2 py-1 text-xs"
                          value={t.status}
                          onChange={(e) =>
                            setStatus(t.id, e.target.value as TrainingStatus)
                          }
                        >
                          {(["Planned", "Ongoing", "Completed"] as const).map(
                            (s) => (
                              <option key={s} value={s}>
                                {s}
                              </option>
                            ),
                          )}
                        </select>{" "}
                        <Pill tone={STATUS_TONE[t.status]}>{t.status}</Pill>
                      </td>
                      <td className={TD}>
                        <div className="flex gap-2">
                          <select
                            aria-label="Employee to enroll"
                            className="rounded-md border border-slate-300 bg-white px-2 py-1 text-xs"
                            value={enrollTarget[t.id] ?? ""}
                            onChange={(e) =>
                              setEnrollTarget((p) => ({
                                ...p,
                                [t.id]: e.target.value,
                              }))
                            }
                          >
                            <option value="">Select employee</option>
                            {MOCK_EMPLOYEES.filter(
                              (e) => !t.enrolled.includes(e.id),
                            ).map((e) => (
                              <option key={e.id} value={e.id}>
                                {e.name}
                              </option>
                            ))}
                          </select>
                          <Button
                            className="h-7 px-2 text-xs"
                            type="button"
                            variant="outline"
                            onClick={() => enroll(t.id)}
                          >
                            Enroll
                          </Button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            ) : (
              <table className="w-max min-w-full border-collapse">
                <thead className="sticky top-0 z-10">
                  <tr>
                    <th className={TH}>Employee</th>
                    <th className={TH}>Office</th>
                    <th className={TH}>Position</th>
                    <th className={TH}>Hours completed</th>
                    <th className={TH}>Target</th>
                  </tr>
                </thead>
                <tbody>
                  {hoursByEmployee.map(({ employee, hours }) => (
                    <tr key={employee.id} className="hover:bg-blue-50/40">
                      <td className={`${TD} whitespace-nowrap font-medium`}>
                        {employee.name}
                      </td>
                      <td className={`${TD} whitespace-nowrap`}>
                        {employee.office}
                      </td>
                      <td className={`${TD} whitespace-nowrap`}>
                        {employee.position}
                      </td>
                      <td className={`${TD} text-right tabular-nums`}>
                        {hours}
                      </td>
                      <td className={TD}>
                        <Pill
                          tone={
                            hours >= YEARLY_TARGET_HOURS ? "green" : "amber"
                          }
                        >
                          {hours >= YEARLY_TARGET_HOURS
                            ? "Met"
                            : `${YEARLY_TARGET_HOURS - hours} hrs short`}
                        </Pill>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </CardContent>
      </Card>
    </HrPageShell>
  );
}
