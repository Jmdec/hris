// File: lib/payroll-compute.ts
// LGU payroll computation (DEMO). Pure functions, walang UI at walang API.
// Lahat ng rate ay galing sa MOCK_PAY_COMPONENTS, kaya kapag binago mo ang
// pay components, susunod ang computation.
//
// Mga sample na patakaran dito (i-verify bago gamitin sa totoo):
//  - GSIS: 9% ng basic (employer 12%). Walang GSIS ang JO / COS.
//  - PhilHealth: 2.5% employee / 2.5% employer, salary floor 10,000 at ceiling 100,000.
//  - Pag-IBIG: 2% ng basic, naka-cap sa max fund salary na 10,000 (₱200).
//  - Withholding tax: BIR monthly table (TRAIN), sa taxable income na
//    bawas ang GSIS, PhilHealth at Pag-IBIG.
//  - Taxable allowances (RATA, Longevity, Honoraria, atbp.) ay idinadagdag sa taxable income.

import {
  NON_GSIS_EMPLOYMENT_TYPES,
  type Employee,
} from "@/components/admin/employee-types";
import {
  MOCK_PAY_COMPONENTS,
  getHazardPayRate,
  getLongevityRate,
  type PayComponent,
} from "@/lib/pay-components-mock";

/* ============================================================================
 * TYPES
 * ========================================================================== */

export interface PayrollOptions {
  /** Payroll month, "YYYY-MM". */
  period: string;
  /** Working days sa buwan. Default 22. */
  workingDays?: number;
  /** Bilang ng araw na absent (walang bayad). Default 0. */
  daysAbsent?: number;
}

export interface PayLine {
  code: string;
  name: string;
  amount: number;
  /** Maikling paliwanag para sa payslip, hal. "10% x 2 (10 yrs)". */
  note?: string;
}

export interface Payslip {
  employeeId: number;
  idNumber: string;
  fullName: string;
  position: string;
  department: string;
  employmentType: string;
  salaryGrade: string | null;
  step: string | null;
  period: string;

  basic: number;
  earnings: PayLine[];
  deductions: PayLine[];

  grossPay: number;
  totalDeductions: number;
  netPay: number;

  /** Para sa tax at remittance reports. */
  taxableIncome: number;
  withholdingTax: number;
  employerShare: {
    gsis: number;
    philhealth: number;
    pagibig: number;
  };
}

export interface PayrollRun {
  period: string;
  payslips: Payslip[];
  totals: {
    headcount: number;
    basic: number;
    gross: number;
    deductions: number;
    net: number;
    gsisEmployee: number;
    gsisEmployer: number;
    philhealthEmployee: number;
    philhealthEmployer: number;
    pagibigEmployee: number;
    pagibigEmployer: number;
    tax: number;
  };
}

/* ============================================================================
 * CONSTANTS
 * ========================================================================== */

const PHILHEALTH_FLOOR = 10_000;
const PHILHEALTH_CEILING = 100_000;
const PAGIBIG_MAX_FUND_SALARY = 10_000;
const DEFAULT_WORKING_DAYS = 22;

/* ============================================================================
 * SMALL HELPERS
 * ========================================================================== */

export const round2 = (n: number) =>
  Math.round((n + Number.EPSILON) * 100) / 100;

export const formatPeso = (n: number) =>
  `₱${n.toLocaleString("en-PH", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;

const toNumber = (v: unknown): number => {
  const n = Number(v);
  return Number.isFinite(n) ? n : 0;
};

const byCode = (code: string): PayComponent | undefined =>
  MOCK_PAY_COMPONENTS.find((c) => c.code === code && c.active);

const byName = (name: string): PayComponent | undefined =>
  MOCK_PAY_COMPONENTS.find(
    (c) => c.kind === "allowance" && c.name === name && c.active,
  );

/** JO at COS ay walang GSIS at walang plantilla benefits. */
export const isPlantillaType = (employmentType?: string | null) =>
  !NON_GSIS_EMPLOYMENT_TYPES.includes(String(employmentType ?? ""));

/** Kumpletong taon ng serbisyo hanggang katapusan ng payroll month. */
export function getYearsOfService(emp: Employee, period: string): number {
  const startRaw = emp.original_appointment_date || emp.date_hired;
  if (!startRaw) return 0;
  const start = new Date(`${startRaw}T00:00:00`);
  const [y, m] = period.split("-").map(Number);
  const end = new Date(y, m, 0); // huling araw ng buwan
  let years = end.getFullYear() - start.getFullYear();
  const beforeAnniversary =
    end.getMonth() < start.getMonth() ||
    (end.getMonth() === start.getMonth() && end.getDate() < start.getDate());
  if (beforeAnniversary) years -= 1;
  return Math.max(0, years);
}

/* ============================================================================
 * WITHHOLDING TAX (BIR monthly table, TRAIN)
 * ========================================================================== */

export function computeMonthlyWithholdingTax(taxableMonthly: number): number {
  const t = Math.max(0, taxableMonthly);
  if (t <= 20_833) return 0;
  if (t <= 33_332) return (t - 20_833) * 0.15;
  if (t <= 66_666) return 1_875 + (t - 33_333) * 0.2;
  if (t <= 166_666) return 8_541.8 + (t - 66_667) * 0.25;
  if (t <= 666_666) return 33_541.8 + (t - 166_667) * 0.3;
  return 183_541.8 + (t - 666_667) * 0.35;
}

/* ============================================================================
 * CONTRIBUTIONS
 * ========================================================================== */

export function computeGsis(basic: number) {
  const c = byCode("GSIS-PS");
  const rate = (c?.value ?? 9) / 100;
  const employerRate = (c?.employerShare ?? 12) / 100;
  return {
    employee: round2(basic * rate),
    employer: round2(basic * employerRate),
  };
}

export function computePhilHealth(basic: number) {
  const c = byCode("PHIC");
  const rate = (c?.value ?? 2.5) / 100;
  const employerRate = (c?.employerShare ?? 2.5) / 100;
  const base = Math.min(Math.max(basic, PHILHEALTH_FLOOR), PHILHEALTH_CEILING);
  return {
    employee: round2(base * rate),
    employer: round2(base * employerRate),
  };
}

export function computePagibig(basic: number) {
  const c = byCode("HDMF");
  const rate = (c?.value ?? 2) / 100;
  const employerRate = (c?.employerShare ?? 2) / 100;
  const base = Math.min(basic, PAGIBIG_MAX_FUND_SALARY);
  return {
    employee: round2(base * rate),
    employer: round2(base * employerRate),
  };
}

/* ============================================================================
 * ALLOWANCES
 * ========================================================================== */

/**
 * Kinukuwenta ang isang allowance.
 * Ibinabalik ang null kapag hindi dapat ibigay sa buwang ito (hal. taunan).
 */
function computeAllowance(
  c: PayComponent,
  emp: Employee,
  basic: number,
  entered: number | null,
  daysWorked: number,
  period: string,
): { amount: number; note?: string } | null {
  switch (c.basis) {
    case "fixed": {
      // Ang halagang inilagay sa employee form ang masusunod; kung wala, ang default ng component.
      const amount = entered && entered > 0 ? entered : c.value;
      return amount > 0 ? { amount } : null;
    }
    case "per_day": {
      const amount = c.value * daysWorked;
      return amount > 0
        ? { amount, note: `${formatPeso(c.value)} x ${daysWorked} days` }
        : null;
    }
    case "per_year":
      // Taunan (hal. Clothing). Hindi kasama sa buwanang payroll.
      return null;
    case "percent": {
      if (c.code === "HAZ") {
        const sg = toNumber(emp.salary_grade);
        const rate = sg > 0 ? getHazardPayRate(sg) : c.value / 100;
        return {
          amount: basic * rate,
          note: `${round2(rate * 100)}% ng basic`,
        };
      }
      if (c.code === "LONG") {
        const years = getYearsOfService(emp, period);
        const rate = getLongevityRate(years);
        return rate > 0
          ? {
              amount: basic * rate,
              note: `${round2(rate * 100)}% (${years} yrs)`,
            }
          : null;
      }
      const amount = basic * (c.value / 100);
      return amount > 0 ? { amount, note: `${c.value}% ng basic` } : null;
    }
    default:
      return null;
  }
}

/* ============================================================================
 * LOANS
 * ========================================================================== */

function computeLoanLines(emp: Employee, period: string): PayLine[] {
  const lines: PayLine[] = [];
  for (const loan of emp.loans ?? []) {
    const monthly = toNumber(loan.monthly);
    if (monthly <= 0) continue;

    // Tapos na ang loan kapag lampas na ang end_month.
    if (loan.end_month && loan.end_month < period) continue;

    // Huwag lumampas sa natitirang balance.
    const hasBalance = String(loan.balance ?? "").trim() !== "";
    const balance = hasBalance ? toNumber(loan.balance) : Infinity;
    if (balance <= 0) continue;

    const comp = MOCK_PAY_COMPONENTS.find(
      (c) => c.code === loan.code && c.kind === "deduction",
    );
    lines.push({
      code: loan.code,
      name: comp?.name ?? loan.code,
      amount: round2(Math.min(monthly, balance)),
    });
  }
  return lines;
}

/* ============================================================================
 * MAIN: ONE EMPLOYEE
 * ========================================================================== */

export function computePayslip(emp: Employee, opts: PayrollOptions): Payslip {
  const workingDays = opts.workingDays ?? DEFAULT_WORKING_DAYS;
  const daysAbsent = Math.min(Math.max(0, opts.daysAbsent ?? 0), workingDays);
  const daysWorked = workingDays - daysAbsent;

  const basic = round2(toNumber(emp.salary));
  const plantilla = isPlantillaType(emp.employment_type);

  /* ── Earnings ── */
  const earnings: PayLine[] = [
    { code: "BASIC", name: "Basic Salary", amount: basic },
  ];

  // Anong allowances ang nalalapat: ang pinili sa employee form, plus ang
  // PERA na awtomatiko para sa plantilla employees.
  const selected = new Map<string, number>(); // code -> halagang inilagay
  for (const a of emp.allowances ?? []) {
    const comp = byName(a.label);
    if (comp) selected.set(comp.code, toNumber(a.amount));
  }
  if (plantilla && !selected.has("PERA")) selected.set("PERA", 0);

  let taxableAllowances = 0;
  for (const [code, entered] of selected) {
    const comp = byCode(code);
    if (!comp || comp.kind !== "allowance") continue;
    if (comp.appliesTo === "plantilla" && !plantilla) continue;

    const result = computeAllowance(
      comp,
      emp,
      basic,
      entered,
      daysWorked,
      opts.period,
    );
    if (!result) continue;

    const amount = round2(result.amount);
    earnings.push({
      code: comp.code,
      name: comp.name,
      amount,
      note: result.note,
    });
    if (comp.taxable) taxableAllowances += amount;
  }

  const grossPay = round2(earnings.reduce((s, l) => s + l.amount, 0));

  /* ── Deductions ── */
  const deductions: PayLine[] = [];

  // Absences
  const dailyRate = workingDays > 0 ? basic / workingDays : 0;
  const absenceDeduction = round2(dailyRate * daysAbsent);
  if (absenceDeduction > 0) {
    deductions.push({
      code: "ABSENT",
      name: "Absences (without pay)",
      amount: absenceDeduction,
      note: `${daysAbsent} day(s) x ${formatPeso(round2(dailyRate))}`,
    });
  }

  // Mandatory
  const gsis = plantilla ? computeGsis(basic) : { employee: 0, employer: 0 };
  const phic = computePhilHealth(basic);
  const hdmf = computePagibig(basic);

  if (gsis.employee > 0) {
    deductions.push({
      code: "GSIS-PS",
      name: "GSIS Life & Retirement Premium",
      amount: gsis.employee,
    });
  }
  deductions.push({
    code: "PHIC",
    name: "PhilHealth Premium",
    amount: phic.employee,
  });
  deductions.push({
    code: "HDMF",
    name: "Pag-IBIG Contribution",
    amount: hdmf.employee,
  });

  // Withholding tax
  const taxableIncome = round2(
    Math.max(
      0,
      basic -
        absenceDeduction +
        taxableAllowances -
        gsis.employee -
        phic.employee -
        hdmf.employee,
    ),
  );
  const withholdingTax = round2(computeMonthlyWithholdingTax(taxableIncome));
  if (withholdingTax > 0) {
    deductions.push({
      code: "WTAX",
      name: "Withholding Tax",
      amount: withholdingTax,
    });
  }

  // Loans
  deductions.push(...computeLoanLines(emp, opts.period));

  const totalDeductions = round2(deductions.reduce((s, l) => s + l.amount, 0));
  const netPay = round2(grossPay - totalDeductions);

  return {
    employeeId: emp.id,
    idNumber: emp.id_number,
    fullName: [emp.last_name + ",", emp.first_name, emp.middle_name, emp.suffix]
      .filter(Boolean)
      .join(" "),
    position: emp.position,
    department: emp.office?.name ?? emp.department,
    employmentType: String(emp.employment_type ?? ""),
    salaryGrade: emp.salary_grade ?? null,
    step: emp.step_increment ?? null,
    period: opts.period,
    basic,
    earnings,
    deductions,
    grossPay,
    totalDeductions,
    netPay,
    taxableIncome,
    withholdingTax,
    employerShare: {
      gsis: gsis.employer,
      philhealth: phic.employer,
      pagibig: hdmf.employer,
    },
  };
}

/* ============================================================================
 * MAIN: PAYROLL RUN (LAHAT NG EMPLEYADO)
 * ========================================================================== */

export function computePayroll(
  employees: Employee[],
  opts: PayrollOptions,
  /** Optional: absences kada empleyado, { [employeeId]: days }. */
  absencesByEmployee: Record<number, number> = {},
): PayrollRun {
  const eligible = employees.filter(
    (e) => e.status === "Active" && !e.is_separated && !e.deleted_at,
  );

  const payslips = eligible.map((e) =>
    computePayslip(e, {
      ...opts,
      daysAbsent: absencesByEmployee[e.id] ?? opts.daysAbsent ?? 0,
    }),
  );

  const sum = (fn: (p: Payslip) => number) =>
    round2(payslips.reduce((s, p) => s + fn(p), 0));
  const dedAmount = (p: Payslip, code: string) =>
    p.deductions.find((d) => d.code === code)?.amount ?? 0;

  return {
    period: opts.period,
    payslips,
    totals: {
      headcount: payslips.length,
      basic: sum((p) => p.basic),
      gross: sum((p) => p.grossPay),
      deductions: sum((p) => p.totalDeductions),
      net: sum((p) => p.netPay),
      gsisEmployee: sum((p) => dedAmount(p, "GSIS-PS")),
      gsisEmployer: sum((p) => p.employerShare.gsis),
      philhealthEmployee: sum((p) => dedAmount(p, "PHIC")),
      philhealthEmployer: sum((p) => p.employerShare.philhealth),
      pagibigEmployee: sum((p) => dedAmount(p, "HDMF")),
      pagibigEmployer: sum((p) => p.employerShare.pagibig),
      tax: sum((p) => p.withholdingTax),
    },
  };
}
