import type { ReactNode } from "react";

/** Dense, scrollable desktop table using the existing surface/border tokens. */
export function AdminTable({ headers, children }: { headers: readonly string[]; children: ReactNode }) {
  return (
    <div className="overflow-x-auto rounded-lg border border-border bg-surface">
      <table className="w-full min-w-full border-collapse text-start text-small">
        <thead>
          <tr className="border-b border-border bg-surface-2 text-text-muted">
            {headers.map((header) => <th key={header} className="px-4 py-3 text-start font-bold">{header}</th>)}
          </tr>
        </thead>
        <tbody className="divide-y divide-border">{children}</tbody>
      </table>
    </div>
  );
}

export function AdminCell({ children, className = "" }: { children: ReactNode; className?: string }) {
  return <td className={`px-4 py-3 align-middle ${className}`}>{children}</td>;
}
