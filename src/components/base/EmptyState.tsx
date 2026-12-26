import { IconInfoCircle } from "@tabler/icons-react";
import type { ReactNode } from "react";
import { Card } from "./Card";

interface EmptyStateProps {
  message: string;
  action?: ReactNode;
}

/** Illustration-free empty/no-results block in the approved card language. */
export function EmptyState({ message, action }: EmptyStateProps) {
  return (
    <Card className="flex flex-col items-center gap-2 p-4 text-center">
      <IconInfoCircle className="icon-md text-text-muted" aria-hidden="true" />
      <p className="text-body text-text-muted">{message}</p>
      {action}
    </Card>
  );
}
