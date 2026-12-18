// File: components/admin/employee-types.ts
// Shared Employee type for the masterfile system.
// Only "Government ID Numbers", "Family Information", "Contact Information",
// "De Minimis", and "Allowances" are nullable/optional — everything else is required.
import { MOCK_PAY_COMPONENTS } from "@/lib/pay-components-mock";
export const EMPLOYEE_STATUSES = [
  "Active",
  "On Leave",
  "Suspended",
  "AWOL",
  "Resigned",
  "Retired",
  "Dismissed",
  "Dropped from the Rolls",
  "Transferred",
] as const;

export type EmployeeStatus = (typeof EMPLOYEE_STATUSES)[number];

// Badge color per status — used on the masterfile table, the status
// dropdown, and the left-side filter tabs.
export const STATUS_BADGE_CLASSES: Record<EmployeeStatus, string> = {
  Active: "bg-green-100 text-green-700 border-green-300",
  "On Leave": "bg-yellow-100 text-yellow-700 border-yellow-300",
  Suspended: "bg-orange-100 text-orange-700 border-orange-300",
  AWOL: "bg-rose-100 text-rose-700 border-rose-300",
  Resigned: "bg-slate-100 text-slate-700 border-slate-300",
  Retired: "bg-blue-100 text-blue-700 border-blue-300",
  Dismissed: "bg-red-100 text-red-700 border-red-300",
  "Dropped from the Rolls": "bg-red-100 text-red-700 border-red-300",
  Transferred: "bg-indigo-100 text-indigo-700 border-indigo-300",
};

// ── LGU constants ──
export const EMPLOYMENT_TYPES = [
  "Permanent",
  "Temporary",
  "Casual",
  "Coterminous",
  "Elective",
  "Job Order",
  "Contract of Service",
];

// May expiry ng appointment / contract.
export const EXPIRING_EMPLOYMENT_TYPES: string[] = [
  "Casual",
  "Coterminous",
  "Job Order",
  "Contract of Service",
];

// Walang GSIS.
export const NON_GSIS_EMPLOYMENT_TYPES: string[] = [
  "Job Order",
  "Contract of Service",
];

// Walang Salary Grade ang Job Order at Contract of Service.
export const NON_SG_EMPLOYMENT_TYPES: string[] = [
  "Job Order",
  "Contract of Service",
];

export const SALARY_GRADES = Array.from({ length: 33 }, (_, i) =>
  String(i + 1),
);
export const SALARY_STEPS = Array.from({ length: 8 }, (_, i) => String(i + 1));

export const SALN_STATUSES = ["Filed", "Not Filed", "Exempt"];

// Mga department / office ng munisipyo. Ang `name` ang ise-save sa `department`.
export const LGU_DEPARTMENTS: { code: string; name: string }[] = [
  { code: "MAYOR", name: "Office of the Municipal Mayor" },
  { code: "MVM", name: "Office of the Municipal Vice Mayor" },
  { code: "SB", name: "Sangguniang Bayan Office" },
  { code: "MADM", name: "Office of the Municipal Administrator" },
  { code: "HRMO", name: "Human Resource Management Office" },
  { code: "MPDO", name: "Municipal Planning and Development Office" },
  { code: "MBO", name: "Municipal Budget Office" },
  { code: "MACCO", name: "Municipal Accounting Office" },
  { code: "MTO", name: "Municipal Treasurer's Office" },
  { code: "MASSO", name: "Municipal Assessor's Office" },
  { code: "MCR", name: "Municipal Civil Registrar's Office" },
  { code: "MEO", name: "Municipal Engineering Office" },
  { code: "MHO", name: "Municipal Health Office" },
  { code: "MSWDO", name: "Municipal Social Welfare and Development Office" },
  { code: "MAO", name: "Municipal Agriculture Office" },
  { code: "MVO", name: "Municipal Veterinary Office" },
  { code: "MENRO", name: "Municipal Environment and Natural Resources Office" },
  {
    code: "MDRRMO",
    name: "Municipal Disaster Risk Reduction and Management Office",
  },
  { code: "GSO", name: "General Services Office" },
  { code: "PESO", name: "Public Employment Service Office" },
  { code: "PIO", name: "Public Information Office" },
  { code: "LEGAL", name: "Legal Office" },
  { code: "BPLO", name: "Business Permits and Licensing Office" },
  { code: "MIS", name: "Management Information System Office" },
  { code: "IAS", name: "Internal Audit Service" },
  { code: "MCDO", name: "Municipal Cooperative Development Office" },
  { code: "MTOUR", name: "Municipal Tourism Office" },
  {
    code: "MLGOO",
    name: "Municipal Local Government Operations Office (DILG)",
  },
  { code: "PMO", name: "Public Market Office" },
  { code: "LIB", name: "Municipal Library" },
  { code: "POPCOM", name: "Municipal Population Office" },
  { code: "MNAO", name: "Municipal Nutrition Action Office" },
];

export const getDepartmentCode = (name?: string | null) =>
  LGU_DEPARTMENTS.find((d) => d.name === name)?.code ?? name ?? "";

export interface OfficeOption {
  id: number;
  code: string;
  name: string;
  clearance_template_key: string | null;
  is_active: boolean;
}

export interface EmployeeAllowance {
  label: string;
  amount: number;
}

// The set of allowance types offered on the employee form. Stored as plain
// JSON on the employee record (not a DB enum), so adding a new type later is
// just adding an entry here — no migration needed.
export const EMPLOYEE_ALLOWANCE_TYPES: { key: string; label: string }[] =
  MOCK_PAY_COMPONENTS.filter((c) => c.kind === "allowance" && c.active).map(
    (c) => ({
      key: c.code.toLowerCase(),
      label: c.name,
    }),
  );

export interface PositionHistoryEntry {
  action: "Promote" | "Demote";
  old_position: string;
  new_position: string;
  effective_date: string; // YYYY-MM-DD
}
export interface EmployeeLoan {
  code: string;
  monthly: string;
  balance: string;
  end_month: string; // YYYY-MM
}
export interface Employee {
  id: number;
  loans?: EmployeeLoan[] | null;
  // Employment info — required
  id_number: string;
  department: string;
  office_id?: number | null;
  office?: { id: number; code: string; name: string } | null;
  position: string;
  employment_type?: string | null;
  original_appointment_date?: string | null;
  latest_appointment_date?: string | null;
  appointment_expiry_date?: string | null;
  separation_date?: string | null;
  separation_cause?: string | null;
  is_gsis_member?: boolean;
  is_separated?: boolean;
  compulsory_retirement_date?: string | null;
  deleted_at?: string | null;
  position_action?: "Promote" | "Demote";
  new_position?: string | null;
  position_effective_date?: string | null;
  position_history?: PositionHistoryEntry[] | null;
  date_hired: string; // YYYY-MM-DD
  // API may return true/false or 1/0 (MySQL tinyint)
  is_regular?: boolean | number | null;
  regularization_date?: string | null; // YYYY-MM-DD, only set when is_regular
  status: EmployeeStatus;
  salary: string;
  // SG 1-33 at Step 1-8. Walang laman kapag Job Order / Contract of Service.
  salary_grade?: string | null;
  step_increment?: string | null;
  plantilla_item_id?: string | null;
  payroll_group?: string | null;
  work_schedule?: string | null;
  biometric_id?: string | null;
  bank_name?: string | null;
  bank_account_number?: string | null;
  // De minimis benefits — nullable (optional)
  de_minimis?: string | null; // NEW: decimal:2 cast, e.g. "1500.00"

  // Personal information — required
  last_name: string;
  first_name: string;
  // Optional. Picked from the words in first_name via the form's dropdown
  // (never auto-generated).
  nickname?: string | null;
  middle_name?: string | null;
  suffix?: string | null;
  birthday: string; // YYYY-MM-DD
  birthplace?: string | null;
  civil_status: string;
  gender: string;

  // Government ID numbers — nullable
  gsis_bp_number?: string | null;
  csc_eligibility?: string | null;
  saln_status?: string | null;
  saln_year?: number | null;
  sss_number?: string | null;
  philhealth_number?: string | null;
  pagibig_number?: string | null;
  tin_number?: string | null;

  // Family information — nullable
  m_last_name?: string | null;
  m_first_name?: string | null;
  m_middle_name?: string | null;
  m_suffix?: string | null;
  f_last_name?: string | null;
  f_first_name?: string | null;
  f_middle_name?: string | null;
  f_suffix?: string | null;

  // Contact information — nullable
  mobile_number?: string | null;
  house_number?: string | null;
  street?: string | null;
  village?: string | null;
  subdivision?: string | null;
  barangay?: string | null;
  region?: string | null;
  province?: string | null;
  city_municipality?: string | null;
  zip_code?: string | null;
  email_address?: string | null;
  emergency_contact_name?: string | null;
  emergency_contact_mobile_number?: string | null;

  // Private employee image files — API returns storage paths, not public URLs.
  profile_image_path?: string | null;
  signature_path?: string | null;

  // Allowances — nullable JSON array
  allowances?: EmployeeAllowance[] | null;

  created_at: string;
  updated_at: string;
}

// Per-type checkbox + amount state used by the form (one entry per
// EMPLOYEE_ALLOWANCE_TYPES key). Converted to/from the plain
// EmployeeAllowance[] the API expects via allowancesToFormState /
// buildEmployeeAllowances below.
export type AllowanceFormState = Record<
  string,
  { checked: boolean; amount: string }
>;

export type EmployeeFormData = Omit<
  Employee,
  | "id"
  | "created_at"
  | "updated_at"
  | "allowances"
  | "position_action"
  | "new_position"
  | "position_effective_date"
  | "position_history"
  | "is_regular"
  | "regularization_date"
  | "office_id"
  | "office"
  | "saln_year"
  | "is_gsis_member"
  | "is_separated"
  | "compulsory_retirement_date"
  | "deleted_at"
> & {
  office_id: string;
  saln_year: string;
  allowances: AllowanceFormState;
  position_action: "Promote" | "Demote" | "";
  new_position: string;
  position_effective_date: string;
  position_history: PositionHistoryEntry[];
  is_regular: boolean;
  regularization_date: string;
};

export const emptyAllowancesState = (): AllowanceFormState =>
  Object.fromEntries(
    EMPLOYEE_ALLOWANCE_TYPES.map((a) => [
      a.key,
      { checked: false, amount: "" },
    ]),
  );

// Existing employee -> form state, used when opening the Edit dialog.
export const allowancesToFormState = (
  allowances?: EmployeeAllowance[] | null,
): AllowanceFormState => {
  const state = emptyAllowancesState();
  (allowances ?? []).forEach((a) => {
    const match = EMPLOYEE_ALLOWANCE_TYPES.find((t) => t.label === a.label);
    if (match) state[match.key] = { checked: true, amount: String(a.amount) };
  });
  return state;
};

// Form state -> the array the API expects, called on submit.
export const buildEmployeeAllowances = (
  state: AllowanceFormState,
): EmployeeAllowance[] =>
  EMPLOYEE_ALLOWANCE_TYPES.filter(
    (t) => state[t.key]?.checked && state[t.key]?.amount !== "",
  ).map((t) => ({ label: t.label, amount: Number(state[t.key].amount) }));

export const emptyEmployee = (): EmployeeFormData => ({
  id_number: "",
  department: "",
  office_id: "",
  position: "",
  employment_type: "Permanent",
  original_appointment_date: "",
  latest_appointment_date: "",
  appointment_expiry_date: "",
  position_action: "",
  new_position: "",
  position_effective_date: "",
  position_history: [],
  date_hired: "",
  is_regular: false,
  regularization_date: "",
  status: "Active",
  salary: "",
  salary_grade: "",
  step_increment: "",
  plantilla_item_id: "",
  payroll_group: "",
  work_schedule: "",
  biometric_id: "",
  bank_name: "",
  bank_account_number: "",

  loans: [],
  de_minimis: "", // NEW
  last_name: "",
  first_name: "",
  nickname: "",
  middle_name: "",
  suffix: "",
  birthday: "",
  birthplace: "",
  civil_status: "",
  gender: "",
  gsis_bp_number: "",
  csc_eligibility: "",
  saln_status: "",
  saln_year: "",
  sss_number: "",
  philhealth_number: "",
  pagibig_number: "",
  tin_number: "",
  m_last_name: "",
  m_first_name: "",
  m_middle_name: "",
  m_suffix: "",
  f_last_name: "",
  f_first_name: "",
  f_middle_name: "",
  f_suffix: "",
  mobile_number: "",
  house_number: "",
  street: "",
  village: "",
  subdivision: "",
  barangay: "",
  region: "",
  province: "",
  city_municipality: "",
  zip_code: "",
  email_address: "",
  emergency_contact_name: "",
  emergency_contact_mobile_number: "",
  profile_image_path: "",
  signature_path: "",
  allowances: emptyAllowancesState(),
});

/** Fields that must be filled in before Save is allowed. (de_minimis is intentionally NOT here.) */
export const REQUIRED_FIELDS: (keyof EmployeeFormData)[] = [
  "id_number",
  "department",
  "employment_type",
  "position",
  "date_hired",
  "status",
  "salary",
  "last_name",
  "first_name",
  "birthday",
  "civil_status",
  "gender",
];

export const getFullName = (
  e: Pick<Employee, "first_name" | "middle_name" | "last_name" | "suffix">,
) =>
  [e.first_name, e.middle_name, e.last_name, e.suffix]
    .filter(Boolean)
    .join(" ");
