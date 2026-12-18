// File: components/admin/employee-pay-items.tsx
// "Allowances & Loans" tab ng masterfile form. MOCK muna (lib/pay-components-mock.ts).
"use client";

import { Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  MOCK_PAY_COMPONENTS,
  valueText,
  type PayComponent,
} from "@/lib/pay-components-mock";
import {
  NON_GSIS_EMPLOYMENT_TYPES,
  type EmployeeFormData,
  type EmployeeLoan,
} from "./employee-types";

const peso = (n: number) =>
  `₱${n.toLocaleString("en-PH", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

const allowanceComponents = MOCK_PAY_COMPONENTS.filter(
  (c) => c.kind === "allowance",
);
const loanComponents = MOCK_PAY_COMPONENTS.filter(
  (c) => c.kind === "deduction" && c.group === "loan" && c.active,
);
const mandatory = MOCK_PAY_COMPONENTS.filter(
  (c) => c.kind === "deduction" && c.group === "mandatory" && c.active,
);

const keyOf = (c: PayComponent) => c.code.toLowerCase();

function Card({
  title,
  hint,
  children,
}: {
  title: string;
  hint?: string;
  children: React.ReactNode;
}) {
  return (
    <section className="space-y-4 rounded-xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-700 dark:bg-slate-900/40">
      <div className="space-y-0.5 border-b border-slate-100 pb-3 dark:border-slate-800">
        <p className="text-sm font-bold tracking-tight text-slate-800 dark:text-slate-100">
          {title}
        </p>
        {hint && <p className="text-xs text-muted-foreground">{hint}</p>}
      </div>
      {children}
    </section>
  );
}

export function AllowancesAndLoansSection({
  data,
  onAllowanceChange,
  onChange,
}: {
  data: EmployeeFormData;
  onAllowanceChange: (
    key: string,
    patch: Partial<{ checked: boolean; amount: string }>,
  ) => void;
  onChange: (field: keyof EmployeeFormData, value: any) => void;
}) {
  const salary = Number(data.salary) || 0;
  const noGsis = NON_GSIS_EMPLOYMENT_TYPES.includes(
    String(data.employment_type ?? ""),
  );
  const loans: EmployeeLoan[] = data.loans ?? [];

  // Ipakita ang active na allowance, at ang inactive kung may hawak pa ang empleyado.
  const shown = allowanceComponents.filter(
    (c) => c.active || data.allowances[keyOf(c)]?.checked,
  );

  const suggestAmount = (c: PayComponent) => {
    if (c.basis === "fixed" && c.value > 0) return String(c.value);
    if (c.basis === "percent" && salary > 0)
      return String(Math.round(((salary * c.value) / 100) * 100) / 100);
    return "";
  };

  const setLoan = (i: number, patch: Partial<EmployeeLoan>) =>
    onChange(
      "loans",
      loans.map((l, idx) => (idx === i ? { ...l, ...patch } : l)),
    );

  const monthlyLoans = loans.reduce((n, l) => n + (Number(l.monthly) || 0), 0);

  return (
    <div className="space-y-5">
      <Card
        hint="Optional. Check what this employee receives. The amount is suggested from the Allowances & Deductions list and can be changed."
        title="Allowances"
      >
        <div className="grid gap-3 lg:grid-cols-2">
          {shown.map((c) => {
            const key = keyOf(c);
            const state = data.allowances[key] ?? {
              checked: false,
              amount: "",
            };
            const mismatch = c.appliesTo === "plantilla" && noGsis;
            return (
              <div
                key={c.id}
                className={`rounded-lg border px-3 py-2.5 ${state.checked ? "border-blue-200 bg-blue-50/50" : "border-slate-200"}`}
              >
                <div className="flex items-center gap-3">
                  <Checkbox
                    checked={state.checked}
                    id={`allowance_${key}`}
                    onCheckedChange={(v) =>
                      onAllowanceChange(key, {
                        checked: !!v,
                        ...(v && !state.amount
                          ? { amount: suggestAmount(c) }
                          : {}),
                      })
                    }
                  />
                  <Label
                    className="min-w-0 flex-1 font-normal"
                    htmlFor={`allowance_${key}`}
                  >
                    {c.name}
                    <span className="block text-xs text-muted-foreground">
                      {valueText(c)}
                    </span>
                  </Label>
                  {state.checked && (
                    <Input
                      className="h-8 w-32"
                      min={0}
                      placeholder="Amount"
                      step="0.01"
                      type="number"
                      value={state.amount}
                      onChange={(e) =>
                        onAllowanceChange(key, { amount: e.target.value })
                      }
                    />
                  )}
                </div>
                {state.checked && mismatch && (
                  <p className="mt-1.5 pl-7 text-xs text-amber-700">
                    Usually given to plantilla employees only.{" "}
                    {data.employment_type} is not.
                  </p>
                )}
                {state.checked && c.basis === "percent" && !salary && (
                  <p className="mt-1.5 pl-7 text-xs text-amber-700">
                    Set the salary first to compute {c.value}% of basic.
                  </p>
                )}
              </div>
            );
          })}
        </div>
      </Card>

      <Card
        hint="Loans taken through payroll deduction. Payroll will deduct the monthly amount until the balance is paid."
        title="Loans"
      >
        {loans.length === 0 ? (
          <p className="rounded-lg border border-dashed border-slate-300 px-4 py-6 text-center text-sm text-slate-500">
            No loans on record.
          </p>
        ) : (
          <div className="space-y-3">
            {loans.map((l, i) => (
              <div
                key={i}
                className="grid grid-cols-1 gap-3 rounded-lg border border-slate-200 p-3 sm:grid-cols-2 lg:grid-cols-[1.4fr_1fr_1fr_1fr_auto] lg:items-end"
              >
                <div className="space-y-1.5">
                  <Label className="text-xs font-semibold text-slate-600">
                    Loan
                  </Label>
                  <Select
                    value={l.code}
                    onValueChange={(v) => setLoan(i, { code: v })}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Select loan" />
                    </SelectTrigger>
                    <SelectContent className="z-[999] border border-slate-200 bg-white text-slate-900 shadow-xl">
                      {loanComponents.map((c) => (
                        <SelectItem key={c.code} value={c.code}>
                          {c.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-1.5">
                  <Label className="text-xs font-semibold text-slate-600">
                    Monthly payment
                  </Label>
                  <Input
                    min={0}
                    step="0.01"
                    type="number"
                    value={l.monthly}
                    onChange={(e) => setLoan(i, { monthly: e.target.value })}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label className="text-xs font-semibold text-slate-600">
                    Balance
                  </Label>
                  <Input
                    min={0}
                    step="0.01"
                    type="number"
                    value={l.balance}
                    onChange={(e) => setLoan(i, { balance: e.target.value })}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label className="text-xs font-semibold text-slate-600">
                    Last deduction
                  </Label>
                  <Input
                    type="month"
                    value={l.end_month}
                    onChange={(e) => setLoan(i, { end_month: e.target.value })}
                  />
                </div>
                <Button
                  aria-label="Remove loan"
                  className="h-10 w-10 text-slate-500 hover:text-red-600"
                  size="icon"
                  type="button"
                  variant="ghost"
                  onClick={() =>
                    onChange(
                      "loans",
                      loans.filter((_, idx) => idx !== i),
                    )
                  }
                >
                  <Trash2 className="h-4 w-4" />
                </Button>
              </div>
            ))}
            <p className="text-right text-sm text-slate-600">
              Total monthly loan deductions:{" "}
              <span className="font-semibold text-slate-900">
                {peso(monthlyLoans)}
              </span>
            </p>
          </div>
        )}

        <Button
          disabled={loanComponents.length === 0}
          size="sm"
          type="button"
          variant="outline"
          onClick={() =>
            onChange("loans", [
              ...loans,
              { code: "", monthly: "", balance: "", end_month: "" },
            ])
          }
        >
          <Plus className="mr-1.5 h-4 w-4" />
          Add loan
        </Button>
      </Card>

      <Card
        title="Automatic deductions"
        hint="Payroll computes these. Nothing to enter here."
      >
        <ul className="grid gap-2 text-sm sm:grid-cols-2">
          {mandatory.map((c) => {
            const skipped = c.code === "GSIS-PS" && noGsis;
            return (
              <li
                key={c.id}
                className={`flex items-center justify-between gap-3 rounded-lg bg-slate-50 px-3 py-2 ${skipped ? "opacity-50" : ""}`}
              >
                <span className="text-slate-700">{c.name}</span>
                <span className="shrink-0 text-xs text-slate-500">
                  {skipped ? "Not applicable" : valueText(c)}
                </span>
              </li>
            );
          })}
        </ul>
      </Card>
    </div>
  );
}
