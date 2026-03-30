import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { formatCurrency } from "@/lib/utils";

export function LedgerBalanceStrip({
  partyName,
  openingBalance,
  currentBalance,
  creditTotal,
  debitTotal,
}: {
  partyName: string;
  openingBalance: number;
  currentBalance: number;
  creditTotal: number;
  debitTotal: number;
}) {
  return (
    <Card className="sticky top-[76px] z-10">
      <CardHeader className="pb-2">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <CardTitle className="text-lg">{partyName}</CardTitle>
            <p className="mt-1 text-xs text-slate-500">Opening balance supported and audit-safe workflow.</p>
          </div>
          <Badge variant={currentBalance >= 0 ? "success" : "danger"}>
            Current: {formatCurrency(currentBalance)}
          </Badge>
        </div>
      </CardHeader>
      <CardContent>
        <div className="grid gap-3 sm:grid-cols-3 lg:grid-cols-4">
          <Metric label="Opening" value={formatCurrency(openingBalance)} />
          <Metric label="Total Credit" value={formatCurrency(creditTotal)} valueClass="text-rose-600" />
          <Metric label="Total Debit" value={formatCurrency(debitTotal)} valueClass="text-emerald-600" />
          <Metric
            label="Closing"
            value={formatCurrency(currentBalance)}
            valueClass={currentBalance >= 0 ? "text-slate-900" : "text-rose-600"}
          />
        </div>
      </CardContent>
    </Card>
  );
}

function Metric({
  label,
  value,
  valueClass,
}: {
  label: string;
  value: string;
  valueClass?: string;
}) {
  return (
    <div className="rounded-lg border border-slate-100 bg-slate-50 p-3">
      <p className="text-xs uppercase tracking-wide text-slate-500">{label}</p>
      <p className={`mt-2 text-base font-semibold ${valueClass ?? "text-slate-900"}`}>{value}</p>
    </div>
  );
}
