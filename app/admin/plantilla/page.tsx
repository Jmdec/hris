// File: app/admin/plantilla/page.tsx
"use client";

import { useMemo, useState } from "react";
import toast from "react-hot-toast";
import {
  ClipboardList,
  Download,
  Pencil,
  Plus,
  Printer,
  Search,
  UserMinus,
  UserPlus,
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
  PlantillaReport,
  exportPlantillaCsv,
} from "@/components/admin/plantilla-report";
import {
  MOCK_OFFICES,
  SALARY_GRADES,
  STEPS,
  buildSampleSchedule,
} from "@/lib/lgu-mock";
import {
  MOCK_EMPLOYEES,
  MOCK_PLANTILLA,
  type PlantillaItem,
} from "@/lib/plantilla-mock";

// Salary galing sa schedule (sample tranche). Sa totoo: kunin sa API
// gamit ang kasalukuyang tranche.
const SCHEDULE = buildSampleSchedule(1);
const salaryOf = (sg: number, step: number) => SCHEDULE[sg]?.[step - 1] ?? 0;
const peso = (n: number) =>
  `₱${n.toLocaleString("en-PH", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

const officeById = (id: number) => MOCK_OFFICES.find((o) => o.id === id);
const employeeById = (id: number | null) =>
  MOCK_EMPLOYEES.find((e) => e.id === id);

type Form = {
  itemNo: string;
  position: string;
  officeId: string;
  sg: string;
  step: string;
};
const emptyForm: Form = {
  itemNo: "",
  position: "",
  officeId: "",
  sg: "",
  step: "1",
};

export default function PlantillaPage() {
  const [items, setItems] = useState<PlantillaItem[]>(MOCK_PLANTILLA);
  const [query, setQuery] = useState("");
  const [officeFilter, setOfficeFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState<"all" | "filled" | "vacant">(
    "all",
  );
  const [reportOpen, setReportOpen] = useState(false);

  // item dialog
  const [itemOpen, setItemOpen] = useState(false);
  const [editing, setEditing] = useState<PlantillaItem | null>(null);
  const [form, setForm] = useState<Form>(emptyForm);
  const [errors, setErrors] = useState<Partial<Record<keyof Form, string>>>({});

  // assign / vacate dialogs
  const [assignTarget, setAssignTarget] = useState<PlantillaItem | null>(null);
  const [assignEmployee, setAssignEmployee] = useState("");
  const [vacateTarget, setVacateTarget] = useState<PlantillaItem | null>(null);

  const stats = useMemo(() => {
    const filled = items.filter((i) => i.incumbentId !== null).length;
    return { total: items.length, filled, vacant: items.length - filled };
  }, [items]);

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    return items
      .filter(
        (i) => officeFilter === "all" || String(i.officeId) === officeFilter,
      )
      .filter((i) =>
        statusFilter === "all"
          ? true
          : statusFilter === "filled"
            ? i.incumbentId !== null
            : i.incumbentId === null,
      )
      .filter((i) => {
        if (!q) return true;
        const hay =
          `${i.itemNo} ${i.position} ${employeeById(i.incumbentId)?.name ?? ""}`.toLowerCase();
        return hay.includes(q);
      })
      .sort((a, b) =>
        a.itemNo.localeCompare(b.itemNo, undefined, { numeric: true }),
      );
  }, [items, query, officeFilter, statusFilter]);

  // Employees na wala pang item (pwedeng i-assign)
  const availableEmployees = MOCK_EMPLOYEES.filter(
    (e) => !items.some((i) => i.incumbentId === e.id),
  );

  const openAdd = () => {
    setEditing(null);
    setForm(emptyForm);
    setErrors({});
    setItemOpen(true);
  };
  const openEdit = (i: PlantillaItem) => {
    setEditing(i);
    setForm({
      itemNo: i.itemNo,
      position: i.position,
      officeId: String(i.officeId),
      sg: String(i.sg),
      step: String(i.step),
    });
    setErrors({});
    setItemOpen(true);
  };

  const saveItem = () => {
    const next: typeof errors = {};
    const itemNo = form.itemNo.trim().toUpperCase();
    if (!itemNo) next.itemNo = "Required";
    else if (items.some((i) => i.itemNo === itemNo && i.id !== editing?.id))
      next.itemNo = "Item number is already used";
    if (!form.position.trim()) next.position = "Required";
    if (!form.officeId) next.officeId = "Choose an office";
    if (!form.sg) next.sg = "Choose a grade";
    setErrors(next);
    if (Object.keys(next).length) return;

    const patch = {
      itemNo,
      position: form.position.trim(),
      officeId: Number(form.officeId),
      sg: Number(form.sg),
      step: Number(form.step),
    };
    if (editing) {
      setItems((prev) =>
        prev.map((i) => (i.id === editing.id ? { ...i, ...patch } : i)),
      );
      toast.success("Plantilla item updated.");
    } else {
      setItems((prev) => [
        ...prev,
        { id: Date.now(), incumbentId: null, ...patch },
      ]);
      toast.success("Plantilla item added.");
    }
    setItemOpen(false);
  };

  const confirmAssign = () => {
    if (!assignTarget || !assignEmployee) return;
    const empId = Number(assignEmployee);
    setItems((prev) =>
      prev.map((i) =>
        i.id === assignTarget.id ? { ...i, incumbentId: empId } : i,
      ),
    );
    toast.success(
      `${employeeById(empId)?.name} assigned to ${assignTarget.itemNo}.`,
    );
    setAssignTarget(null);
    setAssignEmployee("");
  };

  const confirmVacate = () => {
    if (!vacateTarget) return;
    setItems((prev) =>
      prev.map((i) =>
        i.id === vacateTarget.id ? { ...i, incumbentId: null } : i,
      ),
    );
    toast.success(`${vacateTarget.itemNo} is now vacant.`);
    setVacateTarget(null);
  };

  const handleExportCsv = () => {
    if (visible.length === 0) {
      toast.error("Nothing to export.");
      return;
    }
    exportPlantillaCsv(visible, salaryOf, "Plantilla");
  };

  const filtersActive =
    officeFilter !== "all" || statusFilter !== "all" || query.trim() !== "";

  return (
    <div className="min-h-full bg-gradient-to-br from-slate-50 via-blue-50/30 to-purple-50/20">
      <div className="bg-gradient-to-r from-blue-600 to-purple-600 shadow-lg">
        <div className="flex flex-col gap-5 px-4 py-6 sm:flex-row sm:items-center sm:justify-between sm:px-6 sm:py-8 lg:px-8">
          <div className="min-w-0">
            <div className="flex items-center gap-3">
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-white/15 ring-1 ring-white/20">
                <ClipboardList className="h-7 w-7 text-white" />
              </div>
              <div>
                <h1 className="text-2xl font-bold tracking-tight text-white sm:text-3xl">
                  Plantilla of Personnel
                </h1>
                <p className="mt-1 text-sm text-blue-100">
                  Authorized positions, who holds them, and what is vacant
                </p>
              </div>
            </div>
            <div className="mt-5 flex flex-wrap items-center gap-x-5 gap-y-2 text-sm text-blue-100">
              <span>
                <b className="text-white">{stats.total}</b> items
              </span>
              <span className="inline-flex items-center gap-2">
                <span className="h-2 w-2 rounded-full bg-emerald-300" />
                <b className="text-white">{stats.filled}</b> filled
              </span>
              <span className="inline-flex items-center gap-2">
                <span className="h-2 w-2 rounded-full bg-amber-300" />
                <b className="text-white">{stats.vacant}</b> vacant
              </span>
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            <Button
              className="h-11 bg-white/10 text-white hover:bg-white/20"
              variant="ghost"
              onClick={handleExportCsv}
            >
              <Download className="mr-2 h-4 w-4" />
              Export CSV
            </Button>
            <Button
              className="h-11 bg-white/10 text-white hover:bg-white/20"
              variant="ghost"
              onClick={() => setReportOpen(true)}
            >
              <Printer className="mr-2 h-4 w-4" />
              Print report
            </Button>
            <Button
              className="h-11 bg-white px-5 font-semibold text-blue-700 shadow-md hover:bg-blue-50"
              onClick={openAdd}
            >
              <Plus className="mr-2 h-4 w-4" />
              Add item
            </Button>
          </div>
        </div>
      </div>

      {reportOpen && (
        <PlantillaReport
          items={items}
          salaryOf={salaryOf}
          onBack={() => setReportOpen(false)}
        />
      )}

      <div className={reportOpen ? "hidden" : "py-5 sm:py-8"}>
        <Card className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
          <div className="flex flex-col gap-3 border-b border-slate-100 p-4 lg:flex-row lg:items-center sm:p-5">
            <div className="relative min-w-0 flex-1">
              <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
              <Input
                aria-label="Search plantilla"
                className="pl-9"
                placeholder="Search by item no., position, or incumbent"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
              />
            </div>

            <Select value={officeFilter} onValueChange={setOfficeFilter}>
              <SelectTrigger
                aria-label="Filter by office"
                className="w-full lg:w-[220px]"
              >
                <SelectValue />
              </SelectTrigger>
              <SelectContent className="z-[999] border border-slate-200 bg-white text-slate-900 shadow-xl">
                <SelectItem value="all">All offices</SelectItem>
                {MOCK_OFFICES.filter((o) => o.active).map((o) => (
                  <SelectItem key={o.id} value={String(o.id)}>
                    {o.code}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            <Select
              value={statusFilter}
              onValueChange={(v) => setStatusFilter(v as typeof statusFilter)}
            >
              <SelectTrigger
                aria-label="Filter by status"
                className="w-full lg:w-[150px]"
              >
                <SelectValue />
              </SelectTrigger>
              <SelectContent className="z-[999] border border-slate-200 bg-white text-slate-900 shadow-xl">
                <SelectItem value="all">All items</SelectItem>
                <SelectItem value="filled">Filled</SelectItem>
                <SelectItem value="vacant">Vacant</SelectItem>
              </SelectContent>
            </Select>

            {filtersActive && (
              <Button
                variant="ghost"
                onClick={() => {
                  setQuery("");
                  setOfficeFilter("all");
                  setStatusFilter("all");
                }}
              >
                Clear
              </Button>
            )}
          </div>

          <CardContent className="p-0">
            <div className="w-full overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow className="border-b border-slate-200 bg-slate-50/80 hover:bg-slate-50/80">
                    <TableHead className="h-11 px-6 text-xs font-semibold uppercase tracking-wide text-slate-500">
                      Item no.
                    </TableHead>
                    <TableHead className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                      Position
                    </TableHead>
                    <TableHead className="hidden text-xs font-semibold uppercase tracking-wide text-slate-500 md:table-cell">
                      Office
                    </TableHead>
                    <TableHead className="whitespace-nowrap text-xs font-semibold uppercase tracking-wide text-slate-500">
                      SG / Step
                    </TableHead>
                    <TableHead className="hidden text-right text-xs font-semibold uppercase tracking-wide text-slate-500 lg:table-cell">
                      Monthly
                    </TableHead>
                    <TableHead className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                      Incumbent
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
                          No plantilla items found
                        </p>
                        <p className="mt-1 text-sm text-slate-500">
                          Try different filters, or add a new item.
                        </p>
                      </TableCell>
                    </TableRow>
                  ) : (
                    visible.map((i) => {
                      const office = officeById(i.officeId);
                      const holder = employeeById(i.incumbentId);
                      return (
                        <TableRow
                          key={i.id}
                          className="border-b border-slate-100 hover:bg-blue-50/40"
                        >
                          <TableCell className="whitespace-nowrap px-6 py-3.5 font-mono text-sm font-semibold text-slate-700">
                            {i.itemNo}
                          </TableCell>
                          <TableCell className="min-w-[220px] text-sm font-medium text-slate-900">
                            {i.position}
                          </TableCell>
                          <TableCell
                            className="hidden text-sm text-slate-600 md:table-cell"
                            title={office?.name}
                          >
                            {office?.code ?? "—"}
                          </TableCell>
                          <TableCell className="whitespace-nowrap font-mono text-sm text-slate-600">
                            {i.sg} – {i.step}
                          </TableCell>
                          <TableCell className="hidden whitespace-nowrap text-right font-mono text-sm tabular-nums text-slate-700 lg:table-cell">
                            {peso(salaryOf(i.sg, i.step))}
                          </TableCell>
                          <TableCell className="min-w-[170px]">
                            {holder ? (
                              <span className="flex items-center gap-2 text-sm text-slate-800">
                                <span className="h-2 w-2 shrink-0 rounded-full bg-emerald-500" />
                                {holder.name}
                              </span>
                            ) : (
                              <span className="rounded-full bg-amber-50 px-2 py-0.5 text-xs font-semibold text-amber-700 ring-1 ring-inset ring-amber-200">
                                Vacant
                              </span>
                            )}
                          </TableCell>
                          <TableCell>
                            <div className="flex items-center justify-center gap-1.5">
                              {holder ? (
                                <Button
                                  aria-label={`Vacate ${i.itemNo}`}
                                  className="h-9 w-9 rounded-lg border-slate-200 text-slate-500 shadow-none hover:border-red-200 hover:bg-red-50 hover:text-red-600"
                                  size="icon"
                                  title="Vacate item"
                                  variant="outline"
                                  onClick={() => setVacateTarget(i)}
                                >
                                  <UserMinus className="h-4 w-4" />
                                </Button>
                              ) : (
                                <Button
                                  aria-label={`Assign employee to ${i.itemNo}`}
                                  className="h-9 w-9 rounded-lg border-slate-200 text-slate-600 shadow-none hover:border-emerald-200 hover:bg-emerald-50 hover:text-emerald-700"
                                  size="icon"
                                  title="Assign employee"
                                  variant="outline"
                                  onClick={() => {
                                    setAssignTarget(i);
                                    setAssignEmployee("");
                                  }}
                                >
                                  <UserPlus className="h-4 w-4" />
                                </Button>
                              )}
                              <Button
                                aria-label={`Edit ${i.itemNo}`}
                                className="h-9 w-9 rounded-lg border-slate-200 text-slate-600 shadow-none hover:border-amber-200 hover:bg-amber-50 hover:text-amber-700"
                                size="icon"
                                title="Edit item"
                                variant="outline"
                                onClick={() => openEdit(i)}
                              >
                                <Pencil className="h-4 w-4" />
                              </Button>
                            </div>
                          </TableCell>
                        </TableRow>
                      );
                    })
                  )}
                </TableBody>
              </Table>
            </div>
            <div className="border-t border-slate-100 px-4 py-3 text-xs text-slate-500 sm:px-6">
              Showing {visible.length} of {items.length} items
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Add / Edit item */}
      <Dialog open={itemOpen} onOpenChange={setItemOpen}>
        <DialogContent className="max-w-lg rounded-2xl">
          <DialogHeader>
            <DialogTitle>
              {editing ? "Edit plantilla item" : "Add plantilla item"}
            </DialogTitle>
            <DialogDescription>
              Salary is taken from the Salary Schedule using the grade and step.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-3">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <Field error={errors.itemNo} label="Item no." required>
                <Input
                  placeholder="e.g. HRMO-004"
                  value={form.itemNo}
                  onChange={(e) => setForm({ ...form, itemNo: e.target.value })}
                />
              </Field>
              <Field error={errors.officeId} label="Office" required>
                <Select
                  value={form.officeId}
                  onValueChange={(v) => setForm({ ...form, officeId: v })}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Select office" />
                  </SelectTrigger>
                  <SelectContent className="z-[999] border border-slate-200 bg-white text-slate-900 shadow-xl">
                    {MOCK_OFFICES.filter((o) => o.active).map((o) => (
                      <SelectItem key={o.id} value={String(o.id)}>
                        {o.code}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </Field>
            </div>

            <Field error={errors.position} label="Position title" required>
              <Input
                placeholder="e.g. Administrative Officer I"
                value={form.position}
                onChange={(e) => setForm({ ...form, position: e.target.value })}
              />
            </Field>

            <div className="grid grid-cols-2 gap-3">
              <Field error={errors.sg} label="Salary grade" required>
                <Select
                  value={form.sg}
                  onValueChange={(v) => setForm({ ...form, sg: v })}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="SG" />
                  </SelectTrigger>
                  <SelectContent className="z-[999] max-h-64 border border-slate-200 bg-white text-slate-900 shadow-xl">
                    {SALARY_GRADES.map((g) => (
                      <SelectItem key={g} value={String(g)}>
                        SG {g}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </Field>
              <Field label="Step">
                <Select
                  value={form.step}
                  onValueChange={(v) => setForm({ ...form, step: v })}
                >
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
              </Field>
            </div>

            <div className="rounded-lg bg-slate-50 px-3 py-2 text-sm text-slate-600">
              Monthly salary:{" "}
              <span className="font-semibold text-slate-900">
                {form.sg
                  ? peso(salaryOf(Number(form.sg), Number(form.step)))
                  : "Choose a salary grade"}
              </span>
            </div>
          </div>

          <DialogFooter className="gap-2">
            <Button variant="outline" onClick={() => setItemOpen(false)}>
              Cancel
            </Button>
            <Button
              className="bg-gradient-to-r from-blue-600 to-purple-600 text-white"
              onClick={saveItem}
            >
              {editing ? "Save changes" : "Add item"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Assign employee */}
      <Dialog
        open={!!assignTarget}
        onOpenChange={(o) => {
          if (!o) setAssignTarget(null);
        }}
      >
        <DialogContent className="max-w-md rounded-2xl">
          <DialogHeader>
            <DialogTitle>Assign employee</DialogTitle>
            <DialogDescription>
              {assignTarget?.itemNo} · {assignTarget?.position}
            </DialogDescription>
          </DialogHeader>
          <Field label="Employee" required>
            <Select value={assignEmployee} onValueChange={setAssignEmployee}>
              <SelectTrigger>
                <SelectValue
                  placeholder={
                    availableEmployees.length
                      ? "Select employee"
                      : "No employees without an item"
                  }
                />
              </SelectTrigger>
              <SelectContent className="z-[999] border border-slate-200 bg-white text-slate-900 shadow-xl">
                {availableEmployees.map((e) => (
                  <SelectItem key={e.id} value={String(e.id)}>
                    {e.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </Field>
          <p className="text-xs text-slate-500">
            Only employees who do not hold an item yet are listed.
          </p>
          <DialogFooter className="gap-2">
            <Button variant="outline" onClick={() => setAssignTarget(null)}>
              Cancel
            </Button>
            <Button
              className="bg-gradient-to-r from-blue-600 to-purple-600 text-white"
              disabled={!assignEmployee}
              onClick={confirmAssign}
            >
              Assign
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Vacate */}
      <Dialog
        open={!!vacateTarget}
        onOpenChange={(o) => {
          if (!o) setVacateTarget(null);
        }}
      >
        <DialogContent className="max-w-md rounded-2xl">
          <DialogHeader>
            <DialogTitle>Vacate {vacateTarget?.itemNo}?</DialogTitle>
            <DialogDescription>
              {employeeById(vacateTarget?.incumbentId ?? null)?.name} will no
              longer hold this item. For resignations or retirements, change the
              employee&apos;s status in the masterfile as well.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="gap-2">
            <Button variant="outline" onClick={() => setVacateTarget(null)}>
              Cancel
            </Button>
            <Button variant="destructive" onClick={confirmVacate}>
              Vacate item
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
