import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

export function Panel({
  title,
  children,
  action,
}: {
  title: string;
  children: ReactNode;
  action?: ReactNode;
}) {
  return (
    <section className="min-w-0 rounded-xl border bg-card p-4 sm:p-5">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <h2 className="font-semibold tracking-tight">{title}</h2>
        {action}
      </div>
      {children}
    </section>
  );
}

export function Toggle<T extends string>({
  label,
  choices,
  value,
  onChange,
}: {
  label: string;
  choices: Record<T, string>;
  value: T;
  onChange: (value: T) => void;
}) {
  return (
    <div
      role="group"
      aria-label={label}
      className="inline-flex rounded-lg bg-muted p-1 text-xs font-medium"
    >
      {(Object.keys(choices) as T[]).map((key) => (
        <button
          key={key}
          type="button"
          aria-pressed={value === key}
          onClick={() => onChange(key)}
          className={cn(
            "cursor-pointer rounded-md px-3 py-2",
            value === key
              ? "bg-card text-primary shadow-sm"
              : "text-muted-foreground hover:text-foreground",
          )}
        >
          {choices[key]}
        </button>
      ))}
    </div>
  );
}

export function Stats({ items }: { items: [string, string, string][] }) {
  return (
    <dl className="grid grid-cols-1 min-[360px]:grid-cols-2 gap-px overflow-hidden rounded-xl border bg-border xl:grid-cols-4">
      {items.map(([label, value, detail]) => (
        <div className="bg-card p-3 sm:p-5" key={label}>
          <dt className="text-xs font-medium text-muted-foreground">{label}</dt>
          <dd className="mt-2 text-base font-semibold tracking-tight tabular-nums sm:text-2xl">
            {value}
          </dd>
          <dd className="mt-1 text-xs text-muted-foreground">{detail}</dd>
        </div>
      ))}
    </dl>
  );
}

export function DataTable({
  label,
  headers,
  rows,
}: {
  label: string;
  headers: string[];
  rows: (string | number)[][];
}) {
  return (
    <div
      role="region"
      aria-label={label}
      tabIndex={0}
      className="overflow-x-auto rounded-md border"
    >
      <table className="w-full text-left text-sm tabular-nums" aria-label={label}>
        <thead className="bg-muted text-xs">
          <tr>
            {headers.map((h, i) => (
              <th
                key={h}
                scope="col"
                className={cn("px-3 py-3 font-medium", i > 0 && "text-right")}
              >
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y">
          {rows.map(([name, ...values]) => (
            <tr key={name} className="hover:bg-muted/50">
              <th scope="row" className="px-3 py-2.5 font-medium">
                {name}
              </th>
              {values.map((cell, i) => (
                <td key={i} className="px-3 py-2.5 text-right whitespace-nowrap">
                  {cell}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
