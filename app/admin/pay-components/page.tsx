// File: app/admin/pay-components/page.tsx
"use client";

import { useMemo, useState } from "react";
import toast from "react-hot-toast";
import {
  Archive,
  Lock,
  Pencil,
  Plus,
  RotateCcw,
  Search,
  Wallet,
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
  APPLIES_LABEL,
  BASIS_LABEL,
  GROUP_LABEL,
  MOCK_PAY_COMPONENTS,
  valueText,
  type AppliesTo,
  type Basis,
  type DeductionGroup,
  type Kind,
  type PayComponent,
} from "@/lib/pay-components-mock";

type Form = {
  code: string;
  name: string;
  basis: Basis;
  value: string;
  employerShare: string;
  appliesTo: AppliesTo;
  taxable: boolean;
  group: DeductionGroup;
  remitTo: string;
};
const emptyForm = (kind: Kind): Form => ({
  code: "",
  name: "",
  basis: kind === "allowance" ? "fixed" : "fixed",
  value: "",
  employerShare: "",
  appliesTo: kind === "allowance" ? "plantilla" : "all",
  taxable: false,
  group: "other",
  remitTo: "",
});

export default function PayComponentsPage() {
  const [items, setItems] = useState<PayComponent[]>(MOCK_PAY_COMPONENTS);
  const [tab, setTab] = useState<Kind>("allowance");
  const [query, setQuery] = useState("");
  const [showInactive, setShowInactive] = useState(false);
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<PayComponent | null>(null);
  const [form, setForm] = useState<Form>(emptyForm("allowance"));
  const [errors, setErrors] = useState<Partial<Record<keyof Form, string>>>({});

  const counts = useMemo(
    () => ({
      allowance: items.filter((i) => i.kind === "allowance" && i.active).length,
      deduction: items.filter((i) => i.kind === "deduction" && i.active).length,
    }),
    [items],
  );

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    return items
      .filter((i) => i.kind === tab)
      .filter((i) => showInactive || i.active)
      .filter(
        (i) =>
          !q || `${i.code} ${i.name} ${i.remitTo}`.toLowerCase().includes(q),
      );
  }, [items, tab, query, showInactive]);

  const isAllowance = tab === "allowance";
  const isLoan = (b: Basis) => b === "per_loan";

  const openAdd = () => {
    setEditing(null);
    setForm(emptyForm(tab));
    setErrors({});
    setOpen(true);
  };
  const openEdit = (c: PayComponent) => {
    setEditing(c);
    setForm({
      code: c.code,
      name: c.name,
      basis: c.basis,
      value: String(c.value),
      employerShare: c.employerShare === null ? "" : String(c.employerShare),
      appliesTo: c.appliesTo,
      taxable: c.taxable,
      group: c.group ?? "other",
      remitTo: c.remitTo,
    });
    setErrors({});
    setOpen(true);
  };

  const save = () => {
    const next: typeof errors = {};
    const code = form.code.trim().toUpperCase();
    if (!code) next.code = "Required";
    else if (items.some((i) => i.code === code && i.id !== editing?.id))
      next.code = "Code is already used";
    if (!form.name.trim()) next.name = "Required";
    const value = isLoan(form.basis) ? 0 : Number(form.value || 0);
    if (Number.isNaN(value) || value < 0) next.value = "Enter 0 or more";
    if (form.basis === "percent" && value > 100)
      next.value = "Cannot be more than 100%";
    if (
      form.employerShare !== "" &&
      (Number(form.employerShare) < 0 || Number(form.employerShare) > 100)
    )
      next.employerShare = "Enter 0 to 100";
    if (!isAllowance && !form.remitTo.trim()) next.remitTo = "Required";
    setErrors(next);
    if (Object.keys(next).length) return;

    const patch = {
      code,
      name: form.name.trim(),
      basis: form.basis,
      value,
      appliesTo: form.appliesTo,
      taxable: isAllowance ? form.taxable : false,
      group: isAllowance ? null : form.group,
      remitTo: isAllowance ? "" : form.remitTo.trim(),
      employerShare:
        !isAllowance && form.group === "mandatory" && form.employerShare !== ""
          ? Number(form.employerShare)
          : null,
    };
    if (editing) {
      setItems((prev) =>
        prev.map((i) => (i.id === editing.id ? { ...i, ...patch } : i)),
      );
      toast.success("Saved.");
    } else {
      setItems((prev) => [
        ...prev,
        { id: Date.now(), kind: tab, system: false, active: true, ...patch },
      ]);
      toast.success(isAllowance ? "Allowance added." : "Deduction added.");
    }
    setOpen(false);
  };

  const toggleActive = (c: PayComponent) => {
    if (c.system && c.active) {
      toast.error(
        `${c.code} is required by payroll and cannot be deactivated.`,
      );
      return;
    }
    setItems((prev) =>
      prev.map((x) => (x.id === c.id ? { ...x, active: !x.active } : x)),
    );
    toast.success(c.active ? "Deactivated." : "Restored.");
  };

  return (
    <div className="min-h-full bg-gradient-to-br from-slate-50 via-blue-50/30 to-purple-50/20">
      <div className="bg-gradient-to-r from-blue-600 to-purple-600 shadow-lg">
        <div className="flex flex-col gap-5 px-4 py-6 sm:flex-row sm:items-center sm:justify-between sm:px-6 sm:py-8 lg:px-8">
          <div className="flex items-center gap-3">
            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-white/15 ring-1 ring-white/20">
              <Wallet className="h-7 w-7 text-white" />
            </div>
            <div>
              <h1 className="text-2xl font-bold tracking-tight text-white sm:text-3xl">
                Allowances & Deductions
              </h1>
              <p className="mt-1 text-sm text-blue-100">
                What payroll adds to and takes from each employee's basic pay
              </p>
            </div>
          </div>
          <Button
            className="h-11 bg-white px-5 font-semibold text-blue-700 shadow-md hover:bg-blue-50"
            onClick={openAdd}
          >
            <Plus className="mr-2 h-4 w-4" />
            {isAllowance ? "Add allowance" : "Add deduction"}
          </Button>
        </div>
      </div>

      <div className="py-5 sm:py-8">
        <Card className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
          <div
            className="flex gap-1 border-b border-slate-200 px-4 pt-3 sm:px-5"
            role="tablist"
          >
            {(
              [
                ["allowance", "Allowances"],
                ["deduction", "Deductions"],
              ] as [Kind, string][]
            ).map(([k, label]) => (
              <button
                key={k}
                aria-selected={tab === k}
                className={`-mb-px border-b-2 px-4 py-2 text-sm font-semibold transition-colors ${
                  tab === k
                    ? "border-blue-600 text-blue-700"
                    : "border-transparent text-slate-500 hover:text-slate-800"
                }`}
                role="tab"
                type="button"
                onClick={() => {
                  setTab(k);
                  setQuery("");
                }}
              >
                {label}{" "}
                <span className="ml-1 text-xs font-normal text-slate-400">
                  {counts[k]}
                </span>
              </button>
            ))}
          </div>

          <div className="flex flex-col gap-3 border-b border-slate-100 p-4 sm:flex-row sm:items-center sm:p-5">
            <div className="relative min-w-0 flex-1">
              <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
              <Input
                aria-label="Search"
                className="pl-9"
                placeholder={
                  isAllowance
                    ? "Search by code or name"
                    : "Search by code, name, or agency"
                }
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
                      {isAllowance ? "Allowance" : "Deduction"}
                    </TableHead>
                    <TableHead className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                      {isAllowance ? "Amount" : "Employee share"}
                    </TableHead>
                    {!isAllowance && (
                      <TableHead className="hidden text-xs font-semibold uppercase tracking-wide text-slate-500 lg:table-cell">
                        Employer share
                      </TableHead>
                    )}
                    <TableHead className="hidden text-xs font-semibold uppercase tracking-wide text-slate-500 md:table-cell">
                      {isAllowance ? "Given to" : "Remit to"}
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
                          Nothing found
                        </p>
                        <p className="mt-1 text-sm text-slate-500">
                          Try a different search, or add a new one.
                        </p>
                      </TableCell>
                    </TableRow>
                  ) : (
                    visible.map((c) => (
                      <TableRow
                        key={c.id}
                        className="border-b border-slate-100 hover:bg-blue-50/40"
                      >
                        <TableCell className="whitespace-nowrap px-6 py-3.5 font-mono text-sm font-semibold text-slate-700">
                          {c.code}
                        </TableCell>
                        <TableCell className="min-w-[230px]">
                          <p className="flex items-center gap-1.5 text-sm font-medium text-slate-900">
                            {c.name}
                            {c.system && (
                              <Lock
                                aria-label="Required by payroll"
                                className="h-3.5 w-3.5 text-slate-400"
                              />
                            )}
                          </p>
                          <p className="flex flex-wrap items-center gap-1.5 text-xs text-slate-500">
                            {isAllowance
                              ? c.taxable
                                ? "Taxable"
                                : "Non-taxable"
                              : GROUP_LABEL[c.group ?? "other"]}
                          </p>
                        </TableCell>
                        <TableCell className="whitespace-nowrap text-sm text-slate-700">
                          {valueText(c)}
                        </TableCell>
                        {!isAllowance && (
                          <TableCell className="hidden whitespace-nowrap text-sm text-slate-600 lg:table-cell">
                            {c.employerShare === null
                              ? "—"
                              : `${c.employerShare}% of basic`}
                          </TableCell>
                        )}
                        <TableCell className="hidden text-sm text-slate-600 md:table-cell">
                          {isAllowance
                            ? APPLIES_LABEL[c.appliesTo]
                            : c.remitTo || "—"}
                        </TableCell>
                        <TableCell>
                          <span
                            className={`rounded-full px-2 py-0.5 text-xs font-semibold ring-1 ring-inset ${c.active ? "bg-emerald-50 text-emerald-700 ring-emerald-200" : "bg-slate-100 text-slate-500 ring-slate-200"}`}
                          >
                            {c.active ? "Active" : "Inactive"}
                          </span>
                        </TableCell>
                        <TableCell>
                          <div className="flex items-center justify-center gap-1.5">
                            <Button
                              aria-label={`Edit ${c.code}`}
                              className="h-9 w-9 rounded-lg border-slate-200 text-slate-600 shadow-none hover:border-amber-200 hover:bg-amber-50 hover:text-amber-700"
                              size="icon"
                              title="Edit"
                              variant="outline"
                              onClick={() => openEdit(c)}
                            >
                              <Pencil className="h-4 w-4" />
                            </Button>
                            <Button
                              aria-label={
                                c.active
                                  ? `Deactivate ${c.code}`
                                  : `Restore ${c.code}`
                              }
                              className="h-9 w-9 rounded-lg border-slate-200 text-slate-500 shadow-none hover:border-red-200 hover:bg-red-50 hover:text-red-600"
                              size="icon"
                              title={c.active ? "Deactivate" : "Restore"}
                              variant="outline"
                              onClick={() => toggleActive(c)}
                            >
                              {c.active ? (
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
              {isAllowance
                ? "Amounts shown as “Set per employee” are entered on each employee's record (for example, RATA depends on the position)."
                : "Loans are encoded per employee with their own balance and monthly amortization. Locked rows are required by payroll."}
            </p>
          </CardContent>
        </Card>
      </div>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-h-[90dvh] max-w-xl overflow-y-auto rounded-2xl">
          <DialogHeader>
            <DialogTitle>
              {editing ? "Edit" : "Add"}{" "}
              {isAllowance ? "allowance" : "deduction"}
            </DialogTitle>
            <DialogDescription>
              {isAllowance
                ? "Choose how the amount is worked out and who receives it."
                : "Choose how it is computed and which agency receives the remittance."}
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <Field error={errors.code} label="Code" required>
                <Input
                  disabled={editing?.system}
                  placeholder={isAllowance ? "e.g. PERA" : "e.g. GSIS-CL"}
                  value={form.code}
                  onChange={(e) => setForm({ ...form, code: e.target.value })}
                />
              </Field>
              <div className="sm:col-span-2">
                <Field error={errors.name} label="Name" required>
                  <Input
                    value={form.name}
                    onChange={(e) => setForm({ ...form, name: e.target.value })}
                  />
                </Field>
              </div>
            </div>

            {!isAllowance && (
              <Field label="Type">
                <Pick
                  value={form.group}
                  onChange={(v) =>
                    setForm({
                      ...form,
                      group: v as DeductionGroup,
                      basis:
                        v === "loan"
                          ? "per_loan"
                          : form.basis === "per_loan"
                            ? "fixed"
                            : form.basis,
                    })
                  }
                  options={Object.entries(GROUP_LABEL)}
                />
              </Field>
            )}

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <Field label="How it is computed">
                <Pick
                  value={form.basis}
                  onChange={(v) => setForm({ ...form, basis: v as Basis })}
                  options={Object.entries(BASIS_LABEL).filter(([k]) =>
                    isAllowance
                      ? k !== "per_loan"
                      : form.group === "loan"
                        ? k === "per_loan"
                        : k !== "per_loan",
                  )}
                />
              </Field>
              {!isLoan(form.basis) && (
                <Field
                  error={errors.value}
                  label={
                    form.basis === "percent"
                      ? "Percent"
                      : form.basis === "per_day"
                        ? "Amount per day"
                        : "Amount per month"
                  }
                >
                  <Input
                    inputMode="decimal"
                    placeholder="0 = set per employee"
                    value={form.value}
                    onChange={(e) =>
                      setForm({ ...form, value: e.target.value })
                    }
                  />
                </Field>
              )}
            </div>

            {!isAllowance && form.group === "mandatory" && (
              <Field error={errors.employerShare} label="Employer share (%)">
                <Input
                  inputMode="decimal"
                  placeholder="Leave blank if none"
                  value={form.employerShare}
                  onChange={(e) =>
                    setForm({ ...form, employerShare: e.target.value })
                  }
                />
              </Field>
            )}

            {isAllowance ? (
              <>
                <Field label="Given to">
                  <Pick
                    value={form.appliesTo}
                    onChange={(v) =>
                      setForm({ ...form, appliesTo: v as AppliesTo })
                    }
                    options={Object.entries(APPLIES_LABEL)}
                  />
                </Field>
                <label className="flex items-center gap-2 rounded-lg bg-slate-50 px-3 py-3 text-sm text-slate-700">
                  <input
                    checked={form.taxable}
                    className="h-4 w-4 rounded border-slate-300"
                    type="checkbox"
                    onChange={(e) =>
                      setForm({ ...form, taxable: e.target.checked })
                    }
                  />
                  Counts as taxable income
                </label>
              </>
            ) : (
              <Field error={errors.remitTo} label="Remit to" required>
                <Input
                  placeholder="e.g. GSIS, Pag-IBIG Fund, cooperative name"
                  value={form.remitTo}
                  onChange={(e) =>
                    setForm({ ...form, remitTo: e.target.value })
                  }
                />
              </Field>
            )}
          </div>

          <DialogFooter className="gap-2">
            <Button variant="outline" onClick={() => setOpen(false)}>
              Cancel
            </Button>
            <Button
              className="bg-gradient-to-r from-blue-600 to-purple-600 text-white"
              onClick={save}
            >
              {editing
                ? "Save changes"
                : isAllowance
                  ? "Add allowance"
                  : "Add deduction"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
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
