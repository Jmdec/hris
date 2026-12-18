// File: components/admin/employee-assignment-fields.tsx
// Office, plantilla item, SG/Step (auto salary) at payroll details para sa
// masterfile form. MOCK DATA muna (lib/lgu-mock.ts at lib/plantilla-mock.ts).
"use client";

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
  MOCK_OFFICES,
  STEPS,
  SALARY_GRADES,
  buildSampleSchedule,
} from "@/lib/lgu-mock";
import { MOCK_PLANTILLA } from "@/lib/plantilla-mock";
import {
  NON_SG_EMPLOYMENT_TYPES,
  type EmployeeFormData,
} from "./employee-types";

type OnChange = (field: keyof EmployeeFormData, value: string) => void;

const SELECT_CONTENT_CLASS =
  "z-[999] max-h-60 w-[--radix-select-trigger-width] !bg-slate-900 !border-slate-700 !opacity-100 !text-white shadow-xl";
const SELECT_ITEM_CLASS = "!text-white focus:!bg-slate-700 focus:!text-white";
const LABEL_CLASS = "text-xs font-semibold text-slate-600 dark:text-slate-300";

const SCHEDULE = buildSampleSchedule(1); // sample tranche
const salaryFor = (sg: string, step: string) =>
  SCHEDULE[Number(sg)]?.[Number(step) - 1] ?? 0;
const peso = (n: number) =>
  `₱${n.toLocaleString("en-PH", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

function Labeled({
  label,
  required,
  hint,
  children,
}: {
  label: string;
  required?: boolean;
  hint?: string;
  children: React.ReactNode;
}) {
  return (
    <div className="space-y-1.5">
      <Label className={LABEL_CLASS}>
        {label}
        {required && <span className="ml-0.5 text-red-500">*</span>}
      </Label>
      {children}
      {hint && <p className="text-xs text-muted-foreground">{hint}</p>}
    </div>
  );
}

function SimpleSelect({
  value,
  onValueChange,
  options,
  placeholder,
  disabled,
  invalid,
}: {
  value: string;
  onValueChange: (v: string) => void;
  options: { value: string; label: string }[];
  placeholder?: string;
  disabled?: boolean;
  invalid?: boolean;
}) {
  return (
    <Select disabled={disabled} value={value} onValueChange={onValueChange}>
      <SelectTrigger className={invalid ? "border-red-400" : ""}>
        <SelectValue placeholder={placeholder ?? "Select..."} />
      </SelectTrigger>
      <SelectContent
        position="popper"
        sideOffset={4}
        className={SELECT_CONTENT_CLASS}
      >
        {options.map((o) => (
          <SelectItem
            key={o.value}
            value={o.value}
            className={SELECT_ITEM_CLASS}
          >
            {o.label}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}

/* ── Office (pamalit ng DepartmentSelectField) ──────────────────────────── */

export function OfficeSelectField({
  data,
  onChange,
  invalid,
}: {
  data: EmployeeFormData;
  onChange: OnChange;
  invalid?: boolean;
}) {
  // Lumang record: may department text pero walang office_id -> hanapin sa pangalan.
  const matched = MOCK_OFFICES.find((o) => o.name === data.department);
  const current = data.office_id || (matched ? String(matched.id) : "");
  const isLegacy = !current && !!data.department;

  const options = [
    ...(isLegacy
      ? [{ value: "__legacy", label: `${data.department} (not linked)` }]
      : []),
    ...MOCK_OFFICES.filter((o) => o.active || String(o.id) === current).map(
      (o) => ({
        value: String(o.id),
        label: `${o.code} — ${o.name}`,
      }),
    ),
  ];

  return (
    <Labeled label="Office / Department" required>
      <SimpleSelect
        invalid={invalid}
        options={options}
        placeholder="Select office..."
        value={current || (isLegacy ? "__legacy" : "")}
        onValueChange={(v) => {
          if (v === "__legacy") return;
          const office = MOCK_OFFICES.find((o) => String(o.id) === v);
          if (!office) return;
          onChange("office_id", v);
          // Ang `department` text ay sine-save pa rin para gumana ang
          // clearance at COE habang hindi pa nililipat sa FK.
          onChange("department", office.name);
          // Iba na ang office: hindi na tugma ang dating plantilla item.
          if (data.plantilla_item_id) onChange("plantilla_item_id", "");
        }}
      />
    </Labeled>
  );
}

/* ── Plantilla item + SG/Step + auto salary ─────────────────────────────── */

export function PlantillaPaySection({
  data,
  onChange,
  invalid,
}: {
  data: EmployeeFormData;
  onChange: OnChange;
  invalid?: (f: keyof EmployeeFormData) => boolean;
}) {
  const noSg = NON_SG_EMPLOYMENT_TYPES.includes(
    String(data.employment_type ?? ""),
  );
  const officeId = Number(data.office_id) || null;
  const currentItem = String(data.plantilla_item_id ?? "");

  // Vacant lang, kasama ang item na hawak na ng empleyadong ito.
  const itemOptions = MOCK_PLANTILLA.filter(
    (i) =>
      (!officeId || i.officeId === officeId) &&
      (i.incumbentId === null || String(i.id) === currentItem),
  ).map((i) => ({
    value: String(i.id),
    label: `${i.itemNo} — ${i.position} (SG ${i.sg})`,
  }));

  const applyPay = (sg: string, step: string) => {
    onChange("salary_grade", sg);
    onChange("step_increment", step);
    onChange("salary", sg && step ? String(salaryFor(sg, step)) : "");
  };

  if (noSg) {
    return (
      <section className="space-y-4 rounded-xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-700 dark:bg-slate-900/40">
        <div className="space-y-0.5 border-b border-slate-100 pb-3 dark:border-slate-800">
          <p className="text-sm font-bold tracking-tight text-slate-800 dark:text-slate-100">
            Pay
          </p>
          <p className="text-xs text-muted-foreground">
            {data.employment_type} has no plantilla item or salary grade. Enter
            the contract rate.
          </p>
        </div>
        <div className="max-w-xs">
          <Labeled label="Monthly rate" required>
            <Input
              className={invalid?.("salary") ? "border-red-400" : ""}
              min={0}
              step="0.01"
              type="number"
              value={data.salary ?? ""}
              onChange={(e) => onChange("salary", e.target.value)}
            />
          </Labeled>
        </div>
      </section>
    );
  }

  return (
    <section className="space-y-4 rounded-xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-700 dark:bg-slate-900/40">
      <div className="space-y-0.5 border-b border-slate-100 pb-3 dark:border-slate-800">
        <p className="text-sm font-bold tracking-tight text-slate-800 dark:text-slate-100">
          Plantilla & pay
        </p>
        <p className="text-xs text-muted-foreground">
          Pick the plantilla item to fill in position, grade and step. Salary
          comes from the Salary Schedule.
        </p>
      </div>

      <Labeled
        hint={
          !officeId
            ? "Choose an office first to see its vacant items."
            : undefined
        }
        label="Plantilla item"
      >
        <SimpleSelect
          disabled={!officeId}
          options={[
            { value: "none", label: "No plantilla item" },
            ...itemOptions,
          ]}
          placeholder={
            itemOptions.length
              ? "Select a vacant item"
              : "No vacant items in this office"
          }
          value={currentItem || ""}
          onValueChange={(v) => {
            if (v === "none") return onChange("plantilla_item_id", "");
            const item = MOCK_PLANTILLA.find((i) => String(i.id) === v);
            if (!item) return;
            onChange("plantilla_item_id", v);
            onChange("position", item.position);
            applyPay(String(item.sg), String(item.step));
          }}
        />
      </Labeled>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <Labeled label="Salary grade" required>
          <SimpleSelect
            invalid={invalid?.("salary")}
            options={SALARY_GRADES.map((g) => ({
              value: String(g),
              label: `SG ${g}`,
            }))}
            value={String(data.salary_grade ?? "")}
            onValueChange={(v) =>
              applyPay(v, String(data.step_increment || "1"))
            }
          />
        </Labeled>
        <Labeled label="Step" required>
          <SimpleSelect
            options={STEPS.map((s) => ({
              value: String(s),
              label: `Step ${s}`,
            }))}
            value={String(data.step_increment ?? "")}
            onValueChange={(v) =>
              data.salary_grade && applyPay(String(data.salary_grade), v)
            }
            disabled={!data.salary_grade}
          />
        </Labeled>
        <Labeled label="Monthly salary">
          <p className="flex h-10 items-center rounded-md border border-slate-200 bg-slate-50 px-3 text-sm font-semibold tabular-nums dark:border-slate-700 dark:bg-slate-900">
            {data.salary ? peso(Number(data.salary)) : "—"}
          </p>
        </Labeled>
      </div>
    </section>
  );
}

/* ── Payroll details (bagong tab sa Agency Records) ─────────────────────── */

const PAYROLL_GROUPS = [
  "Plantilla (Regular)",
  "Job Order",
  "Contract of Service",
  "Elective",
];
const WORK_SCHEDULES = [
  "Mon–Fri, 8:00 AM–5:00 PM",
  "Mon–Fri, 7:00 AM–4:00 PM",
  "Shifting (set by office)",
  "Flexible",
];

export function PayrollDetailsSection({
  data,
  onChange,
}: {
  data: EmployeeFormData;
  onChange: OnChange;
}) {
  return (
    <section className="space-y-4 rounded-xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-700 dark:bg-slate-900/40">
      <div className="space-y-0.5 border-b border-slate-100 pb-3 dark:border-slate-800">
        <p className="text-sm font-bold tracking-tight text-slate-800 dark:text-slate-100">
          Payroll details
        </p>
        <p className="text-xs text-muted-foreground">
          Optional. Used by payroll and timekeeping.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <Labeled label="Payroll group">
          <SimpleSelect
            options={PAYROLL_GROUPS.map((g) => ({ value: g, label: g }))}
            value={String(data.payroll_group ?? "")}
            onValueChange={(v) => onChange("payroll_group", v)}
          />
        </Labeled>
        <Labeled label="Work schedule">
          <SimpleSelect
            options={WORK_SCHEDULES.map((g) => ({ value: g, label: g }))}
            value={String(data.work_schedule ?? "")}
            onValueChange={(v) => onChange("work_schedule", v)}
          />
        </Labeled>
        <Labeled
          label="Biometric ID"
          hint="ID number in the attendance device."
        >
          <Input
            value={String(data.biometric_id ?? "")}
            onChange={(e) => onChange("biometric_id", e.target.value)}
          />
        </Labeled>
        <Labeled label="Bank">
          <Input
            placeholder="e.g. Land Bank of the Philippines"
            value={String(data.bank_name ?? "")}
            onChange={(e) => onChange("bank_name", e.target.value)}
          />
        </Labeled>
        <Labeled label="ATM / account number">
          <Input
            inputMode="numeric"
            value={String(data.bank_account_number ?? "")}
            onChange={(e) => onChange("bank_account_number", e.target.value)}
          />
        </Labeled>
      </div>
    </section>
  );
}
