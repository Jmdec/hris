"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import toast from "react-hot-toast";
import {
  Banknote,
  ChevronLeft,
  ChevronRight,
  FileImage,
  FileSpreadsheet,
  Loader,
  Lock,
  Printer,
  Save,
  Search,
  Unlock,
  X,
} from "lucide-react";

import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { type Employee } from "@/components/admin/employee-types";
import PayrollHistory from "@/components/admin/payroll-history";
import {
  fetchContributionLinks,
  fetchPayrollEmployees,
  saveContributionLink,
} from "@/lib/api";
import {
  exportPayrollJpg,
  exportPayrollXlsx,
  type ExportColumn,
  type PayrollExportData,
} from "@/lib/payroll-export";
import { MOCK_PAY_COMPONENTS } from "@/lib/pay-components-mock";
import {
  computePayslip,
  formatPeso,
  round2,
  type Payslip,
} from "@/lib/payroll-compute";

/* ────────────────────────────────────────────────────────────────────────────
 * LGU PAYROLL RULES (DEMO)  — lahat ng computation ay nasa lib/payroll-compute.ts
 *   Basic pay      = monthly salary ng empleyado (SG / Step)
 *   Allowances     = PERA (auto sa plantilla) + mga pinili sa masterfile
 *                    (Hazard, Longevity, RATA, atbp.)
 *   Gross          = basic + allowances (+ earnings adjustment)
 *   GSIS           = 9% ng basic (employer 12%). Walang GSIS ang JO / COS.
 *   PhilHealth     = 2.5% (employer 2.5%), salary floor 10k / ceiling 100k
 *   Pag-IBIG       = 2%, naka-cap sa 10,000 fund salary (₱200)
 *   Withholding tax= BIR monthly table sa taxable income
 *   Loans          = galing sa masterfile (GSIS, Pag-IBIG, coop)
 *   Absences       = (basic / 22) x araw na absent
 *   Net pay        = gross − total deductions (+/- deduction adjustment)
 *
 *   SUBMIT         = nila-lock ang period (view only). Override ang magbubukas.
 *   (Demo: ang lock at draft ay nasa localStorage, walang backend.)
 * ──────────────────────────────────────────────────────────────────────────── */

const LGU_NAME = "Municipality of Sample"; // palitan sa demo
const DRAFT_PREFIX = "payrollDraft:";
const FINAL_PREFIX = "payrollFinal:";

type Tab = "payroll" | "payslip" | "history" | "contributions";
type View = "form" | "table";

const TABS: { key: Tab; label: string }[] = [
  { key: "payroll", label: "Payroll" },
  { key: "payslip", label: "Payslip" },
  { key: "history", label: "History" },
  { key: "contributions", label: "Government References" },
];
const VIEWS: { key: View; label: string }[] = [
  { key: "form", label: "Form" },
  { key: "table", label: "Table" },
];

const MONTHS = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
];

type RowInput = {
  daysAbsent: string;
  earningsAdjustment: string;
  deductionAdjustment: string;
};
const emptyRowInput = (): RowInput => ({
  daysAbsent: "",
  earningsAdjustment: "",
  deductionAdjustment: "",
});

// ── table columns (para sa Excel / JPG export, parehong ayos sa table) ──
const EXPORT_COLUMNS: ExportColumn[] = [
  { label: "PERIOD", group: "details", kind: "text" },
  { label: "ID NUMBER", group: "details", kind: "text" },
  { label: "NAME", group: "details", kind: "name" },
  { label: "SG-STEP", group: "details", kind: "text" },
  { label: "BASIC", group: "earnings", kind: "amount" },
  { label: "ALLOWANCES", group: "earnings", kind: "money" },
  { label: "ADJUSTMENT", group: "earnings", kind: "money" },
  { label: "GROSS INCOME", group: "earnings", kind: "amount" },
  { label: "ABSENCES", group: "deductions", kind: "money" },
  { label: "GSIS", group: "deductions", kind: "money" },
  { label: "PHILHEALTH", group: "deductions", kind: "money" },
  { label: "PAG-IBIG", group: "deductions", kind: "money" },
  { label: "TAX", group: "deductions", kind: "money" },
  { label: "LOANS", group: "deductions", kind: "money" },
  { label: "ADJUSTMENT", group: "deductions", kind: "money" },
  { label: "TOTAL DEDUCTION", group: "deductions", kind: "amount" },
  { label: "NET PAY", group: "net", kind: "amount" },
];
const EARNINGS_COLS = 4;
const DEDUCTION_COLS = 8;
const TOTAL_COLS = 4 + EARNINGS_COLS + DEDUCTION_COLS + 1 + 1;
const COL_GROSS = EXPORT_COLUMNS.findIndex((c) => c.label === "GROSS INCOME");
const COL_DED = EXPORT_COLUMNS.findIndex((c) => c.label === "TOTAL DEDUCTION");
const COL_NET = EXPORT_COLUMNS.findIndex((c) => c.label === "NET PAY");

// ── helpers ──
const num = (value: unknown): number => {
  const n = parseFloat(String(value ?? "").replace(/,/g, ""));
  return Number.isFinite(n) ? n : 0;
};

const money = (n: number, blankZero = false) =>
  blankZero && n === 0
    ? "—"
    : n.toLocaleString("en-US", {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
      });

const isActive = (e: Employee) =>
  String(e.status).trim().toLowerCase() === "active";

const getPayrollName = (e: Employee) => {
  const x = e as any;
  const given = [x.first_name, x.middle_name, x.suffix]
    .filter(Boolean)
    .join(" ");
  return [x.last_name, given].filter(Boolean).join(", ") || "—";
};

const dedAmount = (p: Payslip, code: string) =>
  p.deductions.find((d) => d.code === code)?.amount ?? 0;

const formatUpdated = (iso: string | null): string | null => {
  if (!iso) return null;
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return null;
  return d.toLocaleString("en-PH", { dateStyle: "medium", timeStyle: "short" });
};

type Row = {
  employee: Employee;
  input: RowInput;
  slip: Payslip;
  allowances: number;
  eAdj: number;
  dAdj: number;
  gross: number;
  absence: number;
  gsis: number;
  phic: number;
  hdmf: number;
  tax: number;
  loans: number;
  totalDed: number;
  net: number;
};

// ── small UI pieces ──
function Field({
  label,
  hint,
  value,
  onChange,
  locked,
  signed,
}: {
  label: string;
  hint?: string;
  value: string;
  onChange: (v: string) => void;
  locked: boolean;
  signed?: boolean;
}) {
  return (
    <label className="block">
      <span className="mb-1 flex items-center text-xs font-medium text-slate-600">
        {label}
        {hint && (
          <span className="ml-1 font-normal text-slate-400">{hint}</span>
        )}
        {locked && <Lock className="ml-1.5 h-3 w-3 text-slate-400" />}
      </span>
      <Input
        className={`h-10 text-right tabular-nums ${
          locked
            ? "cursor-not-allowed border-dashed bg-slate-50 text-slate-900 focus-visible:ring-0"
            : ""
        }`}
        inputMode="decimal"
        min={signed ? undefined : 0}
        readOnly={locked}
        step="any"
        type="number"
        value={value}
        onChange={(e) => !locked && onChange(e.target.value)}
        onClick={
          locked
            ? () =>
                toast("Locked. Use Override to edit.", {
                  id: "payroll-locked",
                  icon: "🔒",
                })
            : undefined
        }
      />
    </label>
  );
}

function ReadOnly({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2">
      <p className="text-[11px] text-slate-500">{label}</p>
      <p className="text-sm font-semibold tabular-nums text-slate-900">
        {value}
      </p>
    </div>
  );
}

function Line({
  label,
  value,
  strong,
}: {
  label: string;
  value: string;
  strong?: boolean;
}) {
  return (
    <div
      className={`flex items-center justify-between py-1 text-sm ${
        strong ? "border-t border-slate-300 pt-2 font-bold" : "text-slate-700"
      }`}
    >
      <span>{label}</span>
      <span className="tabular-nums">{value}</span>
    </div>
  );
}

function SectionTitle({ children }: { children: React.ReactNode }) {
  return (
    <h3 className="mb-3 text-sm font-semibold uppercase tracking-wide text-slate-700">
      {children}
    </h3>
  );
}

function Modal({
  title,
  onClose,
  children,
}: {
  title: string;
  onClose: () => void;
  children: React.ReactNode;
}) {
  return (
    <div className="fixed inset-0 z-[110] flex items-center justify-center bg-slate-900/40 p-4">
      <div className="w-full max-w-md overflow-hidden rounded-2xl bg-white shadow-2xl">
        <div className="flex items-center justify-between border-b border-slate-200 px-5 py-3">
          <h2 className="text-base font-semibold text-slate-900">{title}</h2>
          <button
            aria-label="Close"
            className="rounded-md p-1.5 text-slate-500 hover:bg-slate-100"
            type="button"
            onClick={onClose}
          >
            <X className="h-5 w-5" />
          </button>
        </div>
        <div className="space-y-4 p-5">{children}</div>
      </div>
    </div>
  );
}

const TH_BASE =
  "whitespace-nowrap border border-slate-300 px-2 py-2 text-center text-[10px] font-bold leading-tight text-slate-800";
const TH_NUM_W = "w-[110px] min-w-[110px]";
const TD_BASE =
  "w-[110px] min-w-[110px] border border-slate-200 px-2 py-1.5 text-right text-xs tabular-nums";

// ── Government References tab: GSIS / PhilHealth / Pag-IBIG (LGU) ──
type RefKind = "gsis" | "philhealth" | "pagibig";
type ContribLink = { url: string; updatedAt: string | null };

const REFS: { key: RefKind; label: string; code: string; notes: string[] }[] = [
  {
    key: "gsis",
    label: "GSIS",
    code: "GSIS-PS",
    notes: [
      "Life & Retirement Premium: 9% employee, 12% employer ng basic salary.",
      "Hindi kasama ang Job Order at Contract of Service.",
    ],
  },
  {
    key: "philhealth",
    label: "PhilHealth",
    code: "PHIC",
    notes: [
      "5% ng basic, hati ang employee at employer (2.5% / 2.5%).",
      "Salary floor ₱10,000, ceiling ₱100,000.",
    ],
  },
  {
    key: "pagibig",
    label: "PAG-IBIG",
    code: "HDMF",
    notes: [
      "2% employee, 2% employer ng fund salary.",
      "Naka-cap sa maximum fund salary na ₱10,000 (₱200).",
    ],
  },
];

function GovReferences({
  links,
  onSaveLink,
}: {
  links: Record<string, ContribLink>;
  onSaveLink: (kind: RefKind, url: string) => void | Promise<void>;
}) {
  const [kind, setKind] = useState<RefKind>("gsis");
  const ref = REFS.find((r) => r.key === kind)!;
  const comp = MOCK_PAY_COMPONENTS.find((c) => c.code === ref.code);
  const saved = links[kind];
  const savedUrl = saved?.url ?? "";
  const [draft, setDraft] = useState(savedUrl);

  useEffect(() => setDraft(savedUrl), [kind, savedUrl]);

  const dirty = draft.trim() !== savedUrl;
  const updated = formatUpdated(saved?.updatedAt ?? null);

  return (
    <div className="w-full min-w-0 space-y-4 px-4 py-5 sm:px-6 sm:py-8 lg:px-8">
      <Card className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="space-y-4 p-4 sm:p-5">
          <div className="inline-flex overflow-hidden rounded-lg border border-slate-200">
            {REFS.map((r) => (
              <Button
                key={r.key}
                className={`h-9 rounded-none px-4 shadow-none ${
                  kind === r.key
                    ? "bg-slate-800 text-white hover:bg-slate-900"
                    : "bg-white text-slate-700 hover:bg-slate-50"
                }`}
                type="button"
                variant="ghost"
                onClick={() => setKind(r.key)}
              >
                {r.label}
              </Button>
            ))}
          </div>

          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <ReadOnly
              label="Employee rate"
              value={comp ? `${comp.value}%` : "—"}
            />
            <ReadOnly
              label="Employer rate"
              value={
                comp?.employerShare != null ? `${comp.employerShare}%` : "—"
              }
            />
            <ReadOnly label="Remit to" value={comp?.remitTo || "—"} />
            <ReadOnly
              label="Applies to"
              value={
                comp?.appliesTo === "plantilla"
                  ? "Plantilla only"
                  : "All employees"
              }
            />
          </div>

          <ul className="list-disc space-y-1 pl-5 text-sm text-slate-600">
            {ref.notes.map((n) => (
              <li key={n}>{n}</li>
            ))}
          </ul>

          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-2">
              <Input
                aria-label="Source link"
                className="h-9 max-w-xl flex-1 text-sm"
                placeholder="Source link (optional): kung saan nakita ang rates"
                value={draft}
                onChange={(e) => setDraft(e.target.value)}
              />
              <Button
                className="h-9 bg-gradient-to-r from-blue-600 to-purple-600 text-white hover:from-blue-700 hover:to-purple-700"
                disabled={!dirty}
                type="button"
                onClick={() => onSaveLink(kind, draft)}
              >
                <Save className="mr-2 h-4 w-4" />
                Save
              </Button>
            </div>
            <p className="text-xs text-slate-500">
              {dirty ? (
                <span className="text-amber-600">
                  Unsaved changes. Click Save.
                </span>
              ) : updated ? (
                <>
                  Last updated:{" "}
                  <span className="font-medium text-slate-700">{updated}</span>
                </>
              ) : (
                "No link saved yet."
              )}
            </p>
          </div>
        </div>
      </Card>
    </div>
  );
}

/* ============================================================================
 * PAGE
 * ========================================================================== */

export default function PayrollPage() {
  const router = useRouter();
  const today = new Date();

  const searchParams = useSearchParams();
  const tab: Tab =
    TABS.find((t) => t.key === searchParams.get("tab"))?.key ?? "payroll";
  const setTab = (t: Tab) =>
    router.replace(
      t === "payroll" ? "/admin/payroll" : `/admin/payroll?tab=${t}`,
    );

  const [view, setView] = useState<View>("form");
  const [month, setMonth] = useState(today.getMonth() + 1);
  const [year, setYear] = useState(today.getFullYear());

  const [employees, setEmployees] = useState<Employee[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [checkedIds, setCheckedIds] = useState<number[]>([]);

  // Inputs per period: { "2026-12:<employeeId>": RowInput }
  const [inputs, setInputs] = useState<Record<string, RowInput>>({});
  const [locked, setLocked] = useState(false);
  const [draftAt, setDraftAt] = useState<string | null>(null);
  const [draftSnapshot, setDraftSnapshot] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const [overrideOpen, setOverrideOpen] = useState(false);
  const [overrideReason, setOverrideReason] = useState("");

  const [links, setLinks] = useState<Record<string, ContribLink>>({});

  const period = `${year}-${String(month).padStart(2, "0")}`;
  const periodLabel = `${MONTHS[month - 1]} ${year}`;
  const requestIdRef = useRef(0);

  // ── auth + fetch ──
  useEffect(() => {
    if (!localStorage.getItem("adminSessionActive"))
      router.push("/admin/login");
  }, [router]);

  useEffect(() => {
    const requestId = ++requestIdRef.current;
    (async () => {
      try {
        const list = await fetchPayrollEmployees<Employee>();
        if (requestId !== requestIdRef.current) return;
        setEmployees(list);
      } catch (error) {
        if (requestId !== requestIdRef.current) return;
        toast.error(
          error instanceof Error
            ? error.message
            : "Failed to load employee records",
        );
        setEmployees([]);
      } finally {
        if (requestId === requestIdRef.current) setLoading(false);
      }
    })();
  }, []);

  useEffect(() => {
    (async () => {
      try {
        const data = await fetchContributionLinks();
        const next: Record<string, ContribLink> = {};
        for (const [k, v] of Object.entries(data)) {
          next[k] = { url: v.url ?? "", updatedAt: v.updated_at ?? null };
        }
        setLinks(next);
      } catch {
        // optional na feature sa demo
      }
    })();
  }, []);

  const saveLink = async (kind: RefKind, url: string) => {
    try {
      const saved = await saveContributionLink(kind as any, url.trim());
      setLinks((prev) => ({
        ...prev,
        [kind]: { url: saved.url ?? "", updatedAt: saved.updated_at ?? null },
      }));
      toast.success("Source link saved.");
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Failed to save source link",
      );
    }
  };

  // ── load lock + draft ng napiling period ──
  const periodInputs = useMemo(() => {
    const prefix = `${period}:`;
    const out: Record<string, RowInput> = {};
    for (const [k, v] of Object.entries(inputs))
      if (k.startsWith(prefix)) out[k] = v;
    return out;
  }, [inputs, period]);

  const stable = (o: Record<string, RowInput>) =>
    JSON.stringify(
      Object.keys(o)
        .sort()
        .map((k) => [k, o[k]]),
    );

  useEffect(() => {
    try {
      setLocked(Boolean(localStorage.getItem(`${FINAL_PREFIX}${period}`)));
      const raw = localStorage.getItem(`${DRAFT_PREFIX}${period}`);
      if (!raw) {
        setDraftAt(null);
        setDraftSnapshot("");
        return;
      }
      const draft = JSON.parse(raw);
      setInputs((prev) => ({ ...draft.inputs, ...prev }));
      setDraftAt(draft.savedAt);
      setDraftSnapshot(stable(draft.inputs));
    } catch {
      setDraftAt(null);
      setDraftSnapshot("");
    }
  }, [period]);

  const draftDirty =
    !locked &&
    Object.keys(periodInputs).length > 0 &&
    stable(periodInputs) !== draftSnapshot;

  const handleSaveDraft = () => {
    if (locked) return;
    try {
      const savedAt = new Date().toISOString();
      localStorage.setItem(
        `${DRAFT_PREFIX}${period}`,
        JSON.stringify({ savedAt, inputs: periodInputs }),
      );
      setDraftAt(savedAt);
      setDraftSnapshot(stable(periodInputs));
      toast.success(`Draft ${periodLabel} saved.`);
    } catch {
      toast.error("Could not save the draft.");
    }
  };

  const getInput = (id: number): RowInput =>
    inputs[`${period}:${id}`] ?? emptyRowInput();

  const setField = <K extends keyof RowInput>(
    id: number,
    field: K,
    value: RowInput[K],
  ) => {
    if (locked) return;
    const key = `${period}:${id}`;
    setInputs((prev) => ({
      ...prev,
      [key]: { ...(prev[key] ?? emptyRowInput()), [field]: value },
    }));
  };

  // ── rows ──
  const rows = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return employees
      .filter(
        (e) =>
          isActive(e) && !(e as any).is_separated && !(e as any).deleted_at,
      )
      .filter(
        (e) =>
          !q ||
          getPayrollName(e).toLowerCase().includes(q) ||
          String(e.id_number ?? "")
            .toLowerCase()
            .includes(q),
      )
      .slice()
      .sort((a, b) =>
        String(a.id_number ?? "").localeCompare(
          String(b.id_number ?? ""),
          undefined,
          {
            numeric: true,
            sensitivity: "base",
          },
        ),
      );
  }, [employees, searchQuery]);

  const computed: Row[] = rows.map((employee) => {
    const input = getInput(employee.id);
    const slip = computePayslip(employee, {
      period,
      daysAbsent: num(input.daysAbsent),
    });
    const eAdj = num(input.earningsAdjustment);
    const dAdj = num(input.deductionAdjustment);
    const absence = dedAmount(slip, "ABSENT");
    const gsis = dedAmount(slip, "GSIS-PS");
    const phic = dedAmount(slip, "PHIC");
    const hdmf = dedAmount(slip, "HDMF");
    const tax = slip.withholdingTax;
    const loans = round2(
      slip.totalDeductions - absence - gsis - phic - hdmf - tax,
    );
    const gross = round2(slip.grossPay + eAdj);
    const totalDed = round2(slip.totalDeductions + dAdj);
    return {
      employee,
      input,
      slip,
      allowances: round2(slip.grossPay - slip.basic),
      eAdj,
      dAdj,
      gross,
      absence,
      gsis,
      phic,
      hdmf,
      tax,
      loans,
      totalDed,
      net: round2(gross - totalDed),
    };
  });

  const sumOf = (list: Row[]) =>
    list.reduce(
      (a, r) => ({
        gross: a.gross + r.gross,
        ded: a.ded + r.totalDed,
        net: a.net + r.net,
      }),
      { gross: 0, ded: 0, net: 0 },
    );
  const totals = sumOf(computed);
  const selectedRows = computed.filter((r) =>
    checkedIds.includes(r.employee.id),
  );
  const selectedTotals = sumOf(selectedRows);
  const allChecked =
    computed.length > 0 && selectedRows.length === computed.length;

  const toggleChecked = (id: number) =>
    setCheckedIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id],
    );
  const toggleAllChecked = () =>
    setCheckedIds((prev) => {
      const visible = computed.map((r) => r.employee.id);
      if (visible.every((id) => prev.includes(id)))
        return prev.filter((id) => !visible.includes(id));
      return Array.from(new Set([...prev, ...visible]));
    });

  const missingRates = rows.filter((e) => num(e.salary) === 0).length;

  const selectedIndex = Math.max(
    0,
    computed.findIndex((r) => r.employee.id === selectedId),
  );
  const current = computed[selectedIndex];
  const goTo = (i: number) => {
    const t = computed[i];
    if (t) setSelectedId(t.employee.id);
  };

  // ── submit (lock) / override ──
  const handleSubmit = () => {
    if (locked || computed.length === 0) return;
    if (
      !window.confirm(
        `Submit payroll ${periodLabel}? It will be locked and payslips will be ready.`,
      )
    )
      return;

    setSubmitting(true);
    try {
      localStorage.setItem(
        `${FINAL_PREFIX}${period}`,
        JSON.stringify({ at: new Date().toISOString(), inputs: periodInputs }),
      );
      localStorage.removeItem(`${DRAFT_PREFIX}${period}`);
      setDraftAt(null);
      setDraftSnapshot("");
      setLocked(true);
      toast.success(`Payroll ${periodLabel} submitted.`);
      setTab("payslip");
    } finally {
      setSubmitting(false);
    }
  };

  const closeOverride = () => {
    setOverrideOpen(false);
    setOverrideReason("");
  };

  const submitOverride = () => {
    if (overrideReason.trim().length < 3) {
      toast.error("Enter the reason for the edit.");
      return;
    }
    localStorage.removeItem(`${FINAL_PREFIX}${period}`);
    setLocked(false);
    closeOverride();
    toast.success(`Payroll ${periodLabel} unlocked. You can edit now.`);
  };

  // ── export ──
  const buildExportData = (): PayrollExportData => ({
    title: `Payroll ${periodLabel} (${selectedRows.length} selected)`,
    fileName: `Payroll_${MONTHS[month - 1]}-${year}`,
    columns: EXPORT_COLUMNS,
    rows: selectedRows.map((r) => [
      period,
      String(r.employee.id_number ?? ""),
      getPayrollName(r.employee),
      r.slip.salaryGrade ? `${r.slip.salaryGrade}-${r.slip.step ?? 1}` : "—",
      r.slip.basic,
      r.allowances,
      r.eAdj,
      r.gross,
      r.absence,
      r.gsis,
      r.phic,
      r.hdmf,
      r.tax,
      r.loans,
      r.dAdj,
      r.totalDed,
      r.net,
    ]),
    totals: {
      [COL_GROSS]: selectedTotals.gross,
      [COL_DED]: selectedTotals.ded,
      [COL_NET]: selectedTotals.net,
    },
  });

  const handleExport = (type: "xlsx" | "jpg") => {
    if (selectedRows.length === 0) {
      toast.error("Tick at least one employee (checkbox) to export.");
      return;
    }
    try {
      const data = buildExportData();
      if (type === "xlsx") exportPayrollXlsx(data);
      else exportPayrollJpg(data);
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Failed to export the table",
      );
    }
  };

  const yearOptions = [year - 1, year, year + 1];

  return (
    <div className="min-h-full bg-gradient-to-br from-slate-50 via-blue-50/30 to-purple-50/20">
      {/* print: payslip lang ang ipi-print */}
      <style>{`
        @media print {
          body * { visibility: hidden; }
          #payslip-print, #payslip-print * { visibility: visible; }
          #payslip-print { position: absolute; left: 0; top: 0; width: 100%; border: none; box-shadow: none; }
        }
      `}</style>

      {/* ── Header ── */}
      <div className="bg-gradient-to-r from-blue-600 to-purple-600 shadow-lg">
        <div className="mx-auto w-full px-4 py-6 sm:px-6 sm:py-8 lg:px-8">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-white/15 ring-1 ring-white/20 sm:h-12 sm:w-12">
              <Banknote className="h-6 w-6 text-white sm:h-7 sm:w-7" />
            </div>
            <div className="min-w-0">
              <h1 className="text-2xl font-bold tracking-tight text-white sm:text-3xl lg:text-4xl">
                Payroll
              </h1>
              <p className="mt-1 text-sm text-blue-100">{periodLabel}</p>
            </div>
          </div>

          {!loading && tab === "payroll" && (
            <div className="mt-5 flex flex-wrap items-center gap-x-4 gap-y-2 text-sm text-blue-100">
              <span>
                <span className="font-semibold text-white">{rows.length}</span>{" "}
                active employees
              </span>
              <span className="hidden h-4 w-px bg-white/30 sm:block" />
              <span>
                Gross{" "}
                <span className="font-semibold text-white">
                  ₱{money(totals.gross)}
                </span>
              </span>
              <span className="hidden h-4 w-px bg-white/30 sm:block" />
              <span>
                Net{" "}
                <span className="font-semibold text-white">
                  ₱{money(totals.net)}
                </span>
              </span>
            </div>
          )}
        </div>
      </div>

      {/* ── Tabs ── */}
      <div className="border-b border-slate-200 bg-white px-4 sm:px-6 lg:px-8">
        <div className="flex gap-1">
          {TABS.map((t) => (
            <button
              key={t.key}
              className={`-mb-px border-b-2 px-4 py-3 text-sm font-medium transition-colors ${
                tab === t.key
                  ? "border-blue-600 text-blue-600"
                  : "border-transparent text-slate-500 hover:text-slate-800"
              }`}
              type="button"
              onClick={() => setTab(t.key)}
            >
              {t.label}
            </button>
          ))}
        </div>
      </div>

      {tab === "payroll" || tab === "payslip" ? (
        <div className="w-full min-w-0 space-y-5 px-4 py-5 sm:px-6 sm:py-8 lg:px-8">
          {/* ── Period controls ── */}
          <Card className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
            <div className="space-y-3 p-4 sm:p-5">
              <div className="flex flex-wrap items-end gap-3">
                <Select
                  value={String(month)}
                  onValueChange={(v) => setMonth(Number(v))}
                >
                  <SelectTrigger className="h-10 w-[130px]">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent
                    className="z-[999] border border-slate-200 bg-white text-slate-900 shadow-xl"
                    position="popper"
                  >
                    {MONTHS.map((m, i) => (
                      <SelectItem key={m} value={String(i + 1)}>
                        {m}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>

                <Select
                  value={String(year)}
                  onValueChange={(v) => setYear(Number(v))}
                >
                  <SelectTrigger className="h-10 w-[90px]">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent
                    className="z-[999] border border-slate-200 bg-white text-slate-900 shadow-xl"
                    position="popper"
                  >
                    {yearOptions.map((y) => (
                      <SelectItem key={y} value={String(y)}>
                        {y}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>

                {tab === "payroll" && (
                  <div className="inline-flex overflow-hidden rounded-lg border border-slate-200">
                    {VIEWS.map((v) => (
                      <Button
                        key={v.key}
                        className={`h-10 rounded-none px-4 shadow-none ${
                          view === v.key
                            ? "bg-slate-800 text-white hover:bg-slate-900"
                            : "bg-white text-slate-700 hover:bg-slate-50"
                        }`}
                        type="button"
                        variant="ghost"
                        onClick={() => setView(v.key)}
                      >
                        {v.label}
                      </Button>
                    ))}
                  </div>
                )}

                {/* Submit / override */}
                {tab === "payroll" &&
                  (locked ? (
                    <div className="ml-auto flex flex-wrap items-center gap-2">
                      <span className="inline-flex h-10 items-center gap-1.5 rounded-lg bg-green-50 px-3 text-sm font-medium text-green-700 ring-1 ring-green-200">
                        <Lock className="h-4 w-4" />
                        Final saved
                      </span>
                      <Button
                        className="h-10"
                        type="button"
                        variant="outline"
                        onClick={() => setOverrideOpen(true)}
                      >
                        <Unlock className="mr-2 h-4 w-4" />
                        Override
                      </Button>
                    </div>
                  ) : (
                    <div className="ml-auto flex flex-wrap items-center gap-2">
                      <span className="text-xs text-slate-500">
                        {draftDirty ? (
                          <span className="text-amber-600">
                            Unsaved changes
                          </span>
                        ) : draftAt ? (
                          <>Draft saved {formatUpdated(draftAt)}</>
                        ) : null}
                      </span>

                      <Button
                        className="h-10"
                        disabled={!draftDirty || submitting}
                        type="button"
                        variant="outline"
                        onClick={handleSaveDraft}
                      >
                        <Save className="mr-2 h-4 w-4" />
                        Save
                      </Button>

                      <Button
                        className="h-10 bg-gradient-to-r from-blue-600 to-purple-600 text-white hover:from-blue-700 hover:to-purple-700"
                        disabled={submitting || loading || rows.length === 0}
                        type="button"
                        onClick={handleSubmit}
                      >
                        {submitting ? (
                          <Loader className="mr-2 h-4 w-4 animate-spin" />
                        ) : (
                          <Lock className="mr-2 h-4 w-4" />
                        )}
                        {submitting ? "Submitting..." : "Submit"}
                      </Button>
                    </div>
                  ))}
              </div>

              {missingRates > 0 && (
                <p className="text-xs text-red-600">
                  {missingRates} active employee{missingRates === 1 ? "" : "s"}{" "}
                  have no monthly rate in the masterfile — their pay will show
                  as 0.00.
                </p>
              )}
            </div>
          </Card>

          {/* ── Locked banner ── */}
          {locked && (
            <div className="flex items-center gap-3 rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-amber-100">
                <Lock className="h-5 w-5 text-amber-700" />
              </div>
              <div className="min-w-0">
                <p className="text-sm font-semibold text-amber-900">
                  Payroll {periodLabel} is final saved
                </p>
                <p className="text-xs text-amber-800">
                  View only. Click Override to edit.
                </p>
              </div>
            </div>
          )}

          {tab === "payslip" ? (
            /* ───────── PAYSLIP ───────── */
            <Card className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
              {!locked ? (
                <p className="p-8 text-center text-sm text-slate-500">
                  Payslips are available once payroll {periodLabel} is final
                  saved.
                </p>
              ) : (
                (() => {
                  const sel =
                    computed.find((r) => r.employee.id === selectedId) ??
                    computed[0];
                  const s = sel?.slip;
                  return (
                    <div className="grid min-h-[300px] grid-cols-1 md:grid-cols-[320px_1fr]">
                      <ul className="max-h-[70vh] divide-y divide-slate-100 overflow-y-auto border-b border-slate-200 md:border-b-0 md:border-r">
                        {computed.map((r) => (
                          <li key={r.employee.id}>
                            <button
                              className={`flex w-full items-center justify-between gap-2 px-4 py-2.5 text-left ${
                                sel?.employee.id === r.employee.id
                                  ? "bg-blue-50"
                                  : "hover:bg-slate-50"
                              }`}
                              type="button"
                              onClick={() => setSelectedId(r.employee.id)}
                            >
                              <div className="min-w-0">
                                <p className="truncate text-sm font-medium text-slate-900">
                                  {getPayrollName(r.employee)}
                                </p>
                                <p className="text-xs text-slate-500">
                                  {r.employee.id_number} · Net ₱{money(r.net)}
                                </p>
                              </div>
                            </button>
                          </li>
                        ))}
                      </ul>

                      <div className="space-y-3 overflow-auto bg-slate-50 p-4">
                        {sel && s ? (
                          <>
                            <div className="flex justify-end">
                              <Button
                                type="button"
                                variant="outline"
                                onClick={() => window.print()}
                              >
                                <Printer className="mr-2 h-4 w-4" /> Print
                              </Button>
                            </div>

                            <div
                              id="payslip-print"
                              className="mx-auto max-w-3xl rounded-xl border border-slate-300 bg-white p-6 text-slate-900 shadow-sm"
                            >
                              <div className="border-b border-slate-300 pb-3 text-center">
                                <p className="text-xs">
                                  Republic of the Philippines
                                </p>
                                <p className="text-sm font-bold uppercase">
                                  {LGU_NAME}
                                </p>
                                <p className="mt-1 text-base font-bold tracking-wide">
                                  PAYSLIP
                                </p>
                                <p className="text-xs text-slate-600">
                                  For the month of {periodLabel}
                                </p>
                              </div>

                              <div className="grid grid-cols-2 gap-x-6 gap-y-1 py-3 text-xs">
                                <p>
                                  <span className="text-slate-500">Name:</span>{" "}
                                  <b>{s.fullName}</b>
                                </p>
                                <p>
                                  <span className="text-slate-500">
                                    ID No.:
                                  </span>{" "}
                                  {s.idNumber}
                                </p>
                                <p>
                                  <span className="text-slate-500">
                                    Position:
                                  </span>{" "}
                                  {s.position}
                                </p>
                                <p>
                                  <span className="text-slate-500">
                                    Employment:
                                  </span>{" "}
                                  {s.employmentType}
                                </p>
                                <p>
                                  <span className="text-slate-500">
                                    Office:
                                  </span>{" "}
                                  {s.department}
                                </p>
                                <p>
                                  <span className="text-slate-500">
                                    SG / Step:
                                  </span>{" "}
                                  {s.salaryGrade
                                    ? `${s.salaryGrade} / ${s.step ?? 1}`
                                    : "—"}
                                </p>
                              </div>

                              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                                <div>
                                  <p className="mb-1 bg-green-100 px-2 py-1 text-xs font-bold">
                                    EARNINGS
                                  </p>
                                  {s.earnings.map((l) => (
                                    <div
                                      key={l.code}
                                      className="flex justify-between px-2 py-0.5 text-xs"
                                    >
                                      <span>
                                        {l.name}
                                        {l.note && (
                                          <span className="ml-1 text-[10px] text-slate-400">
                                            ({l.note})
                                          </span>
                                        )}
                                      </span>
                                      <span className="tabular-nums">
                                        {money(l.amount)}
                                      </span>
                                    </div>
                                  ))}
                                  {sel.eAdj !== 0 && (
                                    <div className="flex justify-between px-2 py-0.5 text-xs">
                                      <span>Adjustment</span>
                                      <span className="tabular-nums">
                                        {money(sel.eAdj)}
                                      </span>
                                    </div>
                                  )}
                                  <div className="mt-1 flex justify-between border-t border-slate-300 px-2 py-1 text-xs font-bold">
                                    <span>Gross Pay</span>
                                    <span className="tabular-nums">
                                      {money(sel.gross)}
                                    </span>
                                  </div>
                                </div>

                                <div>
                                  <p className="mb-1 bg-rose-100 px-2 py-1 text-xs font-bold">
                                    DEDUCTIONS
                                  </p>
                                  {s.deductions.map((l) => (
                                    <div
                                      key={l.code}
                                      className="flex justify-between px-2 py-0.5 text-xs"
                                    >
                                      <span>
                                        {l.name}
                                        {l.note && (
                                          <span className="ml-1 text-[10px] text-slate-400">
                                            ({l.note})
                                          </span>
                                        )}
                                      </span>
                                      <span className="tabular-nums">
                                        {money(l.amount)}
                                      </span>
                                    </div>
                                  ))}
                                  {sel.dAdj !== 0 && (
                                    <div className="flex justify-between px-2 py-0.5 text-xs">
                                      <span>Adjustment</span>
                                      <span className="tabular-nums">
                                        {money(sel.dAdj)}
                                      </span>
                                    </div>
                                  )}
                                  <div className="mt-1 flex justify-between border-t border-slate-300 px-2 py-1 text-xs font-bold">
                                    <span>Total Deductions</span>
                                    <span className="tabular-nums">
                                      {money(sel.totalDed)}
                                    </span>
                                  </div>
                                </div>
                              </div>

                              <div className="mt-4 flex items-center justify-between rounded-lg bg-slate-900 px-4 py-3 text-white">
                                <span className="text-sm font-semibold">
                                  NET PAY
                                </span>
                                <span className="text-xl font-bold tabular-nums">
                                  {formatPeso(sel.net)}
                                </span>
                              </div>

                              <p className="mt-3 text-[10px] text-slate-500">
                                Employer share: GSIS{" "}
                                {formatPeso(s.employerShare.gsis)} · PhilHealth{" "}
                                {formatPeso(s.employerShare.philhealth)} ·
                                Pag-IBIG {formatPeso(s.employerShare.pagibig)}
                              </p>

                              <div className="mt-8 grid grid-cols-2 gap-8 text-center text-[10px]">
                                <div className="border-t border-slate-400 pt-1">
                                  Employee Signature
                                </div>
                                <div className="border-t border-slate-400 pt-1">
                                  Municipal Accountant / HRMO
                                </div>
                              </div>
                            </div>
                          </>
                        ) : (
                          <p className="py-10 text-center text-sm text-slate-500">
                            No payslip to show.
                          </p>
                        )}
                      </div>
                    </div>
                  );
                })()
              )}
            </Card>
          ) : view === "table" ? (
            /* ───────── TABLE VIEW ───────── */
            <Card className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
              <div className="flex flex-wrap items-center gap-3 border-b border-slate-100 p-4 sm:p-5">
                <div className="relative min-w-[240px] max-w-md flex-1">
                  <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
                  <Input
                    aria-label="Search employees"
                    className="pl-9"
                    placeholder="Search by name or ID number"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                  />
                </div>

                <div className="ml-auto flex flex-wrap items-center gap-2">
                  <span className="text-xs text-slate-500">
                    <span className="font-semibold text-slate-900">
                      {selectedRows.length}
                    </span>{" "}
                    Employees
                  </span>
                  <Button
                    className="h-10"
                    disabled={loading || selectedRows.length === 0}
                    type="button"
                    variant="outline"
                    onClick={() => handleExport("xlsx")}
                  >
                    <FileSpreadsheet className="mr-2 h-4 w-4" />
                    Excel
                  </Button>
                  <Button
                    className="h-10"
                    disabled={loading || selectedRows.length === 0}
                    type="button"
                    variant="outline"
                    onClick={() => handleExport("jpg")}
                  >
                    <FileImage className="mr-2 h-4 w-4" />
                    JPG
                  </Button>
                </div>
              </div>

              <CardContent className="p-0">
                <div className="max-h-[70vh] w-full overflow-auto">
                  <table className="w-max border-collapse text-slate-800">
                    <thead className="sticky top-0 z-20">
                      <tr>
                        <th className={`${TH_BASE} bg-amber-200`} colSpan={4}>
                          EMPLOYEE DETAILS
                        </th>
                        <th
                          className={`${TH_BASE} bg-green-200`}
                          colSpan={EARNINGS_COLS}
                        >
                          EARNINGS
                        </th>
                        <th
                          className={`${TH_BASE} bg-rose-200`}
                          colSpan={DEDUCTION_COLS}
                        >
                          DEDUCTIONS
                        </th>
                        <th className={`${TH_BASE} bg-cyan-100`}>NET PAY</th>
                        <th
                          className={`${TH_BASE} w-[70px] min-w-[70px] bg-slate-200`}
                          rowSpan={2}
                        >
                          <div className="flex flex-col items-center gap-1">
                            <input
                              aria-label="Select all"
                              checked={allChecked}
                              className="h-4 w-4 cursor-pointer accent-blue-600"
                              disabled={computed.length === 0}
                              type="checkbox"
                              onChange={toggleAllChecked}
                            />
                            <span>SELECT</span>
                          </div>
                        </th>
                      </tr>
                      <tr>
                        {["PERIOD", "ID NUMBER", "NAME", "SG-STEP"].map((h) => (
                          <th key={h} className={`${TH_BASE} bg-slate-200`}>
                            {h}
                          </th>
                        ))}
                        {[
                          "BASIC",
                          "ALLOWANCES",
                          "ADJUSTMENT",
                          "GROSS INCOME",
                        ].map((h) => (
                          <th
                            key={h}
                            className={`${TH_BASE} ${TH_NUM_W} bg-green-100`}
                          >
                            {h}
                          </th>
                        ))}
                        {[
                          "ABSENCES",
                          "GSIS",
                          "PHILHEALTH",
                          "PAG-IBIG",
                          "TAX",
                          "LOANS",
                          "ADJUSTMENT",
                          "TOTAL DEDUCTION",
                        ].map((h) => (
                          <th
                            key={h}
                            className={`${TH_BASE} ${TH_NUM_W} bg-rose-100`}
                          >
                            {h}
                          </th>
                        ))}
                        <th className={`${TH_BASE} ${TH_NUM_W} bg-cyan-50`}>
                          NET PAY
                        </th>
                      </tr>
                    </thead>

                    <tbody>
                      {loading ? (
                        <tr>
                          <td
                            className="h-48 text-center text-xs text-slate-500"
                            colSpan={TOTAL_COLS}
                          >
                            <span className="inline-flex items-center gap-2">
                              <Loader className="h-4 w-4 animate-spin" />
                              Loading employees...
                            </span>
                          </td>
                        </tr>
                      ) : computed.length === 0 ? (
                        <tr>
                          <td
                            className="h-48 text-center text-xs text-slate-500"
                            colSpan={TOTAL_COLS}
                          >
                            No active employees match your search.
                          </td>
                        </tr>
                      ) : (
                        computed.map((r) => {
                          const id = r.employee.id;
                          const checked = checkedIds.includes(id);
                          return (
                            <tr
                              key={id}
                              className={
                                checked
                                  ? "bg-blue-50/70"
                                  : "hover:bg-blue-50/40"
                              }
                            >
                              <td className="whitespace-nowrap border border-slate-200 bg-slate-50 px-3 py-1.5 text-center text-xs">
                                {period}
                              </td>
                              <td className="whitespace-nowrap border border-slate-200 bg-slate-50 px-3 py-1.5 text-center font-mono text-xs">
                                {r.employee.id_number}
                              </td>
                              <td className="whitespace-nowrap border border-slate-200 bg-yellow-100 px-3 py-1.5 text-left text-xs font-medium">
                                {getPayrollName(r.employee)}
                              </td>
                              <td className="whitespace-nowrap border border-slate-200 px-3 py-1.5 text-center text-xs">
                                {r.slip.salaryGrade
                                  ? `${r.slip.salaryGrade}-${r.slip.step ?? 1}`
                                  : "—"}
                              </td>

                              <td className={`${TD_BASE} bg-slate-50`}>
                                {money(r.slip.basic)}
                              </td>
                              <td className={`${TD_BASE} bg-slate-50`}>
                                {money(r.allowances, true)}
                              </td>
                              <td className={`${TD_BASE} bg-white`}>
                                {money(r.eAdj, true)}
                              </td>
                              <td
                                className={`${TD_BASE} bg-green-50 font-bold`}
                              >
                                {money(r.gross)}
                              </td>

                              <td className={`${TD_BASE} bg-slate-50`}>
                                {money(r.absence, true)}
                              </td>
                              <td className={`${TD_BASE} bg-slate-50`}>
                                {money(r.gsis, true)}
                              </td>
                              <td className={`${TD_BASE} bg-slate-50`}>
                                {money(r.phic, true)}
                              </td>
                              <td className={`${TD_BASE} bg-slate-50`}>
                                {money(r.hdmf, true)}
                              </td>
                              <td className={`${TD_BASE} bg-slate-50`}>
                                {money(r.tax, true)}
                              </td>
                              <td className={`${TD_BASE} bg-slate-50`}>
                                {money(r.loans, true)}
                              </td>
                              <td className={`${TD_BASE} bg-white`}>
                                {money(r.dAdj, true)}
                              </td>
                              <td className={`${TD_BASE} bg-rose-50 font-bold`}>
                                {money(r.totalDed)}
                              </td>

                              <td className={`${TD_BASE} bg-cyan-50 font-bold`}>
                                {money(r.net)}
                              </td>

                              <td className="w-[70px] min-w-[70px] border border-slate-200 bg-white px-2 py-1.5 text-center">
                                <input
                                  aria-label={`Select ${getPayrollName(r.employee)}`}
                                  checked={checked}
                                  className="h-4 w-4 cursor-pointer accent-blue-600"
                                  type="checkbox"
                                  onChange={() => toggleChecked(id)}
                                />
                              </td>
                            </tr>
                          );
                        })
                      )}
                    </tbody>

                    {!loading && computed.length > 0 && (
                      <tfoot className="sticky bottom-0 z-20">
                        {selectedRows.length > 0 && (
                          <tr className="bg-blue-100 text-xs font-bold">
                            <td
                              className="border border-slate-300 px-3 py-2 text-right"
                              colSpan={4 + EARNINGS_COLS - 1}
                            >
                              SELECTED TOTAL ({selectedRows.length})
                            </td>
                            <td className="border border-slate-300 px-2 py-2 text-right tabular-nums">
                              {money(selectedTotals.gross)}
                            </td>
                            <td
                              className="border border-slate-300 px-3 py-2"
                              colSpan={DEDUCTION_COLS - 1}
                            />
                            <td className="border border-slate-300 px-2 py-2 text-right tabular-nums">
                              {money(selectedTotals.ded)}
                            </td>
                            <td className="border border-slate-300 bg-cyan-100 px-2 py-2 text-right tabular-nums">
                              {money(selectedTotals.net)}
                            </td>
                            <td className="border border-slate-300 px-2 py-2" />
                          </tr>
                        )}
                        <tr className="bg-slate-100 text-xs font-bold">
                          <td
                            className="border border-slate-300 px-3 py-2 text-right"
                            colSpan={4 + EARNINGS_COLS - 1}
                          >
                            TOTAL
                          </td>
                          <td className="border border-slate-300 px-2 py-2 text-right tabular-nums">
                            {money(totals.gross)}
                          </td>
                          <td
                            className="border border-slate-300 px-3 py-2"
                            colSpan={DEDUCTION_COLS - 1}
                          />
                          <td className="border border-slate-300 px-2 py-2 text-right tabular-nums">
                            {money(totals.ded)}
                          </td>
                          <td className="border border-slate-300 bg-cyan-100 px-2 py-2 text-right tabular-nums">
                            {money(totals.net)}
                          </td>
                          <td className="border border-slate-300 px-2 py-2" />
                        </tr>
                      </tfoot>
                    )}
                  </table>
                </div>
              </CardContent>
            </Card>
          ) : (
            /* ───────── FORM VIEW ───────── */
            <div className="grid grid-cols-1 gap-5 lg:grid-cols-[320px_minmax(0,1fr)]">
              {/* Employee list */}
              <Card className="flex max-h-[80vh] flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
                <div className="border-b border-slate-100 p-3">
                  <div className="relative">
                    <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
                    <Input
                      aria-label="Search employees"
                      className="pl-9"
                      placeholder="Search by name or ID number"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                    />
                  </div>
                </div>

                <ul className="min-h-0 flex-1 divide-y divide-slate-100 overflow-y-auto">
                  {loading ? (
                    <li className="flex h-40 items-center justify-center text-sm text-slate-500">
                      <Loader className="mr-2 h-4 w-4 animate-spin" />
                      Loading employees...
                    </li>
                  ) : computed.length === 0 ? (
                    <li className="flex h-40 items-center justify-center px-4 text-center text-sm text-slate-500">
                      No active employees match your search.
                    </li>
                  ) : (
                    computed.map((r, i) => {
                      const edited = Boolean(
                        r.input.daysAbsent ||
                          r.input.earningsAdjustment ||
                          r.input.deductionAdjustment,
                      );
                      return (
                        <li key={r.employee.id}>
                          <button
                            className={`flex w-full items-center justify-between gap-2 px-4 py-2.5 text-left transition-colors ${
                              i === selectedIndex
                                ? "bg-blue-50"
                                : "hover:bg-slate-50"
                            }`}
                            type="button"
                            onClick={() => setSelectedId(r.employee.id)}
                          >
                            <div className="min-w-0">
                              <p className="truncate text-sm font-medium text-slate-900">
                                {getPayrollName(r.employee)}
                              </p>
                              <p className="font-mono text-xs text-slate-500">
                                {r.employee.id_number}
                              </p>
                            </div>
                            <div className="shrink-0 text-right">
                              <p className="text-xs font-semibold tabular-nums text-slate-900">
                                {money(r.net)}
                              </p>
                              <p
                                className={`text-[10px] ${edited ? "text-green-600" : "text-slate-400"}`}
                              >
                                {edited ? "edited" : "default"}
                              </p>
                            </div>
                          </button>
                        </li>
                      );
                    })
                  )}
                </ul>
              </Card>

              {/* Employee form */}
              <Card className="min-w-0 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
                {!current ? (
                  <div className="flex h-64 items-center justify-center text-sm text-slate-500">
                    {loading ? "Loading..." : "Select an employee."}
                  </div>
                ) : (
                  (() => {
                    const { employee, input, slip: s } = current;
                    const id = employee.id;
                    const years = s.earnings.find(
                      (l) => l.code === "LONG",
                    )?.note;

                    return (
                      <div>
                        <div className="flex items-center justify-between gap-3 border-b border-slate-100 bg-slate-50 px-4 py-3 sm:px-5">
                          <div className="min-w-0">
                            <h2 className="flex items-center gap-2 truncate text-base font-semibold text-slate-900">
                              {getPayrollName(employee)}
                              {locked && (
                                <Lock className="h-4 w-4 shrink-0 text-amber-600" />
                              )}
                            </h2>
                            <p className="text-xs text-slate-500">
                              ID {employee.id_number} · {employee.position} ·{" "}
                              {periodLabel} · {selectedIndex + 1} of{" "}
                              {computed.length}
                            </p>
                          </div>
                          <div className="flex shrink-0 items-center gap-2">
                            <Button
                              className="h-9 px-3"
                              disabled={selectedIndex === 0}
                              type="button"
                              variant="outline"
                              onClick={() => goTo(selectedIndex - 1)}
                            >
                              <ChevronLeft className="h-4 w-4" />
                              Prev
                            </Button>
                            <Button
                              className="h-9 px-3"
                              disabled={selectedIndex >= computed.length - 1}
                              type="button"
                              variant="outline"
                              onClick={() => goTo(selectedIndex + 1)}
                            >
                              Next
                              <ChevronRight className="h-4 w-4" />
                            </Button>
                          </div>
                        </div>

                        <div className="grid grid-cols-1 gap-6 p-4 sm:p-5 xl:grid-cols-[minmax(0,1fr)_320px]">
                          <div className="min-w-0 space-y-6">
                            {/* Rates (from masterfile) */}
                            <section>
                              <SectionTitle>
                                Rates (from masterfile)
                              </SectionTitle>
                              <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                                <ReadOnly
                                  label="Monthly basic"
                                  value={money(s.basic)}
                                />
                                <ReadOnly
                                  label="SG / Step"
                                  value={
                                    s.salaryGrade
                                      ? `${s.salaryGrade} / ${s.step ?? 1}`
                                      : "—"
                                  }
                                />
                                <ReadOnly
                                  label="Employment type"
                                  value={s.employmentType || "—"}
                                />
                                <ReadOnly
                                  label="Daily rate (÷22)"
                                  value={money(round2(s.basic / 22))}
                                />
                              </div>
                              {years && (
                                <p className="mt-2 text-xs text-slate-500">
                                  Longevity: {years}
                                </p>
                              )}
                            </section>

                            {/* Earnings */}
                            <section>
                              <SectionTitle>Earnings</SectionTitle>
                              <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                                <Field
                                  label="Earnings adjustment"
                                  locked={locked}
                                  signed
                                  value={input.earningsAdjustment}
                                  onChange={(v) =>
                                    setField(id, "earningsAdjustment", v)
                                  }
                                />
                              </div>
                              <p className="mt-2 text-xs text-slate-500">
                                Ang allowances (PERA, Hazard, Longevity, RATA,
                                atbp.) ay awtomatiko mula sa masterfile.
                              </p>
                            </section>

                            {/* Deductions */}
                            <section>
                              <SectionTitle>Deductions</SectionTitle>
                              <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                                <Field
                                  hint="(day/s)"
                                  label="Absences (without pay)"
                                  locked={locked}
                                  value={input.daysAbsent}
                                  onChange={(v) =>
                                    setField(id, "daysAbsent", v)
                                  }
                                />
                                <Field
                                  label="Deduction adjustment"
                                  locked={locked}
                                  signed
                                  value={input.deductionAdjustment}
                                  onChange={(v) =>
                                    setField(id, "deductionAdjustment", v)
                                  }
                                />
                              </div>
                              <p className="mt-2 text-xs text-slate-500">
                                GSIS, PhilHealth, Pag-IBIG, tax at loans ay
                                awtomatiko (loans galing sa masterfile).
                              </p>
                            </section>
                          </div>

                          {/* Live computation */}
                          <aside className="h-fit rounded-xl border border-slate-200 bg-slate-50 p-4 xl:sticky xl:top-4">
                            <SectionTitle>Computation</SectionTitle>

                            <div className="space-y-0.5">
                              {s.earnings.map((l) => (
                                <Line
                                  key={l.code}
                                  label={l.name}
                                  value={money(l.amount)}
                                />
                              ))}
                              {current.eAdj !== 0 && (
                                <Line
                                  label="Adjustment"
                                  value={money(current.eAdj)}
                                />
                              )}
                              <Line
                                strong
                                label="Gross income"
                                value={money(current.gross)}
                              />
                            </div>

                            <div className="mt-4 space-y-0.5">
                              {s.deductions.map((l) => (
                                <Line
                                  key={l.code}
                                  label={l.name}
                                  value={money(l.amount)}
                                />
                              ))}
                              {current.dAdj !== 0 && (
                                <Line
                                  label="Adjustment"
                                  value={money(current.dAdj)}
                                />
                              )}
                              <Line
                                strong
                                label="Total deduction"
                                value={money(current.totalDed)}
                              />
                            </div>

                            <div className="mt-4 rounded-lg bg-gradient-to-r from-blue-600 to-purple-600 px-4 py-3 text-white">
                              <p className="text-xs text-blue-100">Net pay</p>
                              <p className="text-2xl font-bold tabular-nums">
                                ₱{money(current.net)}
                              </p>
                            </div>
                          </aside>
                        </div>
                      </div>
                    );
                  })()
                )}
              </Card>
            </div>
          )}
        </div>
      ) : tab === "history" ? (
        <PayrollHistory employees={employees} employeesLoading={loading} />
      ) : (
        <GovReferences links={links} onSaveLink={saveLink} />
      )}

      {/* ── Override ── */}
      {overrideOpen && (
        <Modal title="Override saved payroll" onClose={closeOverride}>
          <p className="text-sm text-slate-600">
            Payroll {periodLabel} is locked. Tell us why you are editing it.
          </p>
          <textarea
            aria-label="Reason for edit"
            autoFocus
            className="min-h-[80px] w-full rounded-md border border-slate-200 px-3 py-2 text-sm text-slate-900 outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
            maxLength={255}
            placeholder="Reason for edit (e.g. wrong absences entered)"
            value={overrideReason}
            onChange={(e) => setOverrideReason(e.target.value)}
          />
          <div className="flex justify-end gap-2">
            <Button type="button" variant="ghost" onClick={closeOverride}>
              Cancel
            </Button>
            <Button
              className="bg-gradient-to-r from-blue-600 to-purple-600 text-white hover:from-blue-700 hover:to-purple-700"
              disabled={overrideReason.trim().length < 3}
              type="button"
              onClick={submitOverride}
            >
              <Unlock className="mr-2 h-4 w-4" />
              Unlock
            </Button>
          </div>
        </Modal>
      )}
    </div>
  );
}
