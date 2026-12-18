"use client";

import { useState } from "react";
import toast from "react-hot-toast";
import { Pencil, Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  type PdsData,
  type PresentAssignment,
  newPresentAssignment,
} from "./pds-types";

const FIELDS: {
  key: keyof PresentAssignment;
  label: string;
  type?: string;
}[] = [
  { key: "position", label: "Position" },
  { key: "designation", label: "Designation" },
  { key: "office", label: "Office" },
  { key: "service", label: "Service" },
  { key: "division", label: "Division" },
  { key: "section", label: "Section" },
  { key: "region", label: "Region" },
  { key: "province", label: "Province" },
  { key: "city_municipality", label: "City/Municipality" },
  { key: "appointment_status", label: "Status of Appointment" },
  { key: "date_assigned", label: "Date Assigned", type: "date" },
];

export function PdsPresentAssignment({
  pds,
  onPdsChange,
}: {
  pds: PdsData;
  onPdsChange: (patch: Partial<PdsData>) => void;
}) {
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState<PresentAssignment>(newPresentAssignment);
  const current = pds.present_assignment;

  const openDialog = () => {
    setDraft({ ...newPresentAssignment(), ...(current ?? {}) });
    setOpen(true);
  };

  const save = () => {
    if (!draft.position.trim()) {
      toast.error("Please enter the position.");
      return;
    }
    onPdsChange({ present_assignment: draft });
    setOpen(false);
  };

  const remove = () => {
    if (!window.confirm("Delete the present assignment?")) return;
    onPdsChange({ present_assignment: null });
  };

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-sm font-bold text-slate-800 dark:text-slate-100">
          Present Assignment
        </p>
        {current ? (
          <div className="flex gap-2">
            <Button
              type="button"
              size="sm"
              className="bg-blue-600 text-white hover:bg-blue-700"
              onClick={openDialog}
            >
              <Pencil className="mr-1 h-3.5 w-3.5" /> Edit
            </Button>
            <Button
              type="button"
              size="sm"
              variant="destructive"
              onClick={remove}
            >
              <Trash2 className="mr-1 h-3.5 w-3.5" /> Delete
            </Button>
          </div>
        ) : (
          <Button
            type="button"
            size="sm"
            className="bg-green-600 text-white hover:bg-green-700"
            onClick={openDialog}
          >
            <Plus className="mr-1 h-4 w-4" /> Add Present Assignment
          </Button>
        )}
      </div>

      {current ? (
        <div className="overflow-hidden rounded-lg border border-slate-200 bg-white dark:border-slate-700 dark:bg-slate-900/40">
          <p className="bg-slate-600 px-4 py-2 text-center text-sm text-white">
            Employee Assignment Information
          </p>
          <dl className="divide-y divide-slate-100 px-4 dark:divide-slate-800">
            {FIELDS.map(({ key, label }) => (
              <div
                key={key}
                className="grid grid-cols-[180px_1fr] gap-3 py-2.5 text-sm"
              >
                <dt className="text-slate-500">{label}</dt>
                <dd className="min-w-0 break-words font-semibold">
                  {current[key]}
                </dd>
              </div>
            ))}
          </dl>
        </div>
      ) : (
        <p className="rounded-md border border-dashed border-slate-300 px-4 py-6 text-center text-sm text-slate-500 dark:border-slate-700">
          No present assignment listed.
        </p>
      )}

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-2xl">
          <DialogHeader>
            <DialogTitle>
              {current ? "Edit" : "Add"} Present Assignment
            </DialogTitle>
            <DialogDescription>
              Leave a field blank if Not Applicable (N/A).
            </DialogDescription>
          </DialogHeader>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            {FIELDS.map(({ key, label, type = "text" }) => (
              <div key={key} className="space-y-1.5">
                <Label
                  htmlFor={`assignment_${key}`}
                  className="text-xs font-semibold uppercase text-slate-600 dark:text-slate-300"
                >
                  {label}
                  {key === "position" && (
                    <span className="ml-0.5 text-red-500">*</span>
                  )}
                </Label>
                <Input
                  id={`assignment_${key}`}
                  type={type}
                  value={draft[key] ?? ""}
                  onChange={(e) =>
                    setDraft((d) => ({ ...d, [key]: e.target.value }))
                  }
                />
              </div>
            ))}
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => setOpen(false)}
            >
              Cancel
            </Button>
            <Button
              type="button"
              className="bg-green-600 text-white hover:bg-green-700"
              onClick={save}
            >
              Save
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
