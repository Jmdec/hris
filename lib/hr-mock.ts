// lib/hr-mock.ts
// MOCK DATA ONLY. Shared by the new HR pages. Replace with API calls when the
// Laravel endpoints are ready. Salary and rule values are examples, so verify
// them against the current DBM / CSC / GSIS circulars before real use.

export const MOCK_OFFICES = [
  "Office of the Mayor",
  "HRMO",
  "Accounting",
  "Treasury",
  "Engineering",
  "Health Office",
] as const;

export type MockEmployee = {
  id: number;
  idNumber: string;
  name: string;
  office: string;
  position: string;
  sg: number; // salary grade
  step: number; // 1 to 8
  monthlyRate: number;
  birthDate: string; // YYYY-MM-DD
  dateHired: string;
  lastStepDate: string; // date of the last step increment (or hiring)
  leaveCredits: number; // accumulated VL + SL, in days
};

// Sample base (step 1) monthly rate per salary grade. Not the official table.
export const SG_BASE: Record<number, number> = {
  6: 21000,
  9: 25000,
  11: 30024,
  14: 38000,
  15: 41000,
  18: 57000,
};

export const MAX_STEP = 8;

// Sample step formula (about 2.5% per step). Not the official table.
export const salaryFor = (sg: number, step: number): number =>
  Math.round((SG_BASE[sg] ?? 0) * (1 + (step - 1) * 0.0253) * 100) / 100;

type RawEmployee = Omit<MockEmployee, "monthlyRate">;

const RAW: RawEmployee[] = [
  {
    id: 1,
    idNumber: "2001-014",
    name: "Dela Cruz, Maria S.",
    office: "HRMO",
    position: "Administrative Officer IV",
    sg: 15,
    step: 5,
    birthDate: "1966-03-10",
    dateHired: "1996-02-01",
    lastStepDate: "2023-12-20",
    leaveCredits: 210.5,
  },
  {
    id: 2,
    idNumber: "1998-003",
    name: "Santos, Roberto P.",
    office: "Engineering",
    position: "Engineer III",
    sg: 18,
    step: 8,
    birthDate: "1961-08-22",
    dateHired: "1988-06-15",
    lastStepDate: "2021-03-01",
    leaveCredits: 320,
  },
  {
    id: 3,
    idNumber: "2010-045",
    name: "Reyes, Angelica M.",
    office: "Accounting",
    position: "Accountant II",
    sg: 14,
    step: 3,
    birthDate: "1985-05-30",
    dateHired: "2010-01-04",
    lastStepDate: "2023-06-01",
    leaveCredits: 80,
  },
  {
    id: 4,
    idNumber: "2015-102",
    name: "Garcia, Joel T.",
    office: "Treasury",
    position: "Revenue Collection Clerk III",
    sg: 9,
    step: 2,
    birthDate: "1990-11-02",
    dateHired: "2015-07-01",
    lastStepDate: "2024-07-01",
    leaveCredits: 45,
  },
  {
    id: 5,
    idNumber: "2019-210",
    name: "Mendoza, Katrina L.",
    office: "Health Office",
    position: "Nurse II",
    sg: 15,
    step: 2,
    birthDate: "1992-02-14",
    dateHired: "2019-03-18",
    lastStepDate: "2022-03-18",
    leaveCredits: 70,
  },
  {
    id: 6,
    idNumber: "2005-027",
    name: "Villanueva, Ernesto R.",
    office: "Office of the Mayor",
    position: "Administrative Aide VI",
    sg: 6,
    step: 8,
    birthDate: "1967-01-25",
    dateHired: "2005-09-12",
    lastStepDate: "2020-09-12",
    leaveCredits: 260,
  },
  {
    id: 7,
    idNumber: "2012-066",
    name: "Navarro, Liza C.",
    office: "HRMO",
    position: "Administrative Assistant III",
    sg: 9,
    step: 4,
    birthDate: "1982-09-09",
    dateHired: "2012-05-02",
    lastStepDate: "2023-12-28",
    leaveCredits: 60,
  },
  {
    id: 8,
    idNumber: "1999-009",
    name: "Aquino, Fernando D.",
    office: "Engineering",
    position: "Engineering Assistant",
    sg: 11,
    step: 6,
    birthDate: "1964-12-12",
    dateHired: "1999-12-13",
    lastStepDate: "2022-01-01",
    leaveCredits: 150,
  },
  {
    id: 9,
    idNumber: "2021-301",
    name: "Lim, Jasmine A.",
    office: "Accounting",
    position: "Accounting Clerk",
    sg: 6,
    step: 2,
    birthDate: "1998-07-07",
    dateHired: "2021-10-11",
    lastStepDate: "2023-10-11",
    leaveCredits: 30,
  },
  {
    id: 10,
    idNumber: "2016-120",
    name: "Ramos, Paolo E.",
    office: "Treasury",
    position: "Treasury Officer I",
    sg: 18,
    step: 2,
    birthDate: "1978-04-19",
    dateHired: "2016-02-01",
    lastStepDate: "2025-02-01",
    leaveCredits: 95,
  },
  {
    id: 11,
    idNumber: "1993-002",
    name: "Bautista, Carmelita V.",
    office: "Health Office",
    position: "Midwife III",
    sg: 11,
    step: 8,
    birthDate: "1962-06-30",
    dateHired: "1993-08-16",
    lastStepDate: "2019-08-16",
    leaveCredits: 280,
  },
  {
    id: 12,
    idNumber: "2018-188",
    name: "Castillo, Dennis B.",
    office: "Office of the Mayor",
    position: "Executive Assistant II",
    sg: 14,
    step: 3,
    birthDate: "1989-10-05",
    dateHired: "2018-06-01",
    lastStepDate: "2023-12-19",
    leaveCredits: 55,
  },
];

export const MOCK_EMPLOYEES: MockEmployee[] = RAW.map((e) => ({
  ...e,
  monthlyRate: salaryFor(e.sg, e.step),
}));

export type MockPlantillaItem = {
  itemNo: string;
  position: string;
  sg: number;
  office: string;
  incumbentId: number | null; // null = vacant
};

export const MOCK_PLANTILLA: MockPlantillaItem[] = [
  {
    itemNo: "HRMO-001",
    position: "Administrative Officer IV",
    sg: 15,
    office: "HRMO",
    incumbentId: 1,
  },
  {
    itemNo: "HRMO-002",
    position: "Administrative Assistant III",
    sg: 9,
    office: "HRMO",
    incumbentId: 7,
  },
  {
    itemNo: "HRMO-003",
    position: "Human Resource Management Officer II",
    sg: 16,
    office: "HRMO",
    incumbentId: null,
  },
  {
    itemNo: "ENG-001",
    position: "Engineer III",
    sg: 18,
    office: "Engineering",
    incumbentId: 2,
  },
  {
    itemNo: "ENG-002",
    position: "Engineering Assistant",
    sg: 11,
    office: "Engineering",
    incumbentId: 8,
  },
  {
    itemNo: "ENG-003",
    position: "Engineer II",
    sg: 16,
    office: "Engineering",
    incumbentId: null,
  },
  {
    itemNo: "ACC-001",
    position: "Accountant II",
    sg: 14,
    office: "Accounting",
    incumbentId: 3,
  },
  {
    itemNo: "ACC-002",
    position: "Accounting Clerk",
    sg: 6,
    office: "Accounting",
    incumbentId: 9,
  },
  {
    itemNo: "TRE-001",
    position: "Treasury Officer I",
    sg: 18,
    office: "Treasury",
    incumbentId: 10,
  },
  {
    itemNo: "TRE-002",
    position: "Revenue Collection Clerk III",
    sg: 9,
    office: "Treasury",
    incumbentId: 4,
  },
  {
    itemNo: "TRE-003",
    position: "Revenue Collection Clerk I",
    sg: 6,
    office: "Treasury",
    incumbentId: null,
  },
  {
    itemNo: "HLT-001",
    position: "Nurse II",
    sg: 15,
    office: "Health Office",
    incumbentId: 5,
  },
  {
    itemNo: "HLT-002",
    position: "Midwife III",
    sg: 11,
    office: "Health Office",
    incumbentId: 11,
  },
  {
    itemNo: "HLT-003",
    position: "Medical Technologist I",
    sg: 15,
    office: "Health Office",
    incumbentId: null,
  },
  {
    itemNo: "MYR-001",
    position: "Administrative Aide VI",
    sg: 6,
    office: "Office of the Mayor",
    incumbentId: 6,
  },
  {
    itemNo: "MYR-002",
    position: "Executive Assistant II",
    sg: 14,
    office: "Office of the Mayor",
    incumbentId: 12,
  },
];

/* ── helpers ── */

export const money = (n: number) =>
  n.toLocaleString("en-US", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });

export const toDate = (d: string | Date) =>
  d instanceof Date ? d : new Date(d);

export const fmtDate = (d: string | Date) =>
  toDate(d).toLocaleDateString("en-US", {
    year: "numeric",
    month: "short",
    day: "numeric",
  });

export const addYears = (d: string | Date, years: number): Date => {
  const x = new Date(toDate(d));
  x.setFullYear(x.getFullYear() + years);
  return x;
};

export const isoDate = (d: Date) => d.toISOString().slice(0, 10);

export const daysUntil = (d: string | Date): number =>
  Math.ceil((toDate(d).getTime() - Date.now()) / 86_400_000);

export const yearsBetween = (from: string | Date, to: Date = new Date()) =>
  (to.getTime() - toDate(from).getTime()) / (365.25 * 86_400_000);

export const ageOf = (birthDate: string) => Math.floor(yearsBetween(birthDate));

/**
 * GSIS retirement dates (sample rule, verify with GSIS / RA 8291):
 *  - Optional: age 60 AND at least 15 years of service.
 *  - Compulsory: age 65.
 */
export const retirementInfo = (e: MockEmployee) => {
  const sixty = addYears(e.birthDate, 60);
  const fifteen = addYears(e.dateHired, 15);
  const optionalDate = sixty > fifteen ? sixty : fifteen;
  const compulsoryDate = addYears(e.birthDate, 65);
  return { optionalDate, compulsoryDate };
};

// CSC constant factor for terminal leave: monthly salary x credits x 0.0481927.
export const TERMINAL_LEAVE_FACTOR = 0.0481927;
export const terminalLeaveOf = (e: MockEmployee) =>
  Math.round(e.monthlyRate * e.leaveCredits * TERMINAL_LEAVE_FACTOR * 100) /
  100;
