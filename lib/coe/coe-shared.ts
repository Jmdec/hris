// File: lib/coe/coe-shared.ts
//
// Company profile, constants, and formatting helpers shared by
// generate-coe-docx.ts and generate-coe-pdf.ts. Pulled out into its own
// module so the two generators can't drift out of sync with each other.

import type { Coe, CompanyKey } from "@/components/admin/coe-types";
import { MUNICIPALITY } from "@/lib/municipality";

export type { CompanyKey };

export interface CompanyProfile {
  name: string;
  // File name only — resolved against public/images/ by each generator.
  // Drop the actual PNG in that folder; no other setup needed.
  logoFile: string;
  /**
   * Header logo width in the `docx` package's ImageRun units (px, ~96dpi).
   * Falls back to each generator's own default (140) when omitted.
   */
  docxLogoWidth?: number;
  /**
   * Header logo width in `pdfmake`'s image units (pt, 72dpi — NOT the same
   * scale as docxLogoWidth above, hence the separate field). Falls back to
   * each generator's own default (90) when omitted.
   */
  pdfLogoWidth?: number;
  /**
   * Skip sharp's trim() padding-removal step for this logo before it's
   * embedded/measured. Set to true if trim() clips fine detail near the
   * edge of the logo (e.g. small text under a seal). Leave undefined/false
   * for logos with real transparent padding worth trimming.
   */
  skipLogoTrim?: boolean;
}

export const COMPANY_PROFILES: Record<CompanyKey, CompanyProfile> = {
  municipality: {
    name: MUNICIPALITY.name,
    logoFile: MUNICIPALITY.logoFile,
    // Seal logos are usually square. Adjust these if it looks too big or small.
    docxLogoWidth: 100,
    pdfLogoWidth: 75,
    skipLogoTrim: false,
  },
};

export const DEFAULT_COMPANY_KEY: CompanyKey = "municipality";

export const FOOTER_ADDRESS = MUNICIPALITY.address;
export const FOOTER_PHONE = MUNICIPALITY.phone;
export const ISSUED_CITY = MUNICIPALITY.city;
export const SIGNATORY_ROLE = MUNICIPALITY.signatoryTitle;

export const formatDate = (iso: string | null | undefined) => {
  if (!iso) return "—";
  const date = new Date(iso);
  if (isNaN(date.getTime())) return "—";
  return date.toLocaleDateString("en-US", {
    month: "long",
    day: "numeric",
    year: "numeric",
  });
};

export const formatCurrency = (amount: number | string | null | undefined) => {
  const numeric = Number(amount ?? 0);
  const safeNumeric = isNaN(numeric) ? 0 : numeric;
  return `₱${safeNumeric.toLocaleString("en-PH", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
};

export const ordinal = (n: number) => {
  const rem100 = n % 100;
  if (rem100 >= 11 && rem100 <= 13) return `${n}th`;
  switch (n % 10) {
    case 1:
      return `${n}st`;
    case 2:
      return `${n}nd`;
    case 3:
      return `${n}rd`;
    default:
      return `${n}th`;
  }
};

// Fills in every string/number field the generators touch so a single null
// field from the API can never crash document generation. Add new fields
// here as the Coe type grows.
export function normalizeCoe(coe: Coe): Coe {
  return {
    ...coe,
    employee_name: coe.employee_name ?? "",
    position: coe.position ?? "",
    department: coe.department ?? "",
    certificate_no: coe.certificate_no ?? "",
    period_from: coe.period_from ?? "",
    period_to: coe.period_to ?? "",
    issued_at: coe.issued_at ?? "",
    salary: coe.salary ?? 0,
    allowances: coe.allowances ?? [],
    signatory_name: coe.signatory_name ?? "",
    signatory_title: coe.signatory_title ?? "",
  };
}

// Reads a PNG's real pixel dimensions from its IHDR chunk so the logo can be
// scaled proportionally instead of stretched into a fixed box. Used by both
// generators when sizing the header image.
export function getPngDimensions(buffer: Buffer): {
  width: number;
  height: number;
} {
  // PNG signature (8 bytes) + IHDR chunk: width @ 16-19, height @ 20-23 (big-endian)
  const width = buffer.readUInt32BE(16);
  const height = buffer.readUInt32BE(20);
  return { width, height };
}
