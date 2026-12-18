"use client";

import { useState } from "react";
import toast from "react-hot-toast";
import { Eye, Pencil, Plus, Trash2 } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { PdsPresentAssignment } from "./pds-present-assignment";
import {
  type PdsData,
  type EligibilityRow,
  BLOOD_TYPES,
  EDUCATION_LEVELS,
  ELIGIBILITY_LEVELS,
  TRAINING_TYPES,
  PDS_QUESTIONS,
  newEducation,
  newEligibility,
  newWork,
  newVoluntary,
  newTraining,
} from "./pds-types";

type Patch = (patch: Partial<PdsData>) => void;
interface SectionProps {
  pds: PdsData;
  onPdsChange: Patch;
}

const LABEL =
  "text-xs font-semibold uppercase text-slate-600 dark:text-slate-300";
const SELECT_PANEL =
  "z-[999] w-[--radix-select-trigger-width] !bg-slate-900 !border-slate-700 !opacity-100 !text-white shadow-xl";
const SELECT_ITEM = "!text-white focus:!bg-slate-700 focus:!text-white";

function Grid({
  children,
  cols = 2,
}: {
  children: React.ReactNode;
  cols?: 2 | 3;
}) {
  return (
    <div
      className={`grid grid-cols-1 gap-4 ${cols === 3 ? "sm:grid-cols-3" : "sm:grid-cols-2"}`}
    >
      {children}
    </div>
  );
}

function Heading({ children }: { children: React.ReactNode }) {
  return (
    <p className="pt-1 text-xs font-bold uppercase tracking-wide text-purple-600">
      {children}
    </p>
  );
}

function F({
  label,
  value,
  onChange,
  type = "text",
  placeholder,
  disabled,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  type?: string;
  placeholder?: string;
  disabled?: boolean;
}) {
  return (
    <div className="space-y-1.5">
      <Label className={LABEL}>{label}</Label>
      <Input
        type={type}
        placeholder={placeholder}
        disabled={disabled}
        value={value ?? ""}
        onChange={(e) => onChange(e.target.value)}
      />
    </div>
  );
}

function S({
  label,
  value,
  onChange,
  options,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  options: string[];
}) {
  return (
    <div className="space-y-1.5">
      <Label className={LABEL}>{label}</Label>
      <Select value={value ?? ""} onValueChange={onChange}>
        <SelectTrigger>
          <SelectValue placeholder="Select..." />
        </SelectTrigger>
        <SelectContent
          position="popper"
          sideOffset={4}
          className={SELECT_PANEL}
        >
          {options.map((o) => (
            <SelectItem key={o} value={o} className={SELECT_ITEM}>
              {o}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  );
}

/** Generic add/remove list used by every repeating PDS table. */
function RepeatList<T extends object>({
  rows,
  onRows,
  makeRow,
  addLabel,
  emptyText,
  render,
  removable = () => true,
}: {
  rows: T[];
  onRows: (rows: T[]) => void;
  makeRow: () => T;
  addLabel: string;
  emptyText?: string;
  render: (
    row: T,
    set: (patch: Partial<T>) => void,
    index: number,
  ) => React.ReactNode;
  removable?: (row: T, index: number) => boolean;
}) {
  const setAt = (i: number, patch: Partial<T>) =>
    onRows(rows.map((r, idx) => (idx === i ? { ...r, ...patch } : r)));

  return (
    <div className="space-y-3">
      {rows.length === 0 && emptyText && (
        <p className="rounded-md border border-dashed border-slate-300 px-4 py-6 text-center text-sm text-slate-500 dark:border-slate-700">
          {emptyText}
        </p>
      )}
      {rows.map((row, i) => (
        <div
          key={i}
          className="space-y-3 rounded-lg border border-slate-200 p-3 dark:border-slate-700"
        >
          {render(row, (p) => setAt(i, p), i)}
          {removable(row, i) && (
            <div className="flex justify-end">
              <Button
                type="button"
                size="sm"
                variant="ghost"
                onClick={() => onRows(rows.filter((_, x) => x !== i))}
              >
                <Trash2 className="mr-1 h-3.5 w-3.5" /> Remove
              </Button>
            </div>
          )}
        </div>
      ))}
      <Button
        type="button"
        size="sm"
        variant="outline"
        onClick={() => onRows([...rows, makeRow()])}
      >
        <Plus className="mr-1 h-4 w-4" /> {addLabel}
      </Button>
    </div>
  );
}

/* ── I. extra personal info ── */
export function PdsPersonalExtras({ pds, onPdsChange }: SectionProps) {
  const a = pds.permanent_address;
  const setAddr = (k: keyof typeof a, v: string) =>
    onPdsChange({ permanent_address: { ...a, [k]: v } });

  const addressFields: [keyof typeof a, string][] = [
    ["house_number", "House / Block / Lot No."],
    ["street", "Street"],
    ["subdivision", "Subdivision / Village"],
    ["barangay", "Barangay"],
    ["city_municipality", "City / Municipality"],
    ["province", "Province"],
    ["zip_code", "Zip Code"],
  ];

  return (
    <div className="space-y-4">
      <Heading>Citizenship & Physical</Heading>
      <Grid>
        <F
          label="Citizenship"
          value={pds.citizenship}
          onChange={(v) => onPdsChange({ citizenship: v })}
        />
        <S
          label="Dual Citizenship"
          value={pds.dual_citizenship_by}
          onChange={(v) => onPdsChange({ dual_citizenship_by: v })}
          options={["by birth", "by naturalization"]}
        />
      </Grid>
      {pds.dual_citizenship_by && (
        <F
          label="Country"
          value={pds.dual_citizenship_country}
          onChange={(v) => onPdsChange({ dual_citizenship_country: v })}
        />
      )}
      <Grid cols={3}>
        <F
          label="Height (m)"
          type="number"
          value={pds.height_m}
          onChange={(v) => onPdsChange({ height_m: v })}
        />
        <F
          label="Weight (kg)"
          type="number"
          value={pds.weight_kg}
          onChange={(v) => onPdsChange({ weight_kg: v })}
        />
        <S
          label="Blood Type"
          value={pds.blood_type}
          onChange={(v) => onPdsChange({ blood_type: v })}
          options={BLOOD_TYPES}
        />
      </Grid>
      <Grid>
        <F
          label="UMID ID No."
          value={pds.umid_number}
          onChange={(v) => onPdsChange({ umid_number: v })}
        />
        <F
          label="PhilSys No. (PSN)"
          value={pds.philsys_number}
          onChange={(v) => onPdsChange({ philsys_number: v })}
        />
        <F
          label="Agency Employee No."
          value={pds.agency_employee_no}
          onChange={(v) => onPdsChange({ agency_employee_no: v })}
        />
        <F
          label="Telephone No."
          value={pds.telephone_number}
          onChange={(v) => onPdsChange({ telephone_number: v })}
        />
      </Grid>

      <Heading>Permanent Address (Residential is in Contact Info)</Heading>
      <Grid>
        {addressFields.map(([key, label]) => (
          <F
            key={key}
            label={label}
            value={a[key]}
            onChange={(v) => setAddr(key, v)}
          />
        ))}
      </Grid>
    </div>
  );
}

/* ── II. spouse + children ── */
export function PdsSpouseChildren({ pds, onPdsChange }: SectionProps) {
  const s = pds.spouse;
  const setS = (k: keyof typeof s, v: string) =>
    onPdsChange({ spouse: { ...s, [k]: v } });

  const spouseFields: [keyof typeof s, string][] = [
    ["last_name", "Last Name"],
    ["first_name", "First Name"],
    ["middle_name", "Middle Name"],
    ["suffix", "Suffix"],
    ["occupation", "Occupation"],
    ["employer", "Employer / Business Name"],
    ["business_address", "Business Address"],
    ["telephone", "Telephone No."],
  ];

  return (
    <div className="space-y-4">
      <Heading>Spouse</Heading>
      <Grid>
        {spouseFields.map(([key, label]) => (
          <F
            key={key}
            label={label}
            value={s[key]}
            onChange={(v) => setS(key, v)}
          />
        ))}
      </Grid>

      <Heading>Children</Heading>
      <RepeatList
        rows={pds.children}
        onRows={(children) => onPdsChange({ children })}
        makeRow={() => ({ name: "", birthdate: "" })}
        addLabel="Add child"
        emptyText="No children listed."
        render={(r, set) => (
          <Grid>
            <F
              label="Full Name"
              value={r.name}
              onChange={(v) => set({ name: v })}
            />
            <F
              label="Date of Birth"
              type="date"
              value={r.birthdate}
              onChange={(v) => set({ birthdate: v })}
            />
          </Grid>
        )}
      />
    </div>
  );
}

/* ── III. Educational Background ── */
export function PdsEducation({ pds, onPdsChange }: SectionProps) {
  return (
    <div className="space-y-4">
      <p className="text-xs text-muted-foreground">
        Write the full school name. No abbreviations. Write "N/A" if not
        applicable.
      </p>
      <RepeatList
        rows={pds.education}
        onRows={(education) => onPdsChange({ education })}
        makeRow={() => newEducation("College")}
        addLabel="Add education entry"
        removable={(_, i) => i >= EDUCATION_LEVELS.length}
        render={(r, set) => (
          <>
            <S
              label="Level"
              value={r.level}
              onChange={(v) => set({ level: v })}
              options={EDUCATION_LEVELS}
            />
            <Grid>
              <F
                label="Name of School"
                value={r.school}
                onChange={(v) => set({ school: v })}
              />
              <F
                label="Basic Education / Degree / Course"
                value={r.course}
                onChange={(v) => set({ course: v })}
              />
              <F
                label="Period From (year)"
                value={r.period_from}
                onChange={(v) => set({ period_from: v })}
              />
              <F
                label="Period To (year)"
                value={r.period_to}
                onChange={(v) => set({ period_to: v })}
              />
              <F
                label="Highest Level / Units Earned"
                value={r.highest_level}
                onChange={(v) => set({ highest_level: v })}
              />
              <F
                label="Year Graduated"
                value={r.year_graduated}
                onChange={(v) => set({ year_graduated: v })}
              />
            </Grid>
            <F
              label="Scholarship / Academic Honors"
              value={r.honors}
              onChange={(v) => set({ honors: v })}
            />
          </>
        )}
      />
    </div>
  );
}

/* ── IV. Civil Service Eligibility ── */
type EligibilityDialogMode = "add" | "edit" | "view";

const showValue = (v?: string | null) => (v && v.trim() ? v : null);

export function PdsEligibility({ pds, onPdsChange }: SectionProps) {
  const [open, setOpen] = useState(false);
  const [mode, setMode] = useState<EligibilityDialogMode>("add");
  const [editIndex, setEditIndex] = useState<number | null>(null);
  const [draft, setDraft] = useState<EligibilityRow>(() => newEligibility());

  const rows = pds.eligibility;
  const readOnly = mode === "view";

  const openDialog = (
    m: EligibilityDialogMode,
    index: number | null = null,
  ) => {
    setMode(m);
    setEditIndex(index);
    setDraft(index === null ? newEligibility() : { ...rows[index] });
    setOpen(true);
  };

  const setDraftField = (patch: Partial<EligibilityRow>) =>
    setDraft((d) => ({ ...d, ...patch }));

  const save = () => {
    if (!draft.title?.trim()) {
      toast.error("Choose the Civil Service Eligibility Level.");
      return;
    }
    if (mode === "edit" && editIndex !== null) {
      onPdsChange({
        eligibility: rows.map((r, i) => (i === editIndex ? draft : r)),
      });
    } else {
      onPdsChange({ eligibility: [...rows, draft] });
    }
    setOpen(false);
  };

  const remove = (index: number) => {
    if (!window.confirm("Delete this eligibility?")) return;
    onPdsChange({ eligibility: rows.filter((_, i) => i !== index) });
  };

  const currentTitle = draft.title ?? "";
  const isLegacy =
    currentTitle !== "" &&
    !(ELIGIBILITY_LEVELS as readonly string[]).includes(currentTitle);

  const dialogTitle =
    mode === "add"
      ? "Create Civil Service Eligibility"
      : mode === "edit"
        ? "Edit Civil Service Eligibility"
        : "Civil Service Eligibility";

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-3">
        <p className="text-xs text-muted-foreground">
          Leave a field blank if Not Applicable (N/A).
        </p>
        <Button type="button" size="sm" onClick={() => openDialog("add")}>
          <Plus className="mr-1 h-4 w-4" /> Add
        </Button>
      </div>

      <div className="overflow-x-auto rounded-lg border border-slate-200 dark:border-slate-700">
        <table className="w-full min-w-[720px] text-left text-sm">
          <thead className="bg-slate-100 text-xs font-semibold text-slate-600 dark:bg-slate-800 dark:text-slate-300">
            <tr>
              <th className="px-3 py-2">Eligibility</th>
              <th className="px-3 py-2">Rating</th>
              <th className="px-3 py-2">Date of Exam</th>
              <th className="px-3 py-2">Place of Exam</th>
              <th className="px-3 py-2">License Number</th>
              <th className="px-3 py-2">Date of Validity</th>
              <th className="px-3 py-2 text-right">Actions</th>
            </tr>
          </thead>
          <tbody>
            {rows.length === 0 && (
              <tr>
                <td
                  colSpan={7}
                  className="px-3 py-8 text-center text-sm text-slate-500"
                >
                  No eligibility listed. Click Add to create one.
                </td>
              </tr>
            )}
            {rows.map((r, i) => (
              <tr
                key={i}
                className="border-t border-slate-100 dark:border-slate-800"
              >
                <td className="px-3 py-2 font-medium">
                  {showValue(r.title) ?? "—"}
                </td>
                <td className="px-3 py-2">{showValue(r.rating) ?? "—"}</td>
                <td className="px-3 py-2">{showValue(r.exam_date) ?? "—"}</td>
                <td className="px-3 py-2">{showValue(r.exam_place) ?? "—"}</td>
                <td className="px-3 py-2">
                  {showValue(r.license_number) ?? "—"}
                </td>
                <td className="px-3 py-2">
                  {showValue(r.license_validity) ?? (
                    <span className="text-xs italic text-red-400">
                      (NOT SET)
                    </span>
                  )}
                </td>
                <td className="px-3 py-2">
                  <div className="flex justify-end gap-1">
                    <Button
                      type="button"
                      size="sm"
                      variant="ghost"
                      aria-label="View eligibility"
                      onClick={() => openDialog("view", i)}
                    >
                      <Eye className="h-3.5 w-3.5" />
                    </Button>
                    <Button
                      type="button"
                      size="sm"
                      variant="ghost"
                      aria-label="Edit eligibility"
                      onClick={() => openDialog("edit", i)}
                    >
                      <Pencil className="h-3.5 w-3.5" />
                    </Button>
                    <Button
                      type="button"
                      size="sm"
                      variant="ghost"
                      aria-label="Delete eligibility"
                      className="text-red-500 hover:text-red-600"
                      onClick={() => remove(i)}
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </Button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <p className="text-xs text-muted-foreground">
        Showing {rows.length} {rows.length === 1 ? "item" : "items"}.
      </p>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-xl">
          <DialogHeader>
            <DialogTitle>{dialogTitle}</DialogTitle>
            <DialogDescription>
              Leave it blank if Not Applicable (N/A).
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4">
            <div className="space-y-1.5">
              <Label className={LABEL}>
                Civil Service Eligibility Level
                <span className="ml-0.5 text-red-500">*</span>
              </Label>
              <Select
                disabled={readOnly}
                value={currentTitle}
                onValueChange={(v) => setDraftField({ title: v })}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select Level of Civil Service" />
                </SelectTrigger>
                <SelectContent
                  position="popper"
                  sideOffset={4}
                  className={`max-h-72 ${SELECT_PANEL}`}
                >
                  {isLegacy && (
                    <SelectItem value={currentTitle} className={SELECT_ITEM}>
                      {currentTitle} (old value)
                    </SelectItem>
                  )}
                  {ELIGIBILITY_LEVELS.map((o) => (
                    <SelectItem key={o} value={o} className={SELECT_ITEM}>
                      {o}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <F
              label="Rating"
              disabled={readOnly}
              placeholder="Leave it blank if Not Applicable (N/A)"
              value={draft.rating}
              onChange={(v) => setDraftField({ rating: v })}
            />
            <F
              label="Place of Examination / Conferment"
              disabled={readOnly}
              placeholder="Specify here (Leave it blank if Not Applicable (N/A))"
              value={draft.exam_place}
              onChange={(v) => setDraftField({ exam_place: v })}
            />
            <F
              label="License Number"
              disabled={readOnly}
              placeholder="Leave it blank if Not Applicable (N/A)"
              value={draft.license_number}
              onChange={(v) => setDraftField({ license_number: v })}
            />
            <Grid>
              <F
                label="Date of Exam / Conferment"
                type="date"
                disabled={readOnly}
                value={draft.exam_date}
                onChange={(v) => setDraftField({ exam_date: v })}
              />
              <F
                label="License Date Valid"
                type="date"
                disabled={readOnly}
                value={draft.license_validity}
                onChange={(v) => setDraftField({ license_validity: v })}
              />
            </Grid>

            <div className="flex justify-end gap-2 pt-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => setOpen(false)}
              >
                {readOnly ? "Close" : "Cancel"}
              </Button>
              {!readOnly && (
                <Button
                  type="button"
                  className="bg-green-600 text-white hover:bg-green-700"
                  onClick={save}
                >
                  Save
                </Button>
              )}
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}

/* ── V. Work Experience ── */
export function PdsWork({ pds, onPdsChange }: SectionProps) {
  return (
    <div className="space-y-3">
      <PdsPresentAssignment pds={pds} onPdsChange={onPdsChange} />

      <p className="pt-4 text-sm font-bold text-slate-800 dark:text-slate-100">
        Service Record / Work Experience
      </p>
      <p className="text-xs text-muted-foreground">
        Include private employment. Start from the most recent. Write the full
        position title and agency or company name.
      </p>
      <RepeatList
        rows={pds.work_experience}
        onRows={(work_experience) => onPdsChange({ work_experience })}
        makeRow={newWork}
        addLabel="Add work experience"
        emptyText="No work experience listed."
        render={(r, set) => (
          <Grid>
            <F
              label="From"
              type="date"
              value={r.from}
              onChange={(v) => set({ from: v })}
            />
            <F
              label="To (blank = Present)"
              type="date"
              value={r.to}
              onChange={(v) => set({ to: v })}
            />
            <F
              label="Position Title"
              value={r.position}
              onChange={(v) => set({ position: v })}
            />
            <F
              label="Department / Agency / Company"
              value={r.agency}
              onChange={(v) => set({ agency: v })}
            />
            <F
              label="Monthly Salary"
              type="number"
              value={r.monthly_salary}
              onChange={(v) => set({ monthly_salary: v })}
            />
            <F
              label="Salary Grade & Step (e.g. 11-1)"
              value={r.salary_grade}
              onChange={(v) => set({ salary_grade: v })}
            />
            <F
              label="Status of Appointment"
              value={r.appointment_status}
              onChange={(v) => set({ appointment_status: v })}
            />
            <S
              label="Government Service?"
              value={r.is_government === "Y" ? "Yes" : "No"}
              onChange={(v) => set({ is_government: v === "Yes" ? "Y" : "N" })}
              options={["Yes", "No"]}
            />
          </Grid>
        )}
      />
    </div>
  );
}

/* ── VI + VII. Voluntary Work and Learning & Development ── */
export function PdsVoluntaryAndTraining({ pds, onPdsChange }: SectionProps) {
  return (
    <div className="space-y-6">
      <div className="space-y-3">
        <Heading>Voluntary Work</Heading>
        <RepeatList
          rows={pds.voluntary_work}
          onRows={(voluntary_work) => onPdsChange({ voluntary_work })}
          makeRow={newVoluntary}
          addLabel="Add voluntary work"
          emptyText="None listed."
          render={(r, set) => (
            <Grid>
              <F
                label="Organization Name & Address"
                value={r.organization}
                onChange={(v) => set({ organization: v })}
              />
              <F
                label="Number of Hours"
                type="number"
                value={r.hours}
                onChange={(v) => set({ hours: v })}
              />
              <F
                label="From"
                type="date"
                value={r.from}
                onChange={(v) => set({ from: v })}
              />
              <F
                label="To"
                type="date"
                value={r.to}
                onChange={(v) => set({ to: v })}
              />
              <F
                label="Position / Nature of Work"
                value={r.nature}
                onChange={(v) => set({ nature: v })}
              />
            </Grid>
          )}
        />
      </div>

      <div className="space-y-3">
        <Heading>Learning & Development (Trainings)</Heading>
        <RepeatList
          rows={pds.learning_development}
          onRows={(learning_development) =>
            onPdsChange({ learning_development })
          }
          makeRow={newTraining}
          addLabel="Add training"
          emptyText="None listed."
          render={(r, set) => (
            <Grid>
              <F
                label="Title (full, no abbreviations)"
                value={r.title}
                onChange={(v) => set({ title: v })}
              />
              <S
                label="Type of L&D"
                value={r.type}
                onChange={(v) => set({ type: v })}
                options={TRAINING_TYPES}
              />
              <F
                label="From"
                type="date"
                value={r.from}
                onChange={(v) => set({ from: v })}
              />
              <F
                label="To"
                type="date"
                value={r.to}
                onChange={(v) => set({ to: v })}
              />
              <F
                label="Number of Hours"
                type="number"
                value={r.hours}
                onChange={(v) => set({ hours: v })}
              />
              <F
                label="Conducted / Sponsored By"
                value={r.conducted_by}
                onChange={(v) => set({ conducted_by: v })}
              />
            </Grid>
          )}
        />
      </div>
    </div>
  );
}

/* ── VIII. Other Information, Q34–40, References ── */
export function PdsOtherInfo({ pds, onPdsChange }: SectionProps) {
  const textList = (
    title: string,
    key: "special_skills" | "recognitions" | "memberships",
    label: string,
  ) => (
    <div className="space-y-3">
      <Heading>{title}</Heading>
      <RepeatList
        rows={pds[key]}
        onRows={(rows) => onPdsChange({ [key]: rows } as Partial<PdsData>)}
        makeRow={() => ({ value: "" })}
        addLabel={`Add ${label}`}
        render={(r, set) => (
          <F
            label={label}
            value={r.value}
            onChange={(v) => set({ value: v })}
          />
        )}
      />
    </div>
  );

  const setQ = (
    key: string,
    patch: Partial<{ answer: boolean; details: string }>,
  ) =>
    onPdsChange({
      questions: {
        ...pds.questions,
        [key]: { ...pds.questions[key], ...patch },
      },
    });

  return (
    <div className="space-y-6">
      {textList("Special Skills & Hobbies", "special_skills", "Skill / Hobby")}
      {textList(
        "Non-Academic Distinctions / Recognition",
        "recognitions",
        "Recognition",
      )}
      {textList(
        "Membership in Association / Organization",
        "memberships",
        "Membership",
      )}

      <div className="space-y-3">
        <Heading>Questions (34–40)</Heading>
        {PDS_QUESTIONS.map((q) => {
          const state = pds.questions[q.key] ?? { answer: false, details: "" };
          return (
            <div
              key={q.key}
              className="space-y-2 rounded-lg border border-slate-200 p-3 dark:border-slate-700"
            >
              <div className="flex items-start gap-2">
                <Checkbox
                  id={`q_${q.key}`}
                  checked={state.answer}
                  onCheckedChange={(v) => setQ(q.key, { answer: !!v })}
                />
                <Label
                  htmlFor={`q_${q.key}`}
                  className="text-sm font-normal leading-snug"
                >
                  {q.label}{" "}
                  <span className="text-slate-400">(check = YES)</span>
                </Label>
              </div>
              {state.answer && (
                <F
                  label="If YES, give details"
                  value={state.details}
                  onChange={(v) => setQ(q.key, { details: v })}
                />
              )}
            </div>
          );
        })}
      </div>

      <div className="space-y-3">
        <Heading>References (3 persons not related to you)</Heading>
        <RepeatList
          rows={pds.references}
          onRows={(references) => onPdsChange({ references })}
          makeRow={() => ({ name: "", address: "", tel_no: "" })}
          addLabel="Add reference"
          render={(r, set) => (
            <Grid cols={3}>
              <F
                label="Name"
                value={r.name}
                onChange={(v) => set({ name: v })}
              />
              <F
                label="Address"
                value={r.address}
                onChange={(v) => set({ address: v })}
              />
              <F
                label="Tel. No."
                value={r.tel_no}
                onChange={(v) => set({ tel_no: v })}
              />
            </Grid>
          )}
        />
      </div>
    </div>
  );
}
