export type EducationRow = {
  level: string;
  school: string;
  course: string;
  period_from: string;
  period_to: string;
  highest_level: string;
  year_graduated: string;
  honors: string;
};

export const ELIGIBILITY_LEVELS = [
  "Career Service Professional",
  "Career Service Sub-Professional",
  "CSC Professional",
  "CSC Sub-Professional",
  "RA 1080 (Bar / Board)",
  "PRC License",
  "Honor Graduate Eligibility (PD 907)",
  "Barangay Official Eligibility (RA 7160)",
  "Barangay Health Worker Eligibility",
  "Scientific and Technological Specialist (PD 997)",
  "Skills Eligibility (Category II)",
  "Other",
] as const;

export type EligibilityLevel = (typeof ELIGIBILITY_LEVELS)[number];

export type EligibilityRow = {
  // autocomplete from the list, but "" and old saved values are still allowed
  title: EligibilityLevel | (string & {});
  rating: string;
  exam_date: string; // YYYY-MM-DD
  exam_place: string;
  license_number: string;
  license_validity: string; // YYYY-MM-DD
};

export type WorkRow = {
  from: string;
  to: string;
  position: string;
  agency: string;
  monthly_salary: string;
  salary_grade: string;
  appointment_status: string;
  is_government: string; // "Y" | "N"
};

export type PresentAssignment = {
  position: string;
  designation: string;
  office: string;
  service: string;
  division: string;
  section: string;
  region: string;
  province: string;
  city_municipality: string;
  appointment_status: string;
  date_assigned: string; // YYYY-MM-DD
};

export type VoluntaryRow = {
  organization: string;
  from: string;
  to: string;
  hours: string;
  nature: string;
};

export type TrainingRow = {
  title: string;
  from: string;
  to: string;
  hours: string;
  type: string;
  conducted_by: string;
};

export type ChildRow = { name: string; birthdate: string };
export type ReferenceRow = { name: string; address: string; tel_no: string };
export type TextRow = { value: string };
export type QuestionAnswer = { answer: boolean; details: string };

export interface PdsData {
  citizenship: string;
  dual_citizenship_by: string; // "by birth" | "by naturalization" | ""
  dual_citizenship_country: string;
  height_m: string;
  weight_kg: string;
  blood_type: string;
  umid_number: string;
  philsys_number: string;
  agency_employee_no: string;
  telephone_number: string;

  permanent_address: {
    house_number: string;
    street: string;
    subdivision: string;
    barangay: string;
    city_municipality: string;
    province: string;
    zip_code: string;
  };

  spouse: {
    last_name: string;
    first_name: string;
    middle_name: string;
    suffix: string;
    occupation: string;
    employer: string;
    business_address: string;
    telephone: string;
  };
  children: ChildRow[];

  education: EducationRow[];
  eligibility: EligibilityRow[];
  present_assignment: PresentAssignment | null;
  work_experience: WorkRow[];
  voluntary_work: VoluntaryRow[];
  learning_development: TrainingRow[];

  special_skills: TextRow[];
  recognitions: TextRow[];
  memberships: TextRow[];

  questions: Record<string, QuestionAnswer>;
  references: ReferenceRow[];
}

export const EDUCATION_LEVELS = [
  "Elementary",
  "Secondary",
  "Vocational / Trade Course",
  "College",
  "Graduate Studies",
];
export const BLOOD_TYPES = ["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"];
export const TRAINING_TYPES = [
  "Managerial",
  "Supervisory",
  "Technical",
  "Foundation",
];

// Replace the wording with the exact text from your current CS Form 212 revision.
export const PDS_QUESTIONS: { key: string; label: string }[] = [
  {
    key: "34a",
    label:
      "34a. Related to the appointing/recommending authority within the 3rd degree?",
  },
  {
    key: "34b",
    label:
      "34b. Related to the appointing/recommending authority within the 4th degree (LGU)?",
  },
  {
    key: "35a",
    label: "35a. Ever found guilty of any administrative offense?",
  },
  { key: "35b", label: "35b. Ever been criminally charged before any court?" },
  {
    key: "36",
    label: "36. Ever convicted of any crime or violation of any law?",
  },
  {
    key: "37",
    label:
      "37. Ever separated from the service (resignation, retirement, dismissal, etc.)?",
  },
  {
    key: "38a",
    label:
      "38a. Candidate in a national or local election within the last year?",
  },
  { key: "38b", label: "38b. Resigned from government service to campaign?" },
  {
    key: "39",
    label: "39. Immigrant or permanent resident of another country?",
  },
  { key: "40a", label: "40a. Member of an indigenous group?" },
  { key: "40b", label: "40b. Person with disability?" },
  { key: "40c", label: "40c. Solo parent?" },
];

export const newEducation = (level = ""): EducationRow => ({
  level,
  school: "",
  course: "",
  period_from: "",
  period_to: "",
  highest_level: "",
  year_graduated: "",
  honors: "",
});

export const newEligibility = (): EligibilityRow => ({
  title: "",
  rating: "",
  exam_date: "",
  exam_place: "",
  license_number: "",
  license_validity: "",
});

export const newWork = (): WorkRow => ({
  from: "",
  to: "",
  position: "",
  agency: "",
  monthly_salary: "",
  salary_grade: "",
  appointment_status: "",
  is_government: "Y",
});

export const newPresentAssignment = (): PresentAssignment => ({
  position: "",
  designation: "",
  office: "",
  service: "",
  division: "",
  section: "",
  region: "",
  province: "",
  city_municipality: "",
  appointment_status: "",
  date_assigned: "",
});

export const newVoluntary = (): VoluntaryRow => ({
  organization: "",
  from: "",
  to: "",
  hours: "",
  nature: "",
});

export const newTraining = (): TrainingRow => ({
  title: "",
  from: "",
  to: "",
  hours: "",
  type: "",
  conducted_by: "",
});

export const emptyPds = (): PdsData => ({
  citizenship: "Filipino",
  dual_citizenship_by: "",
  dual_citizenship_country: "",
  height_m: "",
  weight_kg: "",
  blood_type: "",
  umid_number: "",
  philsys_number: "",
  agency_employee_no: "",
  telephone_number: "",
  permanent_address: {
    house_number: "",
    street: "",
    subdivision: "",
    barangay: "",
    city_municipality: "",
    province: "",
    zip_code: "",
  },
  spouse: {
    last_name: "",
    first_name: "",
    middle_name: "",
    suffix: "",
    occupation: "",
    employer: "",
    business_address: "",
    telephone: "",
  },
  children: [],
  education: EDUCATION_LEVELS.map((level) => newEducation(level)),
  eligibility: [],
  present_assignment: null,
  work_experience: [],
  voluntary_work: [],
  learning_development: [],
  special_skills: [],
  recognitions: [],
  memberships: [],
  questions: Object.fromEntries(
    PDS_QUESTIONS.map((q) => [q.key, { answer: false, details: "" }]),
  ),
  references: [
    { name: "", address: "", tel_no: "" },
    { name: "", address: "", tel_no: "" },
    { name: "", address: "", tel_no: "" },
  ],
});

// Merge saved data over defaults so older records without `pds` still open.
export const mergePds = (saved?: Partial<PdsData> | null): PdsData => {
  const base = emptyPds();
  if (!saved) return base;
  return {
    ...base,
    ...saved,
    permanent_address: {
      ...base.permanent_address,
      ...(saved.permanent_address ?? {}),
    },
    spouse: { ...base.spouse, ...(saved.spouse ?? {}) },
    questions: { ...base.questions, ...(saved.questions ?? {}) },
    education: saved.education?.length ? saved.education : base.education,
    references: saved.references?.length ? saved.references : base.references,
  };
};
