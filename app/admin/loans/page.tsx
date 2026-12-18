// app/admin/loans/page.tsx
"use client";

import { useMemo, useState } from "react";
import toast from "react-hot-toast";
import { Coins, Plus, Search } from "lucide-react";

import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  FilterSelect,
  HrPageShell,
  HrTabs,
  Pill,
  TD,
  TH,
  type PillTone,
} from "@/components/admin/hr-page-shell";
import { MOCK_EMPLOYEES, fmtDate, isoDate, money } from "@/lib/hr-mock";

/* LOANS (payroll deductions). MOCK DATA ONLY.
 * Amortization is a simple principal / term (no interest) just for the mock.
 * MIN_TAKE_HOME is a SAMPLE floor: verify the actual rule (CSC / GSIS) before use. */

const LOAN_TYPES = [
  "GSIS Conso Loan",
  "GSIS Policy Loan",
  "GSIS Emergency Loan",
  "Pag-IBIG MPL",
  "Pag-IBIG Calamity Loan",
  "Cooperative Loan",
  "Salary Loan",
] as const;

type LoanType = (typeof LOAN_TYPES)[number];

type Loan = {
  id: number;
  empId: number;
  type: LoanType;
  principal: number;
  termMonths: number;
  startDate: string;
  paidMonths: number;
};

const MIN_TAKE_HOME = 5000;

const INITIAL: Loan[] = [
  {
    id: 1,
    empId: 1,
    type: "GSIS Conso Loan",
    principal: 240000,
    termMonths: 48,
    startDate: "2025-03-01",
    paidMonths: 21,
  },
  {
    id: 2,
    empId: 1,
    type: "Pag-IBIG MPL",
    principal: 60000,
    termMonths: 24,
    startDate: "2026-01-01",
    paidMonths: 11,
  },
  {
    id: 3,
    empId: 4,
    type: "GSIS Emergency Loan",
    principal: 20000,
    termMonths: 10,
    startDate: "2026-06-01",
    paidMonths: 6,
  },
  {
    id: 4,
    empId: 4,
    type: "Cooperative Loan",
    principal: 30000,
    termMonths: 12,
    startDate: "2026-04-01",
    paidMonths: 8,
  },
  {
    id: 5,
    empId: 6,
    type: "GSIS Policy Loan",
    principal: 120000,
    termMonths: 36,
    startDate: "2024-08-01",
    paidMonths: 28,
  },
  {
    id: 6,
    empId: 9,
    type: "Salary Loan",
    principal: 15000,
    termMonths: 6,
    startDate: "2026-07-01",
    paidMonths: 6,
  },
  {
    id: 7,
    empId: 12,
    type: "Pag-IBIG Calamity Loan",
    principal: 40000,
    termMonths: 24,
    startDate: "2026-02-01",
    paidMonths: 10,
  },
  {
    id: 8,
    empId: 3,
    type: "GSIS Conso Loan",
    principal: 180000,
    termMonths: 36,
    startDate: "2025-10-01",
    paidMonths: 14,
  },
];

const emp = (id: number) => MOCK_EMPLOYEES.find((e) => e.id === id);
const amortOf = (l: Loan) =>
  Math.round((l.principal / l.termMonths) * 100) / 100;
const remainingOf = (l: Loan) => l.termMonths - l.paidMonths;
const balanceOf = (l: Loan) =>
  Math.round(amortOf(l) * remainingOf(l) * 100) / 100;
const isPaid = (l: Loan) => remainingOf(l) <= 0;

export default function LoansPage() {
  const [loans, setLoans] = useState<Loan[]>(INITIAL);
  const [tab, setTab] = useState<"loans" | "employees">("loans");
  const [typeFilter, setTypeFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("active");
  const [query, setQuery] = useState("");
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({
    empId: String(MOCK_EMPLOYEES[0].id),
    type: LOAN_TYPES[0] as LoanType,
    principal: "",
    term: "12",
    start: isoDate(new Date()),
  });

  const rows = useMemo(() => {
    const q = query.trim().toLowerCase();
    return loans.filter((l) => {
      const name = emp(l.empId)?.name.toLowerCase() ?? "";
      if (typeFilter !== "all" && l.type !== typeFilter) return false;
      if (statusFilter === "active" && isPaid(l)) return false;
      if (statusFilter === "paid" && !isPaid(l)) return false;
      return !q || name.includes(q);
    });
  }, [loans, typeFilter, statusFilter, query]);

  const active = loans.filter((l) => !isPaid(l));
  const monthlyTotal = active.reduce((s, l) => s + amortOf(l), 0);
  const outstanding = active.reduce((s, l) => s + balanceOf(l), 0);

  const perEmployee = useMemo(
    () =>
      MOCK_EMPLOYEES.map((e) => {
        const mine = loans.filter((l) => l.empId === e.id && !isPaid(l));
        const deduction = mine.reduce((s, l) => s + amortOf(l), 0);
        return {
          e,
          count: mine.length,
          deduction,
          balance: mine.reduce((s, l) => s + balanceOf(l), 0),
          net: e.monthlyRate - deduction,
        };
      }).filter((r) => r.count > 0),
    [loans],
  );

  const postPayment = (id: number) => {
    setLoans((prev) =>
      prev.map((l) =>
        l.id === id && !isPaid(l) ? { ...l, paidMonths: l.paidMonths + 1 } : l,
      ),
    );
    toast.success("Payment posted.");
  };

  const addLoan = () => {
    const principal = Number(form.principal);
    const term = Number(form.term);
    if (!principal || principal <= 0 || !term || term <= 0) {
      toast.error("Enter a valid amount and term.");
      return;
    }
    setLoans((prev) => [
      ...prev,
      {
        id: Math.max(0, ...prev.map((l) => l.id)) + 1,
        empId: Number(form.empId),
        type: form.type,
        principal,
        termMonths: term,
        startDate: form.start,
        paidMonths: 0,
      },
    ]);
    setForm({ ...form, principal: "" });
    setShowForm(false);
    toast.success("Loan added.");
  };

  const statusTone = (l: Loan): PillTone => (isPaid(l) ? "green" : "blue");

  return (
    <HrPageShell
      icon={Coins}
      stats={[
        { label: "Active loans", value: active.length },
        { label: "Monthly deductions", value: `₱${money(monthlyTotal)}` },
        { label: "Outstanding", value: `₱${money(outstanding)}` },
      ]}
      subtitle="GSIS, Pag-IBIG, cooperative and salary loans deducted from payroll"
      title="Loans"
    >
      <Card className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="space-y-3 p-4 sm:p-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <HrTabs
              tabs={[
                { key: "loans", label: "Loans" },
                { key: "employees", label: "Per employee" },
              ]}
              value={tab}
              onChange={setTab}
            />
            <Button
              className="h-10"
              type="button"
              variant="outline"
              onClick={() => setShowForm((s) => !s)}
            >
              <Plus className="mr-2 h-4 w-4" />
              New loan
            </Button>
          </div>

          {showForm && (
            <div className="flex flex-wrap items-end gap-3 rounded-xl border border-slate-200 bg-slate-50 p-3">
              <FilterSelect
                label="Employee"
                options={MOCK_EMPLOYEES.map((e) => ({
                  value: String(e.id),
                  label: e.name,
                }))}
                value={form.empId}
                onChange={(v) => setForm({ ...form, empId: v })}
              />
              <FilterSelect
                label="Loan type"
                options={LOAN_TYPES.map((t) => ({ value: t, label: t }))}
                value={form.type}
                onChange={(v) => setForm({ ...form, type: v as LoanType })}
              />
              <Input
                aria-label="Principal"
                className="h-10 w-36"
                placeholder="Principal"
                type="number"
                value={form.principal}
                onChange={(e) =>
                  setForm({ ...form, principal: e.target.value })
                }
              />
              <Input
                aria-label="Term in months"
                className="h-10 w-28"
                placeholder="Months"
                type="number"
                value={form.term}
                onChange={(e) => setForm({ ...form, term: e.target.value })}
              />
              <Input
                aria-label="Start date"
                className="h-10 w-40"
                type="date"
                value={form.start}
                onChange={(e) => setForm({ ...form, start: e.target.value })}
              />
              <Button className="h-10" type="button" onClick={addLoan}>
                Save loan
              </Button>
            </div>
          )}

          {tab === "loans" ? (
            <div className="flex flex-wrap items-end gap-3">
              <div className="relative min-w-[220px] max-w-sm flex-1">
                <Search className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-slate-400" />
                <Input
                  aria-label="Search employee"
                  className="h-10 pl-9"
                  placeholder="Search employee"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                />
              </div>
              <FilterSelect
                label="Loan type"
                options={[
                  { value: "all", label: "All loan types" },
                  ...LOAN_TYPES.map((t) => ({ value: t, label: t })),
                ]}
                value={typeFilter}
                onChange={setTypeFilter}
              />
              <FilterSelect
                label="Status"
                options={[
                  { value: "active", label: "Active" },
                  { value: "paid", label: "Fully paid" },
                  { value: "all", label: "All" },
                ]}
                value={statusFilter}
                onChange={setStatusFilter}
              />
            </div>
          ) : (
            <p className="text-xs text-slate-500">
              Net = monthly basic minus loan deductions only (other deductions
              not included). Sample minimum take-home: ₱{money(MIN_TAKE_HOME)}.
              Verify the actual rule.
            </p>
          )}
        </div>
      </Card>

      <Card className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        <CardContent className="p-0">
          <div className="max-h-[72vh] w-full overflow-auto">
            {tab === "loans" ? (
              <table className="w-max min-w-full border-collapse">
                <thead className="sticky top-0 z-10">
                  <tr>
                    <th className={TH}>Employee</th>
                    <th className={TH}>Loan type</th>
                    <th className={TH}>Principal</th>
                    <th className={TH}>Monthly</th>
                    <th className={TH}>Start</th>
                    <th className={TH}>Paid / Term</th>
                    <th className={TH}>Balance</th>
                    <th className={TH}>Status</th>
                    <th className={TH}>Action</th>
                  </tr>
                </thead>
                <tbody>
                  {rows.length === 0 ? (
                    <tr>
                      <td
                        className="h-40 text-center text-xs text-slate-500"
                        colSpan={9}
                      >
                        No loans found.
                      </td>
                    </tr>
                  ) : (
                    rows.map((l) => (
                      <tr key={l.id} className="hover:bg-blue-50/40">
                        <td className={`${TD} whitespace-nowrap font-medium`}>
                          {emp(l.empId)?.name}
                        </td>
                        <td className={`${TD} whitespace-nowrap`}>{l.type}</td>
                        <td className={`${TD} text-right tabular-nums`}>
                          {money(l.principal)}
                        </td>
                        <td className={`${TD} text-right tabular-nums`}>
                          {money(amortOf(l))}
                        </td>
                        <td className={`${TD} whitespace-nowrap`}>
                          {fmtDate(l.startDate)}
                        </td>
                        <td className={`${TD} text-center tabular-nums`}>
                          {l.paidMonths}/{l.termMonths}
                        </td>
                        <td
                          className={`${TD} text-right font-semibold tabular-nums`}
                        >
                          {money(balanceOf(l))}
                        </td>
                        <td className={TD}>
                          <Pill tone={statusTone(l)}>
                            {isPaid(l) ? "Fully paid" : "Active"}
                          </Pill>
                        </td>
                        <td className={TD}>
                          <Button
                            className="h-8 px-3"
                            disabled={isPaid(l)}
                            type="button"
                            variant="outline"
                            onClick={() => postPayment(l.id)}
                          >
                            Post payment
                          </Button>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            ) : (
              <table className="w-max min-w-full border-collapse">
                <thead className="sticky top-0 z-10">
                  <tr>
                    <th className={TH}>Employee</th>
                    <th className={TH}>Office</th>
                    <th className={TH}>Active loans</th>
                    <th className={TH}>Monthly basic</th>
                    <th className={TH}>Loan deductions</th>
                    <th className={TH}>Net after loans</th>
                    <th className={TH}>Total balance</th>
                    <th className={TH}>Check</th>
                  </tr>
                </thead>
                <tbody>
                  {perEmployee.map((r) => (
                    <tr key={r.e.id} className="hover:bg-blue-50/40">
                      <td className={`${TD} whitespace-nowrap font-medium`}>
                        {r.e.name}
                      </td>
                      <td className={`${TD} whitespace-nowrap`}>
                        {r.e.office}
                      </td>
                      <td className={`${TD} text-center tabular-nums`}>
                        {r.count}
                      </td>
                      <td className={`${TD} text-right tabular-nums`}>
                        {money(r.e.monthlyRate)}
                      </td>
                      <td className={`${TD} text-right tabular-nums`}>
                        {money(r.deduction)}
                      </td>
                      <td
                        className={`${TD} text-right font-semibold tabular-nums`}
                      >
                        {money(r.net)}
                      </td>
                      <td className={`${TD} text-right tabular-nums`}>
                        {money(r.balance)}
                      </td>
                      <td className={TD}>
                        <Pill tone={r.net < MIN_TAKE_HOME ? "red" : "green"}>
                          {r.net < MIN_TAKE_HOME ? "Below minimum" : "OK"}
                        </Pill>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </CardContent>
      </Card>
    </HrPageShell>
  );
}
