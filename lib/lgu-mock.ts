// File: lib/lgu-mock.ts
// MOCK DATA lang para sa frontend. Papalitan ng API call kapag may backend na.
// Ang mga halaga ng salary ay SAMPLE (hindi opisyal). Ilagay ang totoong
// numero galing sa kasalukuyang Executive Order / DBM-LBC.

export interface Office {
  id: number;
  code: string;
  name: string;
  head: string;
  employeeCount: number;
  active: boolean;
}

export const MOCK_OFFICES: Office[] = [
  {
    id: 1,
    code: "MAYOR",
    name: "Office of the Municipal Mayor",
    head: "Hon. Juan Dela Cruz",
    employeeCount: 12,
    active: true,
  },
  {
    id: 2,
    code: "HRMO",
    name: "Human Resource Management Office",
    head: "Maria Santos",
    employeeCount: 6,
    active: true,
  },
  {
    id: 3,
    code: "MTO",
    name: "Municipal Treasurer's Office",
    head: "Pedro Reyes",
    employeeCount: 14,
    active: true,
  },
  {
    id: 4,
    code: "MACCO",
    name: "Municipal Accountant's Office",
    head: "Ana Villanueva",
    employeeCount: 8,
    active: true,
  },
  {
    id: 5,
    code: "MBO",
    name: "Municipal Budget Office",
    head: "Jose Ramos",
    employeeCount: 5,
    active: true,
  },
  {
    id: 6,
    code: "MPDO",
    name: "Municipal Planning and Development Office",
    head: "Liza Garcia",
    employeeCount: 7,
    active: true,
  },
  {
    id: 7,
    code: "MENRO",
    name: "Municipal Environment and Natural Resources Office",
    head: "",
    employeeCount: 9,
    active: true,
  },
  {
    id: 8,
    code: "ITO",
    name: "Information Technology Office",
    head: "Mark Bautista",
    employeeCount: 4,
    active: false,
  },
];

export const STEPS = [1, 2, 3, 4, 5, 6, 7, 8] as const;
export const SALARY_GRADES = Array.from({ length: 33 }, (_, i) => i + 1);

export interface SalaryTranche {
  key: string;
  label: string;
  effective: string;
}

export const MOCK_TRANCHES: SalaryTranche[] = [
  { key: "2025", label: "Tranche 2025 (sample)", effective: "2025-01-01" },
  { key: "2026", label: "Tranche 2026 (sample)", effective: "2026-01-01" },
];

// Placeholder formula: SG1 Step 1 ≈ 14,000, +~7% kada SG, +~2.5% kada Step.
export function buildSampleSchedule(multiplier = 1): Record<number, number[]> {
  const out: Record<number, number[]> = {};
  for (const sg of SALARY_GRADES) {
    const base = 14000 * Math.pow(1.07, sg - 1) * multiplier;
    out[sg] = STEPS.map((s) => Math.round(base * Math.pow(1.025, s - 1)));
  }
  return out;
}
