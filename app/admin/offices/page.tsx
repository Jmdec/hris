// File: app/admin/offices/page.tsx
"use client";

import { useMemo, useState } from "react";
import toast from "react-hot-toast";
import {
  Archive,
  Building2,
  Pencil,
  Plus,
  RotateCcw,
  Search,
  Users,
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
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { MOCK_OFFICES, type Office } from "@/lib/lgu-mock";

type FormState = { code: string; name: string; head: string };
const emptyForm: FormState = { code: "", name: "", head: "" };

export default function OfficesPage() {
  const [offices, setOffices] = useState<Office[]>(MOCK_OFFICES);
  const [query, setQuery] = useState("");
  const [showInactive, setShowInactive] = useState(false);
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<Office | null>(null);
  const [form, setForm] = useState<FormState>(emptyForm);
  const [errors, setErrors] = useState<
    Partial<Record<keyof FormState, string>>
  >({});

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    return offices
      .filter((o) => showInactive || o.active)
      .filter(
        (o) => !q || `${o.code} ${o.name} ${o.head}`.toLowerCase().includes(q),
      )
      .sort((a, b) => a.code.localeCompare(b.code));
  }, [offices, query, showInactive]);

  const totalEmployees = offices
    .filter((o) => o.active)
    .reduce((n, o) => n + o.employeeCount, 0);

  const openAdd = () => {
    setEditing(null);
    setForm(emptyForm);
    setErrors({});
    setOpen(true);
  };

  const openEdit = (o: Office) => {
    setEditing(o);
    setForm({ code: o.code, name: o.name, head: o.head });
    setErrors({});
    setOpen(true);
  };

  const save = () => {
    const next: typeof errors = {};
    const code = form.code.trim().toUpperCase();
    if (!code) next.code = "Required";
    else if (offices.some((o) => o.code === code && o.id !== editing?.id))
      next.code = "Code is already used";
    if (!form.name.trim()) next.name = "Required";
    setErrors(next);
    if (Object.keys(next).length) return;

    if (editing) {
      setOffices((prev) =>
        prev.map((o) =>
          o.id === editing.id
            ? { ...o, code, name: form.name.trim(), head: form.head.trim() }
            : o,
        ),
      );
      toast.success("Office updated.");
    } else {
      setOffices((prev) => [
        ...prev,
        {
          id: Date.now(),
          code,
          name: form.name.trim(),
          head: form.head.trim(),
          employeeCount: 0,
          active: true,
        },
      ]);
      toast.success("Office added.");
    }
    setOpen(false);
  };

  const toggleActive = (o: Office) => {
    if (o.active && o.employeeCount > 0) {
      toast.error(
        `Move the ${o.employeeCount} employees to another office first.`,
      );
      return;
    }
    setOffices((prev) =>
      prev.map((x) => (x.id === o.id ? { ...x, active: !x.active } : x)),
    );
    toast.success(o.active ? "Office deactivated." : "Office restored.");
  };

  return (
    <div className="min-h-full bg-gradient-to-br from-slate-50 via-blue-50/30 to-purple-50/20">
      <div className="bg-gradient-to-r from-blue-600 to-purple-600 shadow-lg">
        <div className="flex flex-col gap-5 px-4 py-6 sm:flex-row sm:items-center sm:justify-between sm:px-6 sm:py-8 lg:px-8">
          <div className="flex items-center gap-3">
            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-white/15 ring-1 ring-white/20">
              <Building2 className="h-7 w-7 text-white" />
            </div>
            <div>
              <h1 className="text-2xl font-bold tracking-tight text-white sm:text-3xl">
                Offices
              </h1>
              <p className="mt-1 text-sm text-blue-100">
                {offices.filter((o) => o.active).length} active offices ·{" "}
                {totalEmployees} employees assigned
              </p>
            </div>
          </div>
          <Button
            className="h-11 bg-white px-5 font-semibold text-blue-700 shadow-md hover:bg-blue-50"
            onClick={openAdd}
          >
            <Plus className="mr-2 h-4 w-4" />
            Add office
          </Button>
        </div>
      </div>

      <div className="py-5 sm:py-8">
        <Card className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
          <div className="flex flex-col gap-3 border-b border-slate-100 p-4 sm:flex-row sm:items-center sm:p-5">
            <div className="relative min-w-0 flex-1">
              <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
              <Input
                aria-label="Search offices"
                className="pl-9"
                placeholder="Search by code, name, or head"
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
                      Office
                    </TableHead>
                    <TableHead className="hidden text-xs font-semibold uppercase tracking-wide text-slate-500 md:table-cell">
                      Department head
                    </TableHead>
                    <TableHead className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                      Employees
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
                      <TableCell className="h-48 text-center" colSpan={6}>
                        <p className="font-semibold text-slate-800">
                          No offices found
                        </p>
                        <p className="mt-1 text-sm text-slate-500">
                          Try a different search, or add a new office.
                        </p>
                      </TableCell>
                    </TableRow>
                  ) : (
                    visible.map((o) => (
                      <TableRow
                        key={o.id}
                        className="border-b border-slate-100 hover:bg-blue-50/40"
                      >
                        <TableCell className="px-6 py-3.5 font-mono text-sm font-semibold text-slate-700">
                          {o.code}
                        </TableCell>
                        <TableCell className="min-w-[240px] text-sm font-medium text-slate-900">
                          {o.name}
                        </TableCell>
                        <TableCell className="hidden text-sm text-slate-600 md:table-cell">
                          {o.head || (
                            <span className="text-amber-600">Not assigned</span>
                          )}
                        </TableCell>
                        <TableCell>
                          <span className="inline-flex items-center gap-1.5 text-sm text-slate-600">
                            <Users className="h-3.5 w-3.5 text-slate-400" />
                            {o.employeeCount}
                          </span>
                        </TableCell>
                        <TableCell>
                          <span
                            className={`rounded-full px-2 py-0.5 text-xs font-semibold ring-1 ring-inset ${
                              o.active
                                ? "bg-emerald-50 text-emerald-700 ring-emerald-200"
                                : "bg-slate-100 text-slate-500 ring-slate-200"
                            }`}
                          >
                            {o.active ? "Active" : "Inactive"}
                          </span>
                        </TableCell>
                        <TableCell>
                          <div className="flex items-center justify-center gap-1.5">
                            <Button
                              aria-label={`Edit ${o.code}`}
                              className="h-9 w-9 rounded-lg border-slate-200 text-slate-600 shadow-none hover:border-amber-200 hover:bg-amber-50 hover:text-amber-700"
                              size="icon"
                              title="Edit office"
                              variant="outline"
                              onClick={() => openEdit(o)}
                            >
                              <Pencil className="h-4 w-4" />
                            </Button>
                            <Button
                              aria-label={
                                o.active
                                  ? `Deactivate ${o.code}`
                                  : `Restore ${o.code}`
                              }
                              className="h-9 w-9 rounded-lg border-slate-200 text-slate-500 shadow-none hover:border-red-200 hover:bg-red-50 hover:text-red-600"
                              size="icon"
                              title={
                                o.active
                                  ? "Deactivate office"
                                  : "Restore office"
                              }
                              variant="outline"
                              onClick={() => toggleActive(o)}
                            >
                              {o.active ? (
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
          </CardContent>
        </Card>
      </div>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-w-md rounded-2xl">
          <DialogHeader>
            <DialogTitle>{editing ? "Edit office" : "Add office"}</DialogTitle>
            <DialogDescription>
              Employees, plantilla items, and leave approvers will pick from
              this list.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-3">
            <Field error={errors.code} label="Code" required>
              <Input
                placeholder="e.g. HRMO"
                value={form.code}
                onChange={(e) => setForm({ ...form, code: e.target.value })}
              />
            </Field>
            <Field error={errors.name} label="Office name" required>
              <Input
                placeholder="e.g. Human Resource Management Office"
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
              />
            </Field>
            <Field label="Department head">
              <Input
                placeholder="Pick from employees (later)"
                value={form.head}
                onChange={(e) => setForm({ ...form, head: e.target.value })}
              />
            </Field>
          </div>

          <DialogFooter className="gap-2">
            <Button variant="outline" onClick={() => setOpen(false)}>
              Cancel
            </Button>
            <Button
              className="bg-gradient-to-r from-blue-600 to-purple-600 text-white"
              onClick={save}
            >
              {editing ? "Save changes" : "Add office"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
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
