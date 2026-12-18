// File: lib/service-record-mock.ts
// MOCK DATA lang. Ang position history at appointments dito ay GINAWA mula sa
// petsa ng pagkaka-hire at kasalukuyang sweldo, para may laman ang demo.
// Kapag may totoong position history / appointments table na, palitan ang
// buildMockServiceLines ng fetch mula sa backend. Ang hugis ng ServiceLine
// ay puwedeng gamitin pa rin.

export interface ServiceLine {
  from: string; // ISO date
  to: string; // ISO date o "Present"
  designation: string;
  status: string; // Casual, Permanent, atbp.
  salary: number; // buwanang sweldo
  station: string; // station / place of assignment
  branch: string; // Local, National, atbp.
  lwop: string; // leave without pay (araw), blangko kung wala
  separationDate: string; // blangko kung nasa serbisyo pa
  separationCause: string;
}

const iso = (d: Date) => d.toISOString().slice(0, 10);

const addYears = (date: string, years: number): Date => {
  const d = new Date(`${date}T00:00:00Z`);

  d.setUTCFullYear(d.getUTCFullYear() + years);

  return d;
};

const dayBefore = (d: Date): Date => {
  const x = new Date(d);

  x.setUTCDate(x.getUTCDate() - 1);

  return x;
};

export function buildMockServiceLines(opts: {
  hiredOn: string; // ISO date
  currentSalary: number;
  currentPosition: string;
  station?: string;
  today?: Date;
}): ServiceLine[] {
  const today = iso(opts.today ?? new Date());
  const station = opts.station ?? "Office of the Municipal Mayor";
  const base = {
    station,
    branch: "Local",
    lwop: "",
    separationDate: "",
    separationCause: "",
  };

  // [taon mula hire, designation, status, % ng kasalukuyang sweldo]
  const steps: [number, string, string, number][] = [
    [0, "Administrative Aide I", "Casual", 0.7],
    [2, "Administrative Aide III", "Permanent", 0.85],
    [5, opts.currentPosition, "Permanent", 1],
  ];

  const lines: ServiceLine[] = [];

  for (let i = 0; i < steps.length; i++) {
    const [yrs, designation, status, pct] = steps[i];
    const from = iso(addYears(opts.hiredOn, yrs));

    if (from > today) break;

    const next = steps[i + 1];
    const end = next ? iso(dayBefore(addYears(opts.hiredOn, next[0]))) : null;
    const isLast = !end || end >= today;

    lines.push({
      ...base,
      from,
      to: isLast ? "Present" : (end as string),
      designation,
      status,
      salary: Math.round(opts.currentSalary * pct),
    });

    if (isLast) break;
  }

  return lines;
}
