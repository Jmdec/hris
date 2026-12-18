// File: lib/pay-components-mock.ts
// MOCK DATA lang. Ang mga rate at halaga ay SAMPLE. I-verify sa kasalukuyang
// batas (GSIS, PhilHealth, Pag-IBIG, BIR), DBM circulars, at ordinansa ng LGU.

export type Kind = "allowance" | "deduction";
// NEW: "per_year" (para sa Clothing Allowance, taunan)
export type Basis = "fixed" | "percent" | "per_day" | "per_loan" | "per_year";
export type AppliesTo = "all" | "plantilla" | "officials" | "designated";
export type DeductionGroup = "mandatory" | "loan" | "other";

export interface PayComponent {
  id: number;
  kind: Kind;
  code: string;
  name: string;
  basis: Basis;
  value: number; // halaga o % (depende sa basis)
  employerShare: number | null; // % ng employer, para sa mandatory deductions
  appliesTo: AppliesTo;
  taxable: boolean; // allowance lang
  group: DeductionGroup | null; // deduction lang
  remitTo: string; // saan ipapasa ang deduction
  system: boolean;
  active: boolean;
}

const A = (
  p: Partial<PayComponent> &
    Pick<PayComponent, "id" | "code" | "name" | "basis" | "value">,
): PayComponent => ({
  kind: "allowance",
  employerShare: null,
  appliesTo: "plantilla",
  taxable: false,
  group: null,
  remitTo: "",
  system: false,
  active: true,
  ...p,
});
const D = (
  p: Partial<PayComponent> &
    Pick<PayComponent, "id" | "code" | "name" | "basis" | "value">,
): PayComponent => ({
  kind: "deduction",
  employerShare: null,
  appliesTo: "all",
  taxable: false,
  group: "other",
  remitTo: "",
  system: false,
  active: true,
  ...p,
});

export const MOCK_PAY_COMPONENTS: PayComponent[] = [
  // ── Allowances ──
  A({
    id: 1,
    code: "PERA",
    name: "Personal Economic Relief Allowance",
    basis: "fixed",
    value: 2000,
    appliesTo: "plantilla",
    system: true,
  }),
  A({
    id: 2,
    code: "RATA",
    name: "Representation & Transportation Allowance",
    basis: "fixed",
    value: 5000, // sample; sa totoo, depende sa posisyon
    appliesTo: "officials",
    taxable: true,
  }),
  A({
    id: 3,
    code: "HAZ",
    name: "Hazard Pay",
    basis: "percent",
    value: 25, // sample: SG 19 pababa. Tingnan getHazardPayRate sa baba.
    appliesTo: "designated",
  }),
  A({
    id: 4,
    code: "LONG",
    name: "Longevity Pay",
    basis: "percent",
    value: 10, // 10% bawat 5 taon. Tingnan getLongevityRate sa baba.
    appliesTo: "plantilla",
    taxable: true,
  }),
  A({
    id: 5,
    code: "SUBS",
    name: "Subsistence Allowance",
    basis: "per_day",
    value: 50,
    appliesTo: "designated",
  }),
  A({
    id: 6,
    code: "LAUN",
    name: "Laundry Allowance",
    basis: "per_day",
    value: 6.82,
    appliesTo: "designated",
  }),
  // NEW
  A({
    id: 9,
    code: "CLOTH",
    name: "Clothing / Uniform Allowance",
    basis: "per_year",
    value: 6000,
    appliesTo: "plantilla",
  }),
  A({
    id: 10,
    code: "REP",
    name: "Representation Allowance",
    basis: "fixed",
    value: 3000,
    appliesTo: "officials",
  }),
  A({
    id: 20,
    code: "TRAN",
    name: "Transportation Allowance",
    basis: "fixed",
    value: 2500,
    appliesTo: "officials",
  }),
  A({
    id: 21,
    code: "HONO",
    name: "Honoraria",
    basis: "fixed",
    value: 1500,
    appliesTo: "designated",
    taxable: true,
  }),
  // Naka-off. Hindi na dapat lumabas sa employee form (tingnan ang note sa chat).
  A({
    id: 7,
    code: "MEAL",
    name: "Meal Allowance",
    basis: "fixed",
    value: 0,
    appliesTo: "all",
    active: false,
  }),
  A({
    id: 8,
    code: "LOAD",
    name: "Load Allowance",
    basis: "fixed",
    value: 0,
    appliesTo: "all",
    active: false,
  }),

  // ── Mandatory deductions ──
  D({
    id: 11,
    code: "GSIS-PS",
    name: "GSIS Life & Retirement Premium",
    basis: "percent",
    value: 9,
    employerShare: 12,
    group: "mandatory",
    appliesTo: "plantilla",
    remitTo: "GSIS",
    system: true,
  }),
  D({
    id: 12,
    code: "PHIC",
    name: "PhilHealth Premium",
    basis: "percent",
    value: 2.5,
    employerShare: 2.5,
    group: "mandatory",
    remitTo: "PhilHealth",
    system: true,
  }),
  D({
    id: 13,
    code: "HDMF",
    name: "Pag-IBIG Contribution",
    basis: "percent",
    value: 2,
    employerShare: 2,
    group: "mandatory",
    remitTo: "Pag-IBIG Fund",
    system: true,
  }),
  D({
    id: 14,
    code: "WTAX",
    name: "Withholding Tax",
    basis: "percent",
    value: 0, // kinukuwenta mula sa tax table, hindi flat %
    group: "mandatory",
    remitTo: "BIR",
    system: true,
  }),

  // ── Loans ──
  D({
    id: 15,
    code: "GSIS-CL",
    name: "GSIS Consolidated Loan",
    basis: "per_loan",
    value: 0,
    group: "loan",
    appliesTo: "plantilla",
    remitTo: "GSIS",
  }),
  D({
    id: 16,
    code: "GSIS-EL",
    name: "GSIS Emergency Loan",
    basis: "per_loan",
    value: 0,
    group: "loan",
    appliesTo: "plantilla",
    remitTo: "GSIS",
  }),
  // NEW
  D({
    id: 22,
    code: "GSIS-PL",
    name: "GSIS Policy Loan",
    basis: "per_loan",
    value: 0,
    group: "loan",
    appliesTo: "plantilla",
    remitTo: "GSIS",
  }),
  D({
    id: 23,
    code: "GSIS-MPL",
    name: "GSIS Multi-Purpose Loan",
    basis: "per_loan",
    value: 0,
    group: "loan",
    appliesTo: "plantilla",
    remitTo: "GSIS",
  }),
  D({
    id: 17,
    code: "HDMF-ML",
    name: "Pag-IBIG Multi-Purpose Loan",
    basis: "per_loan",
    value: 0,
    group: "loan",
    remitTo: "Pag-IBIG Fund",
  }),
  D({
    id: 24,
    code: "HDMF-CL",
    name: "Pag-IBIG Calamity Loan",
    basis: "per_loan",
    value: 0,
    group: "loan",
    remitTo: "Pag-IBIG Fund",
  }),
  D({
    id: 18,
    code: "COOP",
    name: "Cooperative Savings & Loan",
    basis: "per_loan",
    value: 0,
    group: "loan",
    remitTo: "Employees' Cooperative",
  }),

  // ── Other deductions ──
  D({
    id: 19,
    code: "UNION",
    name: "Employees' Association Dues",
    basis: "fixed",
    value: 50,
    group: "other",
    remitTo: "Employees' Association",
  }),
];

export const BASIS_LABEL: Record<Basis, string> = {
  fixed: "Fixed amount per month",
  percent: "Percent of basic salary",
  per_day: "Amount per day worked",
  per_loan: "Set per employee (loan)",
  per_year: "Fixed amount per year",
};
export const APPLIES_LABEL: Record<AppliesTo, string> = {
  all: "All employees",
  plantilla: "Plantilla employees",
  officials: "Officials (by position)",
  designated: "Designated employees only",
};
export const GROUP_LABEL: Record<DeductionGroup, string> = {
  mandatory: "Mandatory",
  loan: "Loan",
  other: "Other",
};

const peso = (n: number) =>
  `₱${n.toLocaleString("en-PH", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

export function valueText(c: PayComponent): string {
  if (c.basis === "per_loan") return "Per employee";
  if (c.basis === "percent") return `${c.value}% of basic`;
  if (c.value === 0) return "Set per employee";
  if (c.basis === "per_day") return `${peso(c.value)} / day`;
  if (c.basis === "per_year") return `${peso(c.value)} / year`;
  return `${peso(c.value)} / month`;
}

/* ============================================================================
 * NEW: helpers para sa payroll / bonus pages (demo)
 * ========================================================================== */

// Hazard pay tier ayon sa Salary Grade (sample percentages).
export const getHazardPayRate = (salaryGrade: number): number => {
  if (salaryGrade <= 19) return 0.25;
  if (salaryGrade <= 24) return 0.15;
  return 0.1;
};

// Longevity pay: 10% ng basic bawat kumpletong 5 taon ng serbisyo.
export const getLongevityRate = (yearsOfService: number): number =>
  Math.floor(Math.max(0, yearsOfService) / 5) * 0.1;

// Bonus rules para sa "Bonuses & Cash Gift" page (sample).
export interface BonusRule {
  code: string;
  name: string;
  release: string;
  basis: string;
  amount?: number;
}

export const MOCK_BONUS_RULES: BonusRule[] = [
  {
    code: "MIDYEAR",
    name: "Mid-Year Bonus",
    release: "May",
    basis: "1 month basic salary as of May 15",
  },
  {
    code: "YEAREND",
    name: "Year-End Bonus",
    release: "November",
    basis: "1 month basic salary as of October 15",
  },
  {
    code: "CASHGIFT",
    name: "Cash Gift",
    release: "November",
    basis: "Fixed amount (sample)",
    amount: 5000,
  },
  {
    code: "PEI",
    name: "Productivity Enhancement Incentive",
    release: "December",
    basis: "Fixed amount (sample)",
    amount: 5000,
  },
];
