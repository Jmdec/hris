// File: app/admin/leave-types/page.tsx
"use client";

import { useMemo, useState } from "react";
import toast from "react-hot-toast";
import {
  Archive,
  CalendarRange,
  Lock,
  Pencil,
  Plus,
  RotateCcw,
  Search,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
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
  MOCK_LEAVE_TYPES,
  accrualText,
  type Accrual,
  type ChargedTo,
  type DocRule,
  type GenderRule,
  type LeaveType,
} from "@/lib/leave-types-mock";

const GENDER_LABEL: Record<GenderRule, string> = {
  all: "Everyone",
  female: "Female only",
  male: "Male only",
};
const DOC_LABEL: Record<DocRule, string> = {
  none: "Not required",
  always: "Always required",
  over5: "If more than 5 days",
};
const CHARGE_LABEL: Record<ChargedTo, string> = {
  own: "Its own balance",
  vl: "Vacation Leave balance",
  none: "No balance (not deducted)",
};

type Form = {
  code: string;
  name: string;
  accrual: Accrual;
  days: string;
  carryOver: boolean;
  monetizable: boolean;
  gender: GenderRule;
  docRule: DocRule;
  chargedTo: ChargedTo;
};
const emptyForm: Form = {
  code: "",
  name: "",
  accrual: "yearly",
  days: "",
  carryOver: false,
  monetizable: false,
  gender: "all",
  docRule: "none",
  chargedTo: "own",
};

export default function LeaveTypesPage() {
  const [types, setTypes] = useState<LeaveType[]>(MOCK_LEAVE_TYPES);
  const [query, setQuery] = useState("");
  const [showInactive, setShowInactive] = useState(false);
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<LeaveType | null>(null);
  const [form, setForm] = useState<Form>(emptyForm);
  const [errors, setErrors] = useState<Partial<Record<keyof Form, string>>>({});

  // Active types first, then in the order they were added.
  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    return types
      .filter((t) => showInactive || t.active)
      .filter((t) => !q || `${t.code} ${t.name}`.toLowerCase().includes(q))
      .slice()
      .sort((a, b) => Number(b.active) - Number(a.active) || a.id - b.id);
  }, [types, query, showInactive]);

  const inactiveCount = types.filter((t) => !t.active).length;

  const openAdd = () => {
    setEditing(null);
    setForm(emptyForm);
    setErrors({});
    setOpen(true);
  };
  const openEdit = (t: LeaveType) => {
    setEditing(t);
    setForm({
      code: t.code,
      name: t.name,
      accrual: t.accrual,
      days: String(t.days),
      carryOver: t.carryOver,
      monetizable: t.monetizable,
      gender: t.gender,
      docRule: t.docRule,
      chargedTo: t.chargedTo,
    });
    setErrors({});
    setOpen(true);
  };

  const save = () => {
    const next: typeof errors = {};
    const code = form.code.trim();
    if (!code) next.code = "Required";
    else if (
      types.some(
        (t) =>
          t.code.toLowerCase() === code.toLowerCase() && t.id !== editing?.id,
      )
    )
      next.code = "Code is already used";
    if (!form.name.trim()) next.name = "Required";
    else if (
      types.some(
        (t) =>
          t.name.toLowerCase() === form.name.trim().toLowerCase() &&
          t.id !== editing?.id,
      )
    )
      next.name = "Name is already used";
    const days = Number(form.days);
    if (form.days === "" || Number.isNaN(days) || days < 0)
      next.days = "Enter 0 or more";
    setErrors(next);
    if (Object.keys(next).length) return;

    const patch = { ...form, code, name: form.name.trim(), days };
    if (editing) {
      setTypes((prev) =>
        prev.map((t) => (t.id === editing.id ? { ...t, ...patch } : t)),
      );
      toast.success("Leave type updated.");
    } else {
      setTypes((prev) => [
        ...prev,
        { id: Date.now(), system: false, active: true, ...patch },
      ]);
      toast.success("Leave type added.");
    }
    setOpen(false);
  };

  const toggleActive = (t: LeaveType) => {
    if (t.system && t.active) {
      toast.error(
        `${t.name} is used by the My Leave form and cannot be deactivated.`,
      );
      return;
    }
    setTypes((prev) =>
      prev.map((x) => (x.id === t.id ? { ...x, active: !x.active } : x)),
    );
    toast.success(
      t.active ? "Leave type deactivated." : "Leave type restored.",
    );
  };

  return (
    <div className="min-h-full bg-gradient-to-br from-slate-50 via-blue-50/30 to-purple-50/20">
      <div className="bg-gradient-to-r from-blue-600 to-purple-600 shadow-lg">
        <div className="flex flex-col gap-5 px-4 py-6 sm:flex-row sm:items-center sm:justify-between sm:px-6 sm:py-8 lg:px-8">
          <div className="flex items-center gap-3">
            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-white/15 ring-1 ring-white/20">
              <CalendarRange className="h-7 w-7 text-white" />
            </div>
            <div>
              <h1 className="text-2xl font-bold tracking-tight text-white sm:text-3xl">
                Leave Types
              </h1>
              <p className="mt-1 text-sm text-blue-100">
                Credits, limits, and rules for each kind of leave ·{" "}
                {types.filter((t) => t.active).length} active
                {inactiveCount > 0 && ` · ${inactiveCount} inactive`}
              </p>
            </div>
          </div>
          <Button
            className="h-11 bg-white px-5 font-semibold text-blue-700 shadow-md hover:bg-blue-50"
            onClick={openAdd}
          >
            <Plus className="mr-2 h-4 w-4" />
            Add leave type
          </Button>
        </div>
      </div>

      <div className="py-5 sm:py-8">
        <Card className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
          <div className="flex flex-col gap-3 border-b border-slate-100 p-4 sm:flex-row sm:items-center sm:p-5">
            <div className="relative min-w-0 flex-1">
              <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
              <Input
                aria-label="Search leave types"
                className="pl-9"
                placeholder="Search by code or name"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
              />
            </div>
            <label className="flex shrink-0 items-center gap-2 text-sm text-slate-600">
              <input
                checked={showInactive}
                className="h-4 w-4 rounded border-slate-300"
                type="checkbox"
                onChange={(e) => setShowInactive(e.target.checked)}
              />
              Show inactive
            </label>
          </div>

          <CardContent className="p-0">
            <div className="w-full overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow className="border-b border-slate-200 bg-slate-50/80 hover:bg-slate-50/80">
                    <TableHead className="h-11 px-6 text-xs font-semibold uppercase tracking-wide text-slate-500">
                      Code
                    </TableHead>
                    <TableHead className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                      Leave type
                    </TableHead>
                    <TableHead className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                      Credits
                    </TableHead>
                    <TableHead className="hidden text-xs font-semibold uppercase tracking-wide text-slate-500 lg:table-cell">
                      Rules
                    </TableHead>
                    <TableHead className="hidden text-xs font-semibold uppercase tracking-wide text-slate-500 md:table-cell">
                      For
                    </TableHead>
                    <TableHead className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                      Status
                    </TableHead>
                    <TableHead className="text-center text-xs font-semibold uppercase tracking-wide text-slate-500">
                      Actions
                    </TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {visible.length === 0 ? (
                    <TableRow>
                      <TableCell className="h-48 text-center" colSpan={7}>
                        <p className="font-semibold text-slate-800">
                          No leave types found
                        </p>
                        <p className="mt-1 text-sm text-slate-500">
                          Try a different search, or add a new leave type.
                        </p>
                      </TableCell>
                    </TableRow>
                  ) : (
                    visible.map((t) => (
                      <TableRow
                        key={t.id}
                        className="border-b border-slate-100 hover:bg-blue-50/40"
                      >
                        <TableCell className="px-6 py-3.5 font-mono text-sm font-semibold text-slate-700">
                          {t.code}
                        </TableCell>
                        <TableCell className="min-w-[220px]">
                          <p className="flex items-center gap-1.5 text-sm font-medium text-slate-900">
                            {t.name}
                            {t.system && (
                              <Lock
                                aria-label="Used by My Leave form"
                                className="h-3.5 w-3.5 text-slate-400"
                              />
                            )}
                          </p>
                          <p className="text-xs text-slate-500">
                            Charged to: {CHARGE_LABEL[t.chargedTo]}
                          </p>
                        </TableCell>
                        <TableCell className="whitespace-nowrap text-sm text-slate-700">
                          {accrualText(t)}
                        </TableCell>
                        <TableCell className="hidden lg:table-cell">
                          <div className="flex flex-wrap gap-1">
                            {t.carryOver && <Chip tone="blue">Carry-over</Chip>}
                            {t.monetizable && (
                              <Chip tone="emerald">Monetizable</Chip>
                            )}
                            {t.docRule !== "none" && (
                              <Chip tone="amber">
                                Document:{" "}
                                {t.docRule === "always"
                                  ? "always"
                                  : "over 5 days"}
                              </Chip>
                            )}
                            {!t.carryOver &&
                              !t.monetizable &&
                              t.docRule === "none" && (
                                <span className="text-xs text-slate-400">
                                  —
                                </span>
                              )}
                          </div>
                        </TableCell>
                        <TableCell className="hidden whitespace-nowrap text-sm text-slate-600 md:table-cell">
                          {GENDER_LABEL[t.gender]}
                        </TableCell>
                        <TableCell>
                          <span
                            className={`rounded-full px-2 py-0.5 text-xs font-semibold ring-1 ring-inset ${t.active ? "bg-emerald-50 text-emerald-700 ring-emerald-200" : "bg-slate-100 text-slate-500 ring-slate-200"}`}
                          >
                            {t.active ? "Active" : "Inactive"}
                          </span>
                        </TableCell>
                        <TableCell>
                          <div className="flex items-center justify-center gap-1.5">
                            <Button
                              aria-label={`Edit ${t.name}`}
                              className="h-9 w-9 rounded-lg border-slate-200 text-slate-600 shadow-none hover:border-amber-200 hover:bg-amber-50 hover:text-amber-700"
                              size="icon"
                              title="Edit leave type"
                              variant="outline"
                              onClick={() => openEdit(t)}
                            >
                              <Pencil className="h-4 w-4" />
                            </Button>
                            <Button
                              aria-label={
                                t.active
                                  ? `Deactivate ${t.name}`
                                  : `Restore ${t.name}`
                              }
                              className="h-9 w-9 rounded-lg border-slate-200 text-slate-500 shadow-none hover:border-red-200 hover:bg-red-50 hover:text-red-600"
                              size="icon"
                              title={t.active ? "Deactivate" : "Restore"}
                              variant="outline"
                              onClick={() => toggleActive(t)}
                            >
                              {t.active ? (
                                <Archive className="h-4 w-4" />
                              ) : (
                                <RotateCcw className="h-4 w-4" />
                              )}
                            </Button>
                          </div>
                        </TableCell>
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>
            </div>
            <p className="border-t border-slate-100 px-4 py-3 text-xs text-slate-500 sm:px-6">
              <Lock className="mr-1 inline h-3 w-3" />
              Locked types are used by the My Leave form. You can change their
              rules but not their names, and they cannot be deactivated.
            </p>
          </CardContent>
        </Card>
      </div>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-h-[90dvh] max-w-xl overflow-y-auto rounded-2xl">
          <DialogHeader>
            <DialogTitle>
              {editing ? "Edit leave type" : "Add leave type"}
            </DialogTitle>
            <DialogDescription>
              These rules decide how credits are earned, deducted, and checked
              on requests.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <Field error={errors.code} label="Code" required>
                <Input
                  placeholder="e.g. VL"
                  value={form.code}
                  onChange={(e) => setForm({ ...form, code: e.target.value })}
                />
              </Field>
              <div className="sm:col-span-2">
                <Field error={errors.name} label="Leave type name" required>
                  <Input
                    disabled={editing?.system}
                    value={form.name}
                    onChange={(e) => setForm({ ...form, name: e.target.value })}
                  />
                </Field>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <Field label="Credits are given">
                <Pick
                  value={form.accrual}
                  onChange={(v) => setForm({ ...form, accrual: v as Accrual })}
                  options={[
                    ["monthly", "Every month"],
                    ["yearly", "Every year"],
                    ["per_event", "Per occurrence"],
                  ]}
                />
              </Field>
              <Field
                error={errors.days}
                label={
                  form.accrual === "monthly"
                    ? "Days per month"
                    : form.accrual === "yearly"
                      ? "Days per year"
                      : "Days per occurrence"
                }
                required
              >
                <Input
                  inputMode="decimal"
                  placeholder="e.g. 1.25"
                  value={form.days}
                  onChange={(e) => setForm({ ...form, days: e.target.value })}
                />
              </Field>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <Field label="Who can file">
                <Pick
                  value={form.gender}
                  onChange={(v) =>
                    setForm({ ...form, gender: v as GenderRule })
                  }
                  options={Object.entries(GENDER_LABEL)}
                />
              </Field>
              <Field label="Supporting document">
                <Pick
                  value={form.docRule}
                  onChange={(v) => setForm({ ...form, docRule: v as DocRule })}
                  options={Object.entries(DOC_LABEL)}
                />
              </Field>
            </div>

            <Field label="Deduct from">
              <Pick
                value={form.chargedTo}
                onChange={(v) =>
                  setForm({ ...form, chargedTo: v as ChargedTo })
                }
                options={Object.entries(CHARGE_LABEL)}
              />
            </Field>

            <div className="flex flex-wrap gap-x-6 gap-y-2 rounded-lg bg-slate-50 px-3 py-3">
              <Check
                checked={form.carryOver}
                label="Unused credits carry over to next year"
                onChange={(v) => setForm({ ...form, carryOver: v })}
              />
              <Check
                checked={form.monetizable}
                label="Can be monetized / included in terminal leave"
                onChange={(v) => setForm({ ...form, monetizable: v })}
              />
            </div>
          </div>

          <DialogFooter className="gap-2">
            <Button variant="outline" onClick={() => setOpen(false)}>
              Cancel
            </Button>
            <Button
              className="bg-gradient-to-r from-blue-600 to-purple-600 text-white"
              onClick={save}
            >
              {editing ? "Save changes" : "Add leave type"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

const CHIP_TONES = {
  blue: "bg-blue-50 text-blue-700 ring-blue-200",
  emerald: "bg-emerald-50 text-emerald-700 ring-emerald-200",
  amber: "bg-amber-50 text-amber-700 ring-amber-200",
} as const;

function Chip({
  tone,
  children,
}: {
  tone: keyof typeof CHIP_TONES;
  children: React.ReactNode;
}) {
  return (
    <span
      className={`rounded-full px-1.5 py-0.5 text-[10px] font-semibold ring-1 ring-inset ${CHIP_TONES[tone]}`}
    >
      {children}
    </span>
  );
}

function Pick({
  value,
  onChange,
  options,
}: {
  value: string;
  onChange: (v: string) => void;
  options: [string, string][];
}) {
  return (
    <Select value={value} onValueChange={onChange}>
      <SelectTrigger>
        <SelectValue />
      </SelectTrigger>
      <SelectContent className="z-[999] border border-slate-200 bg-white text-slate-900 shadow-xl">
        {options.map(([v, label]) => (
          <SelectItem key={v} value={v}>
            {label}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}

function Check({
  checked,
  label,
  onChange,
}: {
  checked: boolean;
  label: string;
  onChange: (v: boolean) => void;
}) {
  return (
    <label className="flex items-center gap-2 text-sm text-slate-700">
      <input
        checked={checked}
        className="h-4 w-4 rounded border-slate-300"
        type="checkbox"
        onChange={(e) => onChange(e.target.checked)}
      />
      {label}
    </label>
  );
}

function Field({
  label,
  required,
  error,
  children,
}: {
  label: string;
  required?: boolean;
  error?: string;
  children: React.ReactNode;
}) {
  return (
    <div className="space-y-1.5">
      <label className="text-sm font-medium text-slate-700">
        {label} {required && <span className="text-red-500">*</span>}
      </label>
      {children}
      {error && <p className="text-xs text-red-600">{error}</p>}
    </div>
  );
}
