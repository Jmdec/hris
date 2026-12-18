"use client";

import { useEffect, useRef, useState } from "react";
import toast from "react-hot-toast";
import { LoaderCircle, RotateCcw, Trash2, Upload } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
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
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  OfficeSelectField,
  PlantillaPaySection,
  PayrollDetailsSection,
} from "./employee-assignment-fields";
import {
  EMPLOYEE_ALLOWANCE_TYPES,
  EMPLOYEE_STATUSES,
  EMPLOYMENT_TYPES,
  EXPIRING_EMPLOYMENT_TYPES,
  getDepartmentCode,
  LGU_DEPARTMENTS,
  NON_GSIS_EMPLOYMENT_TYPES,
  SALN_STATUSES,
  type EmployeeFormData,
  type PositionHistoryEntry,
} from "./employee-types";
import { AllowancesAndLoansSection } from "./employee-pay-items";
import { Button } from "@/components/ui/button";
import {
  EmployeeImageViewer,
  EmployeePrivateImage,
  type EmployeeFileType,
} from "./employee-media";
import {
  PdsPersonalExtras,
  PdsSpouseChildren,
  PdsEducation,
  PdsEligibility,
  PdsWork,
  PdsVoluntaryAndTraining,
  PdsOtherInfo,
} from "./pds-sections";
import { mergePds, type PdsData } from "./pds-types";

const MAX_EMPLOYEE_IMAGE_SIZE =
  (Number(process.env.NEXT_PUBLIC_EMPLOYEE_IMAGE_MAX_KB) || 5120) * 1024;
const MAX_EMPLOYEE_IMAGE_SIZE_MB = MAX_EMPLOYEE_IMAGE_SIZE / (1024 * 1024);

interface Props {
  data: EmployeeFormData;
  onChange: (
    field: keyof EmployeeFormData,
    value: string | boolean | PositionHistoryEntry[],
  ) => void;
  showPositionChangeSection?: boolean;

  /** PDS (CS Form 212) data: repeating sections, spouse/children, Q34-40, etc. */
  pds?: PdsData;
  onPdsChange: (patch: Partial<PdsData>) => void;

  /** Toggling / amount-typing for one allowance type at a time. */
  onAllowanceChange: (
    key: string,
    patch: Partial<{ checked: boolean; amount: string }>,
  ) => void;
  /** field names the caller marked invalid (missing/required) after a failed submit attempt */
  errors?: Partial<Record<keyof EmployeeFormData, boolean>>;
  employeeId?: number | null;
  profileImageFile: File | null;
  signatureFile: File | null;
  profileImageRemoved: boolean;
  signatureRemoved: boolean;
  uploadingFiles: boolean;
  onProfileImageChange: (file: File | null) => void;
  onSignatureChange: (file: File | null) => void;
  onRemoveProfileImage: () => void;
  onRemoveSignature: () => void;
  onRestoreProfileImage: () => void;
  onRestoreSignature: () => void;
}

// Which fields live under which tab — used to flag a tab red if one of its
// fields failed validation. Tabs not listed here (PDS tabs) never error.
const SECTION_FIELDS: Record<string, (keyof EmployeeFormData)[]> = {
  employee: [
    "id_number",
    "department",
    "employment_type",
    "position",
    "date_hired",
    "original_appointment_date",
    "latest_appointment_date",
    "appointment_expiry_date",
    "status",
    "salary",
    "de_minimis",
    "last_name",
    "first_name",
    "nickname",
    "middle_name",
    "suffix",
    "birthday",
    "birthplace",
    "civil_status",
    "gender",
  ],
  payroll: [
    "payroll_group",
    "work_schedule",
    "biometric_id",
    "bank_name",
    "bank_account_number",
  ],
  allowances: [],
  government: [
    "gsis_bp_number",
    "csc_eligibility",
    "saln_status",
    "saln_year",
    "sss_number",
    "philhealth_number",
    "pagibig_number",
    "tin_number",
  ],
  family: [
    "m_last_name",
    "m_first_name",
    "m_middle_name",
    "m_suffix",
    "f_last_name",
    "f_first_name",
    "f_middle_name",
    "f_suffix",
  ],
  contact: [
    "mobile_number",
    "email_address",
    "emergency_contact_name",
    "emergency_contact_mobile_number",
    "house_number",
    "street",
    "village",
    "subdivision",
    "barangay",
    "region",
    "province",
    "city_municipality",
    "zip_code",
  ],
};

// Sidebar navigation: grouped so the PDS (CS Form 212) sections and the
// agency-side records are clearly separate.
const TAB_GROUPS: { title: string; tabs: [string, string][] }[] = [
  {
    title: "Personal Data Sheet",
    tabs: [
      ["employee", "I. Personal"],
      ["family", "II. Family"],
      ["education", "III. Education"],
      ["eligibility", "IV. Eligibility"],
      ["work", "V. Work Experience"],
      ["learning", "VI–VII. Voluntary / L&D"],
      ["other", "VIII. Other Info"],
      ["payroll", "Payroll Details"],
    ],
  },
  {
    title: "Agency Records",
    tabs: [
      ["government", "Gov IDs"],
      ["contact", "Contact"],
      ["allowances", "Allowances"],
    ],
  },
];

// ─── building blocks ──

const SELECT_CONTENT_CLASS =
  "z-[999] w-[--radix-select-trigger-width] !bg-slate-900 !border-slate-700 !opacity-100 !text-white shadow-xl";
const SELECT_ITEM_CLASS = "!text-white focus:!bg-slate-700 focus:!text-white";

function Field({
  label,
  field,
  data,
  onChange,
  required,
  invalid,
  type = "text",
  min,
  step,
  placeholder,
}: {
  label: string;
  field: keyof EmployeeFormData;
  data: EmployeeFormData;
  onChange: Props["onChange"];
  required?: boolean;
  invalid?: boolean;
  type?: string;
  min?: number;
  step?: string;
  placeholder?: string;
}) {
  return (
    <div className="space-y-1.5">
      <Label className="text-xs font-semibold text-slate-600 dark:text-slate-300">
        {label}
        {required && <span className="ml-0.5 text-red-500">*</span>}
      </Label>
      <Input
        type={type}
        min={min}
        step={step}
        placeholder={placeholder}
        value={(data[field] as string) ?? ""}
        onChange={(e) => onChange(field, e.target.value)}
        className={invalid ? "border-red-400 focus-visible:ring-red-400" : ""}
      />
    </div>
  );
}

function SelectField({
  label,
  field,
  data,
  onChange,
  options,
  required,
  invalid,
}: {
  label: string;
  field: keyof EmployeeFormData;
  data: EmployeeFormData;
  onChange: Props["onChange"];
  options: string[];
  required?: boolean;
  invalid?: boolean;
}) {
  return (
    <div className="space-y-1.5">
      <Label className="text-xs font-semibold text-slate-600 dark:text-slate-300">
        {label}
        {required && <span className="ml-0.5 text-red-500">*</span>}
      </Label>
      <Select
        value={(data[field] as string) ?? ""}
        onValueChange={(v) => onChange(field, v)}
      >
        <SelectTrigger className={invalid ? "border-red-400" : ""}>
          <SelectValue placeholder="Select..." />
        </SelectTrigger>
        {/* `!` prefix forces these classes to win over select.tsx defaults */}
        <SelectContent
          position="popper"
          sideOffset={4}
          className={SELECT_CONTENT_CLASS}
        >
          {options.map((o) => (
            <SelectItem key={o} value={o} className={SELECT_ITEM_CLASS}>
              {o}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  );
}

// Nickname choices come from the employee's FIRST NAME only.
// "Maria Krissa" -> ["Maria", "Krissa"], "John" -> ["John"]
const getNicknameOptions = (firstName?: string | null): string[] =>
  Array.from(
    new Set(
      String(firstName ?? "")
        .trim()
        .split(/\s+/)
        .filter(Boolean),
    ),
  );

function NicknameField({
  data,
  onChange,
}: {
  data: EmployeeFormData;
  onChange: Props["onChange"];
}) {
  const options = getNicknameOptions(data.first_name);
  const current = (data.nickname as string) ?? "";

  // If the first name changes and the chosen nickname no longer exists, clear it.
  useEffect(() => {
    if (current && !options.includes(current)) onChange("nickname", "");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [data.first_name]);

  return (
    <div className="space-y-1.5">
      <Label className="text-xs font-semibold text-slate-600 dark:text-slate-300">
        Nickname
      </Label>
      <Select
        disabled={options.length === 0}
        value={current}
        onValueChange={(v) => onChange("nickname", v)}
      >
        <SelectTrigger>
          <SelectValue
            placeholder={
              options.length ? "Select nickname" : "Enter first name first"
            }
          />
        </SelectTrigger>
        <SelectContent
          position="popper"
          sideOffset={4}
          className={SELECT_CONTENT_CLASS}
        >
          {options.map((name) => (
            <SelectItem key={name} value={name} className={SELECT_ITEM_CLASS}>
              {name}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  );
}

function SubHeading({ children }: { children: React.ReactNode }) {
  return (
    <p className="text-sm font-bold tracking-tight text-slate-800 dark:text-slate-100">
      {children}
    </p>
  );
}

/** A titled card. Every group of related fields lives in one of these. */
function Section({
  title,
  hint,
  children,
}: {
  title: string;
  hint?: string;
  children: React.ReactNode;
}) {
  return (
    <section className="space-y-4 rounded-xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-700 dark:bg-slate-900/40">
      <div className="space-y-0.5 border-b border-slate-100 pb-3 dark:border-slate-800">
        <SubHeading>{title}</SubHeading>
        {hint && <p className="text-xs text-muted-foreground">{hint}</p>}
      </div>
      {children}
    </section>
  );
}

function Row({
  children,
  cols = 3,
}: {
  children: React.ReactNode;
  cols?: 2 | 3 | 4;
}) {
  const map = {
    2: "sm:grid-cols-2",
    3: "sm:grid-cols-2 lg:grid-cols-3",
    4: "sm:grid-cols-2 lg:grid-cols-4",
  } as const;

  return (
    <div className={`grid grid-cols-1 gap-4 ${map[cols]}`}>{children}</div>
  );
}

function DepartmentSelectField({
  data,
  onChange,
  invalid,
}: {
  data: EmployeeFormData;
  onChange: Props["onChange"];
  invalid?: boolean;
}) {
  const current = String(data.department ?? "");
  // Old department text that isn't in the list: still show it so it isn't lost.
  const isLegacy =
    current !== "" && !LGU_DEPARTMENTS.some((d) => d.name === current);

  return (
    <div className="space-y-1.5">
      <Label className="text-xs font-semibold text-slate-600 dark:text-slate-300">
        Department<span className="ml-0.5 text-red-500">*</span>
      </Label>
      <Select value={current} onValueChange={(v) => onChange("department", v)}>
        <SelectTrigger
          className={`${invalid ? "border-red-400" : ""} [&>span]:truncate`}
          title={current}
        >
          {/* Code lang ang ipinapakita sa trigger para hindi putol */}
          <SelectValue placeholder="Select department...">
            {current ? (
              <span className="font-semibold">
                {isLegacy ? current : getDepartmentCode(current)}
              </span>
            ) : undefined}
          </SelectValue>
        </SelectTrigger>
        <SelectContent
          position="popper"
          side="bottom"
          sideOffset={4}
          align="start"
          avoidCollisions={false}
          className="z-[999] max-h-56 !w-[360px] max-w-[calc(100vw-4rem)] !bg-slate-900 !border-slate-700 !opacity-100 !text-white shadow-xl"
        >
          {isLegacy && (
            <SelectItem value={current} className={SELECT_ITEM_CLASS}>
              {current} (old value)
            </SelectItem>
          )}
          {LGU_DEPARTMENTS.map((d) => (
            <SelectItem
              key={d.code}
              value={d.name}
              className={SELECT_ITEM_CLASS}
            >
              <span className="flex w-full items-baseline gap-3">
                <span className="w-14 shrink-0 text-xs font-bold tracking-wide text-sky-300">
                  {d.code}
                </span>
                <span
                  className="min-w-0 flex-1 truncate text-sm text-slate-100"
                  title={d.name}
                >
                  {d.name}
                </span>
              </span>
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  );
}

function AppointmentSection({
  data,
  onChange,
  invalidExpiry,
}: {
  data: EmployeeFormData;
  onChange: Props["onChange"];
  invalidExpiry?: boolean;
}) {
  const needsExpiry = EXPIRING_EMPLOYMENT_TYPES.includes(
    String(data.employment_type ?? ""),
  );

  return (
    <Section title="Appointment">
      <Row>
        <Field
          label="Original Appointment"
          field="original_appointment_date"
          data={data}
          onChange={onChange}
          type="date"
        />
        <Field
          label="Latest Appointment"
          field="latest_appointment_date"
          data={data}
          onChange={onChange}
          type="date"
        />
        {needsExpiry && (
          <Field
            label="Appointment / Contract Expiry"
            field="appointment_expiry_date"
            data={data}
            onChange={onChange}
            required
            invalid={invalidExpiry}
            type="date"
          />
        )}
      </Row>
    </Section>
  );
}

function PositionChangeSection({
  data,
  onChange,
}: {
  data: EmployeeFormData;
  onChange: Props["onChange"];
}) {
  const action = data.position_action || "";
  const [historyOpen, setHistoryOpen] = useState(false);
  const positionHistory = [...(data.position_history ?? [])].sort((a, b) =>
    b.effective_date.localeCompare(a.effective_date),
  );

  return (
    <Section title="Position Change">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex gap-2">
          <Button
            type="button"
            size="sm"
            variant={action === "Promote" ? "default" : "outline"}
            onClick={() => onChange("position_action", "Promote")}
          >
            Promote
          </Button>
          <Button
            type="button"
            size="sm"
            variant={action === "Demote" ? "default" : "outline"}
            onClick={() => onChange("position_action", "Demote")}
          >
            Demote
          </Button>
        </div>

        <Button
          type="button"
          size="sm"
          variant="outline"
          onClick={() => setHistoryOpen(true)}
        >
          Position History
          <span className="ml-2 rounded-full bg-slate-100 px-2 py-0.5 text-xs dark:bg-slate-800">
            {positionHistory.length}
          </span>
        </Button>

        <Dialog open={historyOpen} onOpenChange={setHistoryOpen}>
          <DialogContent className="max-h-[85vh] overflow-y-auto sm:max-w-xl">
            <DialogHeader>
              <DialogTitle>Position History Log</DialogTitle>
              <DialogDescription>
                Previous promotions and demotions for this employee.
              </DialogDescription>
            </DialogHeader>
            {positionHistory.length ? (
              <div className="space-y-3">
                {positionHistory.map((entry, index) => (
                  <div
                    key={`${entry.action}-${entry.new_position}-${entry.effective_date}-${index}`}
                    className="flex items-center justify-between gap-4 rounded-md border border-slate-200 bg-white px-4 py-3 dark:border-slate-700 dark:bg-slate-950"
                  >
                    <div className="min-w-0">
                      <span
                        className={`inline-flex rounded-full px-2 py-0.5 text-xs font-semibold ${
                          entry.action === "Promote"
                            ? "bg-green-100 text-green-700 dark:bg-green-900/40 dark:text-green-300"
                            : "bg-amber-100 text-amber-700 dark:bg-amber-900/40 dark:text-amber-300"
                        }`}
                      >
                        {entry.action}
                      </span>
                      <p className="mt-1 break-words font-medium text-slate-800 dark:text-slate-100">
                        {entry.old_position || "Unknown position"}
                        <span
                          className="mx-2 text-slate-400"
                          aria-hidden="true"
                        >
                          →
                        </span>
                        {entry.new_position}
                      </p>
                    </div>
                    <time
                      dateTime={entry.effective_date}
                      className="shrink-0 text-sm text-slate-500 dark:text-slate-400"
                    >
                      {new Date(
                        `${entry.effective_date}T00:00:00`,
                      ).toLocaleDateString("en-US", {
                        month: "short",
                        day: "numeric",
                        year: "numeric",
                      })}
                    </time>
                  </div>
                ))}
              </div>
            ) : (
              <p className="rounded-md border border-dashed border-slate-300 px-4 py-8 text-center text-sm text-slate-500 dark:border-slate-700 dark:text-slate-400">
                No position history has been recorded yet.
              </p>
            )}
          </DialogContent>
        </Dialog>
      </div>

      <Row cols={2}>
        <Field
          label="New Position"
          field="new_position"
          data={data}
          onChange={onChange}
        />
        <Field
          label={action ? `${action} Date` : "Date Promoted / Demoted"}
          field="position_effective_date"
          data={data}
          onChange={onChange}
          type="date"
        />
      </Row>
    </Section>
  );
}

function EmployeeUploadField({
  label,
  fileType,
  accept,
  employeeId,
  storagePath,
  firstName,
  file,
  removed,
  uploading,
  onFileChange,
  onRemove,
  onRestore,
}: {
  label: string;
  fileType: EmployeeFileType;
  accept: string;
  employeeId?: number | null;
  storagePath?: string | null;
  firstName: string;
  file: File | null;
  removed: boolean;
  uploading: boolean;
  onFileChange: (file: File | null) => void;
  onRemove: () => void;
  onRestore: () => void;
}) {
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const inputId = `employee-${fileType}-upload`;
  const isProfileImage = fileType === "profile-image";

  useEffect(() => {
    if (!file) {
      setPreviewUrl(null);
      return;
    }

    const url = URL.createObjectURL(file);
    setPreviewUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [file]);

  const handleFileChange = (
    selected: File | undefined,
    input: HTMLInputElement,
  ) => {
    input.value = "";
    if (!selected) return;

    const allowedTypes = isProfileImage
      ? ["image/jpeg", "image/png", "image/webp"]
      : ["image/jpeg", "image/png"];
    if (!allowedTypes.includes(selected.type)) {
      toast.error(
        isProfileImage
          ? "Choose a JPG, PNG, or WEBP profile image."
          : "Choose a JPG or PNG signature image.",
      );
      return;
    }

    if (selected.size > MAX_EMPLOYEE_IMAGE_SIZE) {
      toast.error(
        `Each employee image must be ${MAX_EMPLOYEE_IMAGE_SIZE_MB} MB or smaller.`,
      );
      return;
    }

    onFileChange(selected);
  };

  const hasCurrentFile = Boolean(storagePath) && !removed;
  const showSavedFile = hasCurrentFile && !file;

  return (
    <div className="space-y-2">
      <Label
        htmlFor={inputId}
        className="text-xs font-semibold text-slate-600 dark:text-slate-300"
      >
        {label}
      </Label>
      <div className="flex flex-col items-center gap-3 rounded-lg border border-slate-200 p-3 text-center dark:border-slate-700">
        <div
          className={`relative flex shrink-0 items-center justify-center overflow-hidden ${
            isProfileImage
              ? "h-24 w-24 rounded-full bg-blue-100 text-2xl font-bold text-blue-700 dark:bg-blue-950 dark:text-blue-300"
              : "h-20 w-full rounded-md border border-dashed border-slate-300 bg-slate-50 text-xs text-slate-500 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-400"
          }`}
        >
          {file && previewUrl ? (
            isProfileImage ? (
              <EmployeeImageViewer
                src={previewUrl}
                alt={`${label} preview`}
                downloadName={file?.name}
                className="absolute inset-0"
              >
                <img
                  src={previewUrl}
                  alt={`${label} preview`}
                  className="h-full w-full object-contain"
                />
              </EmployeeImageViewer>
            ) : (
              <img
                src={previewUrl}
                alt={`${label} preview`}
                className="h-full w-full object-contain"
              />
            )
          ) : (
            <>
              {isProfileImage ? (
                <span>{firstName.trim().charAt(0).toUpperCase() || "?"}</span>
              ) : (
                <span>No signature uploaded</span>
              )}
              {showSavedFile && employeeId && (
                <EmployeePrivateImage
                  employeeId={employeeId}
                  fileType={fileType}
                  storagePath={storagePath}
                  alt={`${label} preview`}
                  className="absolute inset-0 h-full w-full object-contain"
                  viewable={isProfileImage}
                />
              )}
            </>
          )}
        </div>

        <div className="flex min-w-0 flex-wrap items-center justify-center gap-2">
          <input
            ref={fileInputRef}
            id={inputId}
            type="file"
            accept={accept}
            className="hidden"
            disabled={uploading}
            onChange={(event) => {
              const input = event.currentTarget;
              handleFileChange(input.files?.[0], input);
            }}
          />
          <Button
            type="button"
            size="sm"
            variant="outline"
            aria-label={`Upload or replace ${label.toLowerCase()}`}
            disabled={uploading}
            onClick={() => fileInputRef.current?.click()}
          >
            <Upload className="mr-2 h-4 w-4" />
            {file || hasCurrentFile ? "Replace" : "Upload"}
          </Button>

          {removed ? (
            <Button
              type="button"
              size="sm"
              variant="ghost"
              disabled={uploading}
              onClick={onRestore}
            >
              <RotateCcw className="mr-1 h-3.5 w-3.5" />
              Undo remove
            </Button>
          ) : (
            (file || hasCurrentFile) && (
              <Button
                type="button"
                size="sm"
                variant="ghost"
                disabled={uploading}
                onClick={onRemove}
                aria-label={`Remove ${label.toLowerCase()}`}
              >
                <Trash2 className="mr-1 h-3.5 w-3.5" />
                Remove
              </Button>
            )
          )}
        </div>

        {file && (
          <span className="max-w-full truncate text-xs text-slate-500 dark:text-slate-400">
            {file.name}
          </span>
        )}

        {uploading && file && (
          <span
            className="inline-flex items-center gap-1 text-xs text-blue-600"
            role="status"
          >
            <LoaderCircle className="h-3.5 w-3.5 animate-spin" />
            Uploading...
          </span>
        )}
      </div>
      <p className="text-xs text-muted-foreground">
        {isProfileImage
          ? `JPG, PNG, or WEBP. Max ${MAX_EMPLOYEE_IMAGE_SIZE_MB} MB.`
          : `PNG or JPG. Max ${MAX_EMPLOYEE_IMAGE_SIZE_MB} MB.`}
      </p>
    </div>
  );
}

/**
 * Employee Masterfile form, landscape layout: a vertical sidebar of sections
 * on the left, and a scrollable card-based content area on the right.
 * Sections follow the Personal Data Sheet (CS Form 212): I Personal,
 * II Family, III Education, IV Eligibility, V Work Experience,
 * VI–VII Voluntary Work / L&D, VIII Other Information. Agency-side data
 * (Gov IDs, Contact, Allowances) has its own group.
 *
 * NOTE: this component fills the height of its parent, so the parent
 * (the dialog body) must have a fixed height and `min-h-0 flex-1`.
 */
export function EmployeeForm({
  data,
  onChange,
  pds: pdsProp,
  onPdsChange,
  onAllowanceChange,
  errors = {},
  showPositionChangeSection = false,
  employeeId,
  profileImageFile,
  signatureFile,
  profileImageRemoved,
  signatureRemoved,
  uploadingFiles,
  onProfileImageChange,
  onSignatureChange,
  onRemoveProfileImage,
  onRemoveSignature,
  onRestoreProfileImage,
  onRestoreSignature,
}: Props & { showPositionChangeSection?: boolean }) {
  // Always a complete object, even if the parent forgot to pass `pds`.
  const pds = mergePds(pdsProp ?? (data as any).pds);
  const invalid = (f: keyof EmployeeFormData) => !!errors[f];
  const sectionHasError = (section: string) =>
    (SECTION_FIELDS[section] ?? []).some((f) => errors[f]);

  const isGsis = !NON_GSIS_EMPLOYMENT_TYPES.includes(
    String(data.employment_type ?? ""),
  );

  return (
    <Tabs
      defaultValue="employee"
      orientation="vertical"
      className="flex h-full w-full"
    >
      {/* ── Left sidebar ── */}
      <TabsList className="flex h-full w-56 shrink-0 flex-col items-stretch justify-start gap-0 overflow-y-auto rounded-none border-r border-slate-200 bg-slate-50 p-3 dark:border-slate-700 dark:bg-slate-900 lg:w-64">
        {TAB_GROUPS.map((group) => (
          <div key={group.title} className="mb-4 space-y-0.5">
            <p className="px-3 pb-1.5 pt-1 text-xs font-semibold text-slate-400">
              {group.title}
            </p>
            {group.tabs.map(([value, label]) => (
              <TabsTrigger
                key={value}
                value={value}
                className={`w-full justify-start whitespace-normal rounded-lg px-3 py-2 text-left text-sm font-medium text-slate-600 data-[state=active]:bg-white data-[state=active]:text-blue-700 data-[state=active]:shadow-sm ${
                  sectionHasError(value) ? "!text-red-500" : ""
                }`}
              >
                <span className="flex-1">{label}</span>
                {sectionHasError(value) && (
                  <span className="ml-2 h-2 w-2 shrink-0 rounded-full bg-red-500" />
                )}
              </TabsTrigger>
            ))}
          </div>
        ))}
      </TabsList>

      {/* ── Right content (scrolls on its own) ── */}
      <div className="h-full min-w-0 flex-1 overflow-y-auto bg-slate-50/60 p-6 dark:bg-transparent">
        {/* ── I. Personal Information (+ employment record) ── */}
        <TabsContent value="employee" className="mt-0">
          <div className="grid gap-5 lg:grid-cols-[240px_minmax(0,1fr)]">
            {/* Photo + signature */}
            <div className="min-w-0">
              <Section title="Photo & signature" hint="Optional.">
                <EmployeeUploadField
                  label="Profile image"
                  fileType="profile-image"
                  accept=".jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp"
                  employeeId={employeeId}
                  storagePath={data.profile_image_path}
                  firstName={data.first_name}
                  file={profileImageFile}
                  removed={profileImageRemoved}
                  uploading={uploadingFiles}
                  onFileChange={onProfileImageChange}
                  onRemove={onRemoveProfileImage}
                  onRestore={onRestoreProfileImage}
                />
                <EmployeeUploadField
                  label="Signature"
                  fileType="signature"
                  accept=".jpg,.jpeg,.png,image/jpeg,image/png"
                  employeeId={employeeId}
                  storagePath={data.signature_path}
                  firstName={data.first_name}
                  file={signatureFile}
                  removed={signatureRemoved}
                  uploading={uploadingFiles}
                  onFileChange={onSignatureChange}
                  onRemove={onRemoveSignature}
                  onRestore={onRestoreSignature}
                />
              </Section>
            </div>

            {/* Fields */}
            <div className="min-w-0 space-y-5">
              <Section title="Personal information">
                <Row cols={4}>
                  <Field
                    label="Last Name"
                    field="last_name"
                    data={data}
                    onChange={onChange}
                    required
                    invalid={invalid("last_name")}
                  />
                  <Field
                    label="First Name"
                    field="first_name"
                    data={data}
                    onChange={onChange}
                    required
                    invalid={invalid("first_name")}
                  />
                  <Field
                    label="Middle Name"
                    field="middle_name"
                    data={data}
                    onChange={onChange}
                  />
                  <Field
                    label="Extension (Jr., Sr.)"
                    field="suffix"
                    data={data}
                    onChange={onChange}
                  />
                </Row>
                <Row>
                  <Field
                    label="Date of Birth"
                    field="birthday"
                    data={data}
                    onChange={onChange}
                    required
                    invalid={invalid("birthday")}
                    type="date"
                  />
                  <Field
                    label="Place of Birth"
                    field="birthplace"
                    data={data}
                    onChange={onChange}
                  />
                  <NicknameField data={data} onChange={onChange} />
                </Row>
                <Row>
                  <SelectField
                    label="Sex at Birth"
                    field="gender"
                    data={data}
                    onChange={onChange}
                    options={["Male", "Female"]}
                    required
                    invalid={invalid("gender")}
                  />
                  <SelectField
                    label="Civil Status"
                    field="civil_status"
                    data={data}
                    onChange={onChange}
                    options={[
                      "Single",
                      "Married",
                      "Widowed",
                      "Separated",
                      "Divorced",
                      "Others",
                    ]}
                    required
                    invalid={invalid("civil_status")}
                  />
                </Row>
              </Section>

              {/* PDS Section I extras: citizenship, height, weight, blood type, UMID, PhilSys, permanent address */}
              <PdsPersonalExtras pds={pds} onPdsChange={onPdsChange} />

              <Section title="Employment record">
                <Row>
                  <Field
                    label="ID Number"
                    field="id_number"
                    data={data}
                    onChange={onChange}
                    required
                    invalid={invalid("id_number")}
                  />
                  <OfficeSelectField
                    data={data}
                    onChange={onChange}
                    invalid={invalid("department")}
                  />
                  <SelectField
                    label="Employment Type"
                    field="employment_type"
                    data={data}
                    onChange={onChange}
                    options={EMPLOYMENT_TYPES}
                    required
                    invalid={invalid("employment_type")}
                  />
                </Row>
                <Row>
                  <Field
                    label="Position"
                    field="position"
                    data={data}
                    onChange={onChange}
                    required
                    invalid={invalid("position")}
                  />
                  <Field
                    label="Date Hired"
                    field="date_hired"
                    data={data}
                    onChange={onChange}
                    required
                    invalid={invalid("date_hired")}
                    type="date"
                  />
                  {employeeId ? (
                    <div className="space-y-1.5">
                      <Label className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                        Status
                      </Label>
                      <p className="rounded-md border border-slate-200 bg-slate-50 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-900">
                        {data.status}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        Palitan sa status dropdown ng table.
                      </p>
                    </div>
                  ) : (
                    <SelectField
                      label="Status"
                      field="status"
                      data={data}
                      onChange={onChange}
                      options={[...EMPLOYEE_STATUSES]}
                      required
                      invalid={invalid("status")}
                    />
                  )}
                </Row>
                <Row>
                  <Field
                    label="De Minimis (Optional)"
                    field="de_minimis"
                    data={data}
                    onChange={onChange}
                    invalid={invalid("de_minimis")}
                    type="number"
                    min={0}
                    step="0.01"
                    placeholder="Optional"
                  />
                </Row>
              </Section>
              <PlantillaPaySection
                data={data}
                onChange={onChange}
                invalid={invalid}
              />
              <AppointmentSection
                data={data}
                onChange={onChange}
                invalidExpiry={invalid("appointment_expiry_date")}
              />

              {showPositionChangeSection && (
                <PositionChangeSection data={data} onChange={onChange} />
              )}
            </div>
          </div>
        </TabsContent>

        {/* ── II. Family Background ── */}
        <TabsContent value="family" className="mt-0 space-y-5">
          <p className="text-xs text-muted-foreground">
            All fields in this section are optional.
          </p>

          {/* Spouse + children (PDS) */}
          <PdsSpouseChildren pds={pds} onPdsChange={onPdsChange} />

          <div className="grid gap-5 lg:grid-cols-2">
            <Section title="Mother's maiden name">
              <Row cols={2}>
                <Field
                  label="Last Name"
                  field="m_last_name"
                  data={data}
                  onChange={onChange}
                />
                <Field
                  label="First Name"
                  field="m_first_name"
                  data={data}
                  onChange={onChange}
                />
                <Field
                  label="Middle Name"
                  field="m_middle_name"
                  data={data}
                  onChange={onChange}
                />
                <Field
                  label="Suffix"
                  field="m_suffix"
                  data={data}
                  onChange={onChange}
                />
              </Row>
            </Section>

            <Section title="Father's name">
              <Row cols={2}>
                <Field
                  label="Last Name"
                  field="f_last_name"
                  data={data}
                  onChange={onChange}
                />
                <Field
                  label="First Name"
                  field="f_first_name"
                  data={data}
                  onChange={onChange}
                />
                <Field
                  label="Middle Name"
                  field="f_middle_name"
                  data={data}
                  onChange={onChange}
                />
                <Field
                  label="Suffix"
                  field="f_suffix"
                  data={data}
                  onChange={onChange}
                />
              </Row>
            </Section>
          </div>
        </TabsContent>

        {/* ── III. Educational Background ── */}
        <TabsContent value="education" className="mt-0">
          <PdsEducation pds={pds} onPdsChange={onPdsChange} />
        </TabsContent>

        {/* ── IV. Civil Service Eligibility ── */}
        <TabsContent value="eligibility" className="mt-0">
          <PdsEligibility pds={pds} onPdsChange={onPdsChange} />
        </TabsContent>

        {/* ── V. Work Experience ── */}
        <TabsContent value="work" className="mt-0">
          <PdsWork pds={pds} onPdsChange={onPdsChange} />
        </TabsContent>

        {/* ── VI. Voluntary Work + VII. Learning & Development ── */}
        <TabsContent value="learning" className="mt-0">
          <PdsVoluntaryAndTraining pds={pds} onPdsChange={onPdsChange} />
        </TabsContent>

        {/* ── VIII. Other Information, Q34–40, References ── */}
        <TabsContent value="other" className="mt-0">
          <PdsOtherInfo pds={pds} onPdsChange={onPdsChange} />
        </TabsContent>

        {/* ── Government ID Numbers (agency-side) ── */}
        <TabsContent value="government" className="mt-0 space-y-5">
          <p className="text-xs text-muted-foreground">
            All fields in this section are optional.
          </p>

          {isGsis && (
            <Section title="GSIS & eligibility">
              <Row cols={2}>
                <Field
                  label="GSIS BP Number"
                  field="gsis_bp_number"
                  data={data}
                  onChange={onChange}
                />
                <Field
                  label="CSC Eligibility (summary)"
                  field="csc_eligibility"
                  data={data}
                  onChange={onChange}
                  placeholder="e.g. CSC Professional"
                />
              </Row>
            </Section>
          )}

          <Section title="SALN">
            <Row cols={2}>
              <SelectField
                label="SALN Status"
                field="saln_status"
                data={data}
                onChange={onChange}
                options={SALN_STATUSES}
              />
              <Field
                label="SALN Year"
                field="saln_year"
                data={data}
                onChange={onChange}
                type="number"
                min={2000}
                placeholder="e.g. 2025"
              />
            </Row>
          </Section>

          <Section title="Government numbers">
            <Row cols={4}>
              <Field
                label="SSS Number (optional)"
                field="sss_number"
                data={data}
                onChange={onChange}
              />
              <Field
                label="PhilHealth Number"
                field="philhealth_number"
                data={data}
                onChange={onChange}
              />
              <Field
                label="Pag-IBIG Number"
                field="pagibig_number"
                data={data}
                onChange={onChange}
              />
              <Field
                label="TIN Number"
                field="tin_number"
                data={data}
                onChange={onChange}
              />
            </Row>
          </Section>
        </TabsContent>

        {/* ── Contact / Residential Address ── */}
        <TabsContent value="contact" className="mt-0 space-y-5">
          <p className="text-xs text-muted-foreground">
            All fields in this section are optional. This is the residential
            address; the permanent address is under I. Personal.
          </p>

          <Section title="Contact">
            <Row>
              <Field
                label="Mobile Number"
                field="mobile_number"
                data={data}
                onChange={onChange}
              />
              <Field
                label="Email Address"
                field="email_address"
                data={data}
                onChange={onChange}
                type="email"
              />
            </Row>
          </Section>

          <Section title="Emergency contact">
            <Row cols={2}>
              <Field
                label="Contact Person"
                field="emergency_contact_name"
                data={data}
                onChange={onChange}
              />
              <Field
                label="Mobile Number"
                field="emergency_contact_mobile_number"
                data={data}
                onChange={onChange}
              />
            </Row>
          </Section>

          <Section title="Residential address">
            <Row>
              <Field
                label="House Number"
                field="house_number"
                data={data}
                onChange={onChange}
              />
              <Field
                label="Street"
                field="street"
                data={data}
                onChange={onChange}
              />
              <Field
                label="Village"
                field="village"
                data={data}
                onChange={onChange}
              />
              <Field
                label="Subdivision"
                field="subdivision"
                data={data}
                onChange={onChange}
              />
              <Field
                label="Barangay"
                field="barangay"
                data={data}
                onChange={onChange}
              />
              <Field
                label="City / Municipality"
                field="city_municipality"
                data={data}
                onChange={onChange}
              />
              <Field
                label="Province"
                field="province"
                data={data}
                onChange={onChange}
              />
              <Field
                label="Region"
                field="region"
                data={data}
                onChange={onChange}
              />
              <Field
                label="Zip Code"
                field="zip_code"
                data={data}
                onChange={onChange}
              />
            </Row>
          </Section>
        </TabsContent>

        {/* ── Allowances ── */}
        <TabsContent value="allowances" className="mt-0">
          <AllowancesAndLoansSection
            data={data}
            onAllowanceChange={onAllowanceChange}
            onChange={onChange as any}
          />
        </TabsContent>
        <TabsContent value="payroll" className="mt-0">
          <PayrollDetailsSection data={data} onChange={onChange} />
        </TabsContent>
      </div>
    </Tabs>
  );
}
