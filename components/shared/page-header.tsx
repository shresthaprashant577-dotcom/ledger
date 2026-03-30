import { Button } from "@/components/ui/button";

export function PageHeader({
  title,
  description,
  action,
  actionLabel,
  right,
}: {
  title: string;
  description: string;
  action?: () => void;
  actionLabel?: string;
  right?: React.ReactNode;
}) {
  return (
    <div className="flex flex-wrap items-start justify-between gap-3">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-slate-900">{title}</h1>
        <p className="mt-1 text-sm text-slate-500">{description}</p>
      </div>
      <div className="flex items-center gap-2">
        {right}
        {action && actionLabel ? (
          <Button onClick={action}>{actionLabel}</Button>
        ) : null}
      </div>
    </div>
  );
}
