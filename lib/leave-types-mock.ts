// File: lib/leave-types-mock.ts
// MOCK DATA lang. Ang mga alituntunin ay sample; i-verify sa CSC rules at
// sa patakaran ng inyong LGU bago gamitin sa totoong computation.

export type Accrual = "monthly" | "yearly" | "per_event";
export type GenderRule = "all" | "female" | "male";
export type DocRule = "none" | "always" | "over5";
export type ChargedTo = "own" | "vl" | "none";

export interface LeaveType {
  id: number;
  code: string;
  name: string;
  accrual: Accrual;
  days: number; // kada buwan / kada taon / kada pangyayari, depende sa accrual
  carryOver: boolean;
  monetizable: boolean;
  gender: GenderRule;
  docRule: DocRule;
  chargedTo: ChargedTo; // saang credits ibabawas
  system: boolean; // ginagamit ng My Leave form (hindi pwedeng i-rename/i-deactivate)
  active: boolean;
}

export const MOCK_LEAVE_TYPES: LeaveType[] = [
  {
    id: 1,
    code: "VL",
    name: "Vacation Leave",
    accrual: "monthly",
    days: 1.25,
    carryOver: true,
    monetizable: true,
    gender: "all",
    docRule: "none",
    chargedTo: "own",
    system: false,
    active: true,
  },
  {
    id: 2,
    code: "SL",
    name: "Sick Leave",
    accrual: "monthly",
    days: 1.25,
    carryOver: true,
    monetizable: true,
    gender: "all",
    docRule: "over5",
    chargedTo: "own",
    system: false,
    active: true,
  },
  {
    id: 3,
    code: "FL",
    name: "Mandatory / Forced Leave",
    accrual: "yearly",
    days: 5,
    carryOver: false,
    monetizable: false,
    gender: "all",
    docRule: "none",
    chargedTo: "vl",
    system: false,
    active: true,
  },
  {
    id: 4,
    code: "SPL",
    name: "Special Privilege Leave",
    accrual: "yearly",
    days: 3,
    carryOver: false,
    monetizable: false,
    gender: "all",
    docRule: "none",
    chargedTo: "own",
    system: false,
    active: true,
  },
  {
    id: 5,
    code: "ML",
    name: "Maternity Leave",
    accrual: "per_event",
    days: 105,
    carryOver: false,
    monetizable: false,
    gender: "female",
    docRule: "always",
    chargedTo: "none",
    system: false,
    active: true,
  },
  {
    id: 6,
    code: "PL",
    name: "Paternity Leave",
    accrual: "per_event",
    days: 7,
    carryOver: false,
    monetizable: false,
    gender: "male",
    docRule: "always",
    chargedTo: "none",
    system: false,
    active: true,
  },
  {
    id: 7,
    code: "SoloP",
    name: "Solo Parent Leave",
    accrual: "yearly",
    days: 7,
    carryOver: false,
    monetizable: false,
    gender: "all",
    docRule: "always",
    chargedTo: "none",
    system: false,
    active: true,
  },
  {
    id: 8,
    code: "VAWC",
    name: "VAWC Leave (RA 9262)",
    accrual: "per_event",
    days: 10,
    carryOver: false,
    monetizable: false,
    gender: "female",
    docRule: "always",
    chargedTo: "none",
    system: false,
    active: true,
  },
  {
    id: 9,
    code: "SEL",
    name: "Special Emergency (Calamity) Leave",
    accrual: "yearly",
    days: 5,
    carryOver: false,
    monetizable: false,
    gender: "all",
    docRule: "always",
    chargedTo: "none",
    system: false,
    active: true,
  },
  {
    id: 10,
    code: "STUDY",
    name: "Study Leave",
    accrual: "per_event",
    days: 130,
    carryOver: false,
    monetizable: false,
    gender: "all",
    docRule: "always",
    chargedTo: "none",
    system: false,
    active: false,
  },
  {
    id: 11,
    code: "EL",
    name: "Early Leave",
    accrual: "yearly",
    days: 0,
    carryOver: false,
    monetizable: false,
    gender: "all",
    docRule: "none",
    chargedTo: "own",
    system: true,
    active: true,
  },
  {
    id: 12,
    code: "PERS",
    name: "Personal Leave",
    accrual: "yearly",
    days: 0,
    carryOver: false,
    monetizable: false,
    gender: "all",
    docRule: "none",
    chargedTo: "own",
    system: true,
    active: true,
  },
];

export const accrualText = (t: Pick<LeaveType, "accrual" | "days">) => {
  if (t.days === 0) return "Set by office";
  const unit = t.days === 1 ? "day" : "days";
  if (t.accrual === "monthly") return `${t.days} ${unit} per month`;
  if (t.accrual === "yearly") return `${t.days} ${unit} per year`;
  return `${t.days} ${unit} per occurrence`;
};
