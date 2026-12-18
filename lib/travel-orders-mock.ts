// File: lib/travel-orders-mock.ts
// MOCK DATA lang. Nasa memory ng browser ang mga request. Kapag nag-file ang
// empleyado sa My Travel Orders, lalabas agad ito sa Travel Orders (HR) hangga't
// hindi pa nagre-reload ang page. Pagka-reload, bumabalik sa sample data.
// Kapag may backend na, palitan ang mga function sa baba (fileRequest, decide,
// cancelRequest, useTravelRequests) ng API calls. Ang hugis ng TravelRequest
// ay puwedeng gamitin pa rin.

import { useSyncExternalStore } from "react";

export type RequestKind = "travel_order" | "locator_slip";
export type RequestStatus = "Pending" | "Approved" | "Rejected" | "Cancelled";

export interface TravelRequest {
  id: number;
  controlNo: string;
  kind: RequestKind;
  employeeId: number;
  employeeName: string;
  idNumber: string;
  position: string;
  destination: string;
  purpose: string;
  dateFrom: string; // ISO
  dateTo: string; // ISO (same as dateFrom for a locator slip)
  timeOut: string; // "HH:MM", locator slip lang
  timeIn: string; // "HH:MM", inaasahang balik (optional)
  transport: string; // travel order lang
  status: RequestStatus;
  filedAt: string; // ISO date
  decidedBy: string;
  decidedAt: string;
  remarks: string;
}

export const KIND_LABEL: Record<RequestKind, string> = {
  travel_order: "Travel Order",
  locator_slip: "Locator Slip",
};

export const STATUS_STYLES: Record<RequestStatus, string> = {
  Pending: "bg-amber-50 text-amber-800 ring-amber-600/20",
  Approved: "bg-emerald-50 text-emerald-800 ring-emerald-600/20",
  Rejected: "bg-rose-50 text-rose-800 ring-rose-600/20",
  Cancelled: "bg-slate-50 text-slate-700 ring-slate-500/20",
};

const iso = (offsetDays: number) => {
  const d = new Date();

  d.setDate(d.getDate() + offsetDays);

  return d.toISOString().slice(0, 10);
};

const base = {
  timeOut: "",
  timeIn: "",
  transport: "",
  decidedBy: "",
  decidedAt: "",
  remarks: "",
};

const SEED: TravelRequest[] = [
  {
    ...base,
    id: 1,
    controlNo: "TO-2026-001",
    kind: "travel_order",
    employeeId: -1,
    employeeName: "Dela Cruz, Juan A.",
    idNumber: "0001",
    position: "Administrative Officer II",
    destination: "DILG Regional Office, City of San Fernando",
    purpose: "Attend the regional HR planning workshop",
    dateFrom: iso(7),
    dateTo: iso(8),
    transport: "Government vehicle",
    status: "Pending",
    filedAt: iso(-1),
  },
  {
    ...base,
    id: 2,
    controlNo: "LS-2026-001",
    kind: "locator_slip",
    employeeId: -2,
    employeeName: "Santos, Maria L.",
    idNumber: "0002",
    position: "Administrative Aide VI",
    destination: "GSIS Field Office",
    purpose: "Submit loan documents",
    dateFrom: iso(0),
    dateTo: iso(0),
    timeOut: "13:30",
    timeIn: "15:30",
    status: "Pending",
    filedAt: iso(0),
  },
  {
    ...base,
    id: 3,
    controlNo: "TO-2026-002",
    kind: "travel_order",
    employeeId: -3,
    employeeName: "Reyes, Pedro M.",
    idNumber: "0003",
    position: "Municipal Accountant",
    destination: "COA Regional Office",
    purpose: "Submit the annual financial report",
    dateFrom: iso(-6),
    dateTo: iso(-5),
    transport: "Public transport",
    status: "Approved",
    filedAt: iso(-10),
    decidedBy: "Hon. Municipal Mayor",
    decidedAt: iso(-9),
  },
  {
    ...base,
    id: 4,
    controlNo: "LS-2026-002",
    kind: "locator_slip",
    employeeId: -4,
    employeeName: "Garcia, Ana R.",
    idNumber: "0004",
    position: "Nurse I",
    destination: "Barangay Health Center",
    purpose: "Personal errand (bank)",
    dateFrom: iso(-3),
    dateTo: iso(-3),
    timeOut: "10:00",
    timeIn: "11:00",
    status: "Rejected",
    filedAt: iso(-3),
    decidedBy: "Hon. Municipal Mayor",
    decidedAt: iso(-3),
    remarks: "Please file leave for personal errands.",
  },
];

/* ── tiny store ── */

let items: TravelRequest[] = SEED;
const listeners = new Set<() => void>();

const emit = () => listeners.forEach((l) => l());
const subscribe = (l: () => void) => {
  listeners.add(l);

  return () => {
    listeners.delete(l);
  };
};
const getSnapshot = () => items;
const getServerSnapshot = () => SEED;

export function useTravelRequests(): TravelRequest[] {
  return useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
}

export type NewRequest = Pick<
  TravelRequest,
  | "kind"
  | "employeeId"
  | "employeeName"
  | "idNumber"
  | "position"
  | "destination"
  | "purpose"
  | "dateFrom"
  | "dateTo"
  | "timeOut"
  | "timeIn"
  | "transport"
>;

export function fileRequest(input: NewRequest): TravelRequest {
  const year = new Date().getFullYear();
  const prefix = input.kind === "travel_order" ? "TO" : "LS";
  const count = items.filter((i) => i.kind === input.kind).length + 1;
  const created: TravelRequest = {
    ...base,
    ...input,
    id: Date.now(),
    controlNo: `${prefix}-${year}-${String(count).padStart(3, "0")}`,
    status: "Pending",
    filedAt: iso(0),
  };

  items = [created, ...items];
  emit();

  return created;
}

export function decide(
  id: number,
  status: "Approved" | "Rejected",
  decidedBy: string,
  remarks = "",
) {
  items = items.map((i) =>
    i.id === id && i.status === "Pending"
      ? { ...i, status, decidedBy, decidedAt: iso(0), remarks }
      : i,
  );
  emit();
}

export function cancelRequest(id: number) {
  items = items.map((i) =>
    i.id === id && i.status === "Pending" ? { ...i, status: "Cancelled" } : i,
  );
  emit();
}
