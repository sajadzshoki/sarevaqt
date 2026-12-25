import type { ReactNode } from "react";

export function AdminSection({ title, description, children }: { title: string; description: string; children: ReactNode }) {
  return (
    <section className="flex flex-col gap-5">
      <header className="flex flex-col gap-1">
        <h2 className="text-section text-text">{title}</h2>
        <p className="text-body text-text-muted">{description}</p>
      </header>
      {children}
    </section>
  );
}
